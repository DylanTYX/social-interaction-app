"use client";

import { useEffect, useRef, useState } from "react";

import {
  requestOpening,
  requestTurn,
  streamTurn,
} from "@/modules/interview/client/chat-requests";
import { formatMessageTime } from "@/modules/interview/domain/interview-stage-labels";
import {
  restoreTranscript,
  type TranscriptMessage,
} from "@/modules/interview/domain/transcript";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** Answers shorter than this are not analysed. */
const MIN_ANALYSED_CHARS = 10;
/** Leaves the last reply on screen before moving to the report. */
const REPORT_DELAY_MS = 1000;

/** `crypto.randomUUID` is missing on insecure origins. */
function createMessageId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `msg-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}

function aiMessage(id: string, content: string): TranscriptMessage {
  return { id, role: "ai", content, timestamp: formatMessageTime() };
}

/** The transcript of a typed interview, and sending an answer to it. */
export function useTextInterview(
  { bootstrap, scenario, turn, goToReport }: InterviewScreen,
  { coachingOn }: { coachingOn: boolean },
) {
  const { status, sessionId, streamResponses, resumed } = bootstrap;
  const personaName = bootstrap.personaConfig.name;

  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSending, setIsSending] = useState(false);
  const [answeredTurns, setAnsweredTurns] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isComplete, setIsComplete] = useState(false);
  /** Set once the interview has an opening turn, or is fetching one. */
  const hasOpeningRef = useRef(false);

  const patchMessage = (
    id: string,
    patch: (message: TranscriptMessage) => Partial<TranscriptMessage>,
  ) =>
    setMessages((current) =>
      current.map((item) =>
        item.id === id ? { ...item, ...patch(item) } : item,
      ),
    );

  useEffect(() => {
    if (status !== "ready" || isHydrated) return;

    const restored = restoreTranscript(resumed?.messages);

    // One-time hydration from server data that cannot exist at first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setMessages(
      restored.length > 0
        ? restored
        : [
            aiMessage(
              "welcome",
              `You're interviewing with ${personaName}. ${scenario.description} Start with your opening response whenever you're ready.`,
            ),
          ],
    );
    setIsHydrated(true);
    if (restored.length > 0) hasOpeningRef.current = true;
  }, [status, personaName, scenario.description, isHydrated, resumed]);

  useEffect(() => {
    if (!isHydrated || status !== "ready") return;
    if (!sessionId || hasOpeningRef.current) return;

    hasOpeningRef.current = true;

    void (async () => {
      try {
        const opening = await requestOpening(sessionId);
        if (!opening?.trim()) return;
        setMessages([aiMessage("opening", opening)]);
      } catch (openingError) {
        // Not shown: the welcome message is already up and the interview works
        // without an opening turn.
        console.warn("Could not generate the opening turn:", openingError);
      }
    })();
  }, [isHydrated, status, sessionId]);

  const sendAnswer = async (message: string) => {
    const answer = message.trim();
    if (!answer || isSending) return;

    if (!sessionId) {
      setError(
        "This session is not connected to the database. Please start a new interview from the setup page.",
      );
      return;
    }

    const answerId = createMessageId();
    setMessages((current) => [
      ...current,
      {
        id: answerId,
        role: "user",
        content: answer,
        timestamp: formatMessageTime(),
        feedbackLoading: coachingOn,
      },
    ]);
    setIsSending(true);
    setError(null);

    const replyId = createMessageId();
    try {
      const request = { sessionId, userMessage: answer };
      let reply;

      if (streamResponses) {
        setMessages((current) => [...current, aiMessage(replyId, "")]);
        const streamed = await streamTurn(request, (chunk) =>
          patchMessage(replyId, (item) => ({ content: item.content + chunk })),
        );
        reply = streamed.turn;
        const finalText = reply.aiMessage;
        patchMessage(replyId, () => ({ content: finalText }));
      } else {
        reply = await requestTurn(request);
        const finalMessage = aiMessage(replyId, reply.aiMessage);
        setMessages((current) => [...current, finalMessage]);
      }

      setAnsweredTurns((count) => count + 1);

      if (answer.length < MIN_ANALYSED_CHARS) {
        setError("Please provide a longer answer so we can analyze it.");
        return;
      }

      if (!reply.aiMessage?.trim()) {
        setError(
          "The interviewer did not return a usable prompt. Try again or disable streaming.",
        );
        return;
      }

      if (coachingOn) {
        const feedback = reply.microFeedback;
        patchMessage(answerId, () => ({
          feedbackHint: feedback?.hint,
          feedbackTone: feedback?.tone,
        }));
      }

      if (turn.applyTurn(reply)?.isComplete) {
        setIsComplete(true);
        setTimeout(goToReport, REPORT_DELAY_MS);
      }
    } catch (requestError) {
      setError(
        toUserMessage(
          requestError,
          "The interviewer couldn't reply. Try sending that again.",
        ),
      );
      // Drop the empty bubble of the reply that never arrived.
      setMessages((current) =>
        current.filter((item) => item.id !== replyId || item.content.trim()),
      );
    } finally {
      patchMessage(answerId, () => ({ feedbackLoading: false }));
      setIsSending(false);
    }
  };

  return {
    messages,
    isHydrated,
    isSending,
    answeredTurns,
    error,
    isComplete,
    sendAnswer,
  };
}
