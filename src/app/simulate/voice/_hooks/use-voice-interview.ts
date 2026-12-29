"use client";

import { useEffect, useRef, useState } from "react";

import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";
import { streamTurn } from "@/modules/interview/client/chat-requests";
import { VOICE_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/interview/domain/answer-time-limits";
import { NO_RESPONSE_MESSAGE } from "@/modules/interview/domain/chat-contract";
import { splitProblemStatement } from "@/modules/interview/domain/problem-statement";
import {
  createMessageId,
  type TranscriptMessage,
} from "@/modules/interview/domain/transcript";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { getSpeechService } from "@/modules/speech/client/speech-service";
import type { DeliveryMetrics } from "@/modules/speech/domain/speech-metrics";
import { useSpeechAnswer } from "@/modules/speech/hooks/use-speech-answer";
import { reportClientError } from "@/shared/lib/report-client-error";
import { toUserMessage } from "@/shared/lib/user-facing-error";

import { useAutoMicrophone } from "./use-auto-microphone";
import { useInterviewerVoice } from "./use-interviewer-voice";
import { useVoiceOpening } from "./use-voice-opening";

interface Answer {
  userMessage: string;
  delivery?: DeliveryMetrics | null;
}

/** The conversation of a spoken interview: listen, send, speak, listen again. */
export function useVoiceInterview(
  { bootstrap, scenario, turn }: InterviewScreen,
  /** Must be stable. Called when the interviewer could not be heard. */
  showQuestion: () => void,
) {
  const { status, sessionId, personaConfig, liveCoachingEnabled } = bootstrap;

  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isSending, setIsSending] = useState(false);
  /** An answer whose request failed, kept so it can be sent again. */
  const [unsentAnswer, setUnsentAnswer] = useState<Answer | null>(null);
  /** Coaching on the previous answer. */
  const [latestTip, setLatestTip] = useState<AnswerTip | null>(null);
  const [isWritingCode, setIsWritingCode] = useState(false);
  const isWritingCodeRef = useRef(false);
  const isMountedRef = useRef(true);
  const isCompleteRef = useRef(false);

  const speech = useSpeechAnswer({
    enabled: status === "ready",
    timeLimitSeconds: VOICE_ANSWER_TIME_LIMIT_SECONDS,
    phraseList: [
      personaConfig.name,
      personaConfig.seniority,
      personaConfig.industry,
      bootstrap.jobDescriptionTitle ?? "",
      scenario.title,
    ],
    onComplete: async ({ transcript, delivery, reason }) => {
      if (transcript) {
        await sendAnswer({ userMessage: transcript, delivery });
        return;
      }
      if (reason !== "timeout") {
        speech.setRecordingError(
          "No speech was picked up. Tap the microphone to try again.",
        );
        return;
      }
      speech.setRecordingError(null);
      await sendAnswer({ userMessage: NO_RESPONSE_MESSAGE });
    },
  });

  const voice = useInterviewerVoice({
    bootstrap,
    isMountedRef,
    onUnheard: showQuestion,
  });

  // "idle" is pending too: the greeting would otherwise be spoken in the render
  // before the token request starts, and be silently dropped.
  const isTokenPending =
    speech.tokenStatus === "idle" || speech.tokenStatus === "fetching";

  useEffect(() => {
    isCompleteRef.current = turn.isOver;
  }, [turn.isOver]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const microphone = useAutoMicrophone({
    speech,
    voice,
    canAutoStart: () =>
      isMountedRef.current &&
      !isCompleteRef.current &&
      !isWritingCodeRef.current,
    onStart: () => {
      setUnsentAnswer(null);
      setError(null);
    },
  });

  /** Open the microphone after a question, unless nobody heard the question. */
  const listenAfter = async (question: string, heard: boolean) => {
    if (!isMountedRef.current || isCompleteRef.current) return;
    if (!heard) {
      voice.setUnheardMessage(question);
      return;
    }
    await microphone.autoStart();
  };

  const askAloud = async (question: string) =>
    listenAfter(question, await voice.speak(question));

  const opening = useVoiceOpening({
    bootstrap,
    isSpeechReady: !isTokenPending && !speech.tokenError && !turn.isOver,
    messages,
    setMessages,
    setError,
    askAloud,
    isMountedRef,
  });

  const replayUnheard = async () => {
    const question = voice.unheardMessage;
    if (!question) return;

    const heard = await voice.speak(question);
    // Kept when it fails again, because the browser can also refuse a replay.
    if (!isMountedRef.current || !heard) return;

    voice.setUnheardMessage(null);
    voice.clearIssue();
    if (!isCompleteRef.current) await microphone.autoStart();
  };

  const currentQuestion =
    messages.findLast(({ role }) => role === "ai")?.content ?? "";

  /** Say the question again, keeping anything already answered. */
  const repeatQuestion = async () => {
    await speech.pause();
    voice.stop();
    const heard = await voice.speak(currentQuestion);
    if (heard) await microphone.autoStart();
  };

  const setWritingCode = async (next: boolean) => {
    if (next === isWritingCodeRef.current) return;

    // Set before awaiting, so the microphone cannot auto-start meanwhile.
    isWritingCodeRef.current = next;
    setIsWritingCode(next);
    if (next) await speech.discard();
  };

  const sendCode = async (answer: string) => {
    // The next question goes back to being spoken.
    isWritingCodeRef.current = false;
    setIsWritingCode(false);
    await sendAnswer({ userMessage: answer });
  };

  const sendAnswer = async (answer: Answer, isResend = false) => {
    if (isSending) return;

    if (!sessionId) {
      setError("This interview could not be found. Please start a new one.");
      return;
    }

    try {
      setError(null);
      setUnsentAnswer(null);
      setIsSending(true);

      const answerId = createMessageId();
      const replyId = createMessageId();
      const patchReply = (patch: (content: string) => string) => {
        if (!isMountedRef.current) return;
        setMessages((current) =>
          current.map((item) =>
            item.id === replyId
              ? { ...item, content: patch(item.content) }
              : item,
          ),
        );
      };

      setMessages((current) => [
        ...current,
        // A resent answer is already in the transcript.
        ...(isResend
          ? []
          : [
              {
                id: answerId,
                role: "user" as const,
                content: answer.userMessage,
              },
            ]),
        {
          id: replyId,
          role: "ai",
          content: "",
        },
      ]);

      const reply = voice.beginReply();
      const { turn: result, streamBroke } = await streamTurn(
        {
          sessionId,
          userMessage: answer.userMessage,
          totalQuestions: turn.progress.total,
        },
        (chunk) => {
          patchReply((content) => content + chunk);
          reply.addChunk(chunk);
        },
      );
      const { aiMessage } = result;
      if (streamBroke) await reply.replaceWith(aiMessage);

      const isSpoken = reply.finish();
      patchReply(() => aiMessage);

      if (!isMountedRef.current) return;

      // Before listening again, so the last answer does not open the microphone.
      isCompleteRef.current = turn.applyTurn(result, answer.delivery).isOver;
      setLatestTip(liveCoachingEnabled ? result.tip : null);

      if (isSpoken) {
        void voice
          .waitUntilSpoken()
          .then((heard) => listenAfter(aiMessage, heard));
      } else if (!isCompleteRef.current) {
        void microphone.autoStart();
      }
    } catch (requestError) {
      reportClientError(
        "voice-turn",
        requestError instanceof Error
          ? requestError
          : new Error(String(requestError)),
      );
      if (isMountedRef.current) {
        setError(
          toUserMessage(
            requestError,
            "The interviewer couldn't reply. Try answering again.",
          ),
        );
        // Drop the empty bubble of the reply that never arrived.
        setMessages((current) =>
          current.filter(
            (message) => message.role !== "ai" || message.content.trim() !== "",
          ),
        );
        setUnsentAnswer(answer);
        voice.markSilent();
      }
    } finally {
      if (isMountedRef.current) setIsSending(false);
    }
  };

  /** Silence both directions at once, before the page has unmounted. */
  const hangUp = () => {
    voice.stop();
    if (speech.isBusy()) void getSpeechService().stopListening();
  };

  return {
    messages,
    question: splitProblemStatement(currentQuestion),
    latestTip,
    error,
    isSending,
    isWritingCode,
    isLoading:
      status === "loading" ||
      !opening.isHydrated ||
      (status === "ready" && isTokenPending && !turn.isOver),
    isRetryingOpening: opening.isRetrying,
    unsentAnswer,
    speech,
    voice,
    startAnswering: microphone.start,
    repeatQuestion,
    replayUnheard,
    resendAnswer: () => {
      if (unsentAnswer) void sendAnswer(unsentAnswer, true);
    },
    setWritingCode,
    sendCode,
    hangUp,
  };
}

export type VoiceInterview = ReturnType<typeof useVoiceInterview>;
