"use client";

import { useEffect, useRef, useState } from "react";

import {
  requestOpening,
  requestTurn,
  streamTurn,
} from "@/modules/interview/client/chat-requests";
import {
  createMessageId,
  restoreTranscript,
  type TranscriptMessage,
} from "@/modules/interview/domain/transcript";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { toUserMessage } from "@/shared/lib/user-facing-error";

function aiMessage(id: string, content: string): TranscriptMessage {
  return { id, role: "ai", content };
}

/** The transcript of a typed interview, and sending an answer to it. */
export function useTextInterview({
  bootstrap,
  scenario,
  turn,
}: InterviewScreen) {
  const { status, sessionId, streamResponses, resumed, liveCoachingEnabled } =
    bootstrap;
  const personaName = bootstrap.personaConfig.name;

  const [messages, setMessages] = useState<TranscriptMessage[]>([]);
  const [isHydrated, setIsHydrated] = useState(false);
  const [isSending, setIsSending] = useState(false);
  /** Changes with every reply, to clear the draft and restart the clock. */
  const [replyCount, setReplyCount] = useState(0);
  const [error, setError] = useState<string | null>(null);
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
              `You're interviewing with ${personaName}. ${scenario.description} Introduce yourself whenever you're ready.`,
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
      setError("This interview could not be found. Please start a new one.");
      return;
    }

    const answerId = createMessageId();
    setMessages((current) => [
      ...current,
      {
        id: answerId,
        role: "user",
        content: answer,
        tip: liveCoachingEnabled ? "loading" : null,
      },
    ]);
    setIsSending(true);
    setError(null);

    const replyId = createMessageId();
    let tip: TranscriptMessage["tip"] = null;
    try {
      const request = { sessionId, userMessage: answer };
      let reply;

      if (streamResponses) {
        setMessages((current) => [...current, aiMessage(replyId, "")]);
        const streamed = await streamTurn(
          { ...request, totalQuestions: turn.progress.total },
          (chunk) =>
            patchMessage(replyId, (item) => ({
              content: item.content + chunk,
            })),
        );
        reply = streamed.turn;
        const finalText = reply.aiMessage;
        patchMessage(replyId, () => ({ content: finalText }));
      } else {
        reply = await requestTurn(request);
        const finalMessage = aiMessage(replyId, reply.aiMessage);
        setMessages((current) => [...current, finalMessage]);
      }

      if (liveCoachingEnabled) tip = reply.tip;
      setReplyCount((count) => count + 1);
      turn.applyTurn(reply);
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
      patchMessage(answerId, () => ({ tip }));
      setIsSending(false);
    }
  };

  return {
    messages,
    isHydrated,
    isSending,
    replyCount,
    error,
    sendAnswer,
  };
}
