"use client";

import {
  type Dispatch,
  type RefObject,
  type SetStateAction,
  useEffect,
  useRef,
  useState,
} from "react";

import { requestOpening } from "@/modules/interview/client/chat-requests";
import { recoverPersistedOpening } from "@/modules/interview/domain/chat-recovery";
import { formatMessageTime } from "@/modules/interview/domain/interview-stage-labels";
import type { BootstrapState } from "@/modules/interview/domain/session-bootstrap";
import {
  restoreTranscript,
  type TranscriptMessage,
} from "@/modules/interview/domain/transcript";
import { reportClientError } from "@/shared/lib/report-client-error";
import { toUserMessage } from "@/shared/lib/user-facing-error";

const MAX_OPENING_RETRIES = 2;
const RETRY_DELAY_MS = 1_500;

/**
 * Starts the conversation: restores a resumed transcript and asks its waiting
 * question again, or fetches the interviewer's greeting.
 */
export function useVoiceOpening({
  bootstrap: { status, sessionId, scenarioValue, resumed },
  isSpeechReady,
  messages,
  setMessages,
  setError,
  askAloud,
  isMountedRef,
}: {
  bootstrap: BootstrapState;
  isSpeechReady: boolean;
  messages: readonly TranscriptMessage[];
  setMessages: Dispatch<SetStateAction<TranscriptMessage[]>>;
  setError: (message: string | null) => void;
  askAloud: (message: string) => Promise<void>;
  isMountedRef: RefObject<boolean>;
}) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [isRetrying, setIsRetrying] = useState(false);
  /** Bumped to run the opening effect again after a failure. */
  const [attempt, setAttempt] = useState(0);
  const hasOpeningRef = useRef(false);
  /** A resumed question to ask again once speech is ready. */
  const waitingQuestionRef = useRef<string | null>(null);

  useEffect(() => {
    if (status !== "ready" || isHydrated) return;

    const restored = restoreTranscript(resumed?.messages);
    const last = restored.at(-1);
    if (last) {
      setMessages(restored);
      hasOpeningRef.current = true;
      if (last.role === "ai") waitingQuestionRef.current = last.content;
    }
    // One-time hydration from server data, guarded by `isHydrated`.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setIsHydrated(true);
  }, [status, isHydrated, resumed, setMessages]);

  const canOpen = status === "ready" && isHydrated && isSpeechReady;

  useEffect(() => {
    if (!canOpen) return;

    const waitingQuestion = waitingQuestionRef.current;
    if (waitingQuestion) {
      waitingQuestionRef.current = null;
      void askAloud(waitingQuestion);
      return;
    }

    if (
      !scenarioValue ||
      messages.length > 0 ||
      hasOpeningRef.current ||
      attempt > MAX_OPENING_RETRIES
    ) {
      return;
    }

    hasOpeningRef.current = true;

    const present = async (opening: string) => {
      setError(null);
      setIsRetrying(false);

      if (!opening.trim()) {
        throw new Error("The interviewer's greeting came back empty.");
      }

      setMessages([
        {
          id: `msg-${Date.now()}-opening`,
          role: "ai",
          content: opening,
          timestamp: formatMessageTime(),
        },
      ]);
      await askAloud(opening);
    };

    const open = async () => {
      if (!sessionId) return;
      try {
        const opening = await requestOpening(sessionId);
        if (isMountedRef.current) await present(opening);
      } catch (error) {
        console.warn("Error generating opening greeting:", error);
        reportClientError(
          "voice-opening",
          error instanceof Error ? error : new Error(String(error)),
        );
        if (!isMountedRef.current) return;

        // The greeting may have been stored even though its response was lost.
        const recovered = await recoverPersistedOpening(sessionId);
        if (!isMountedRef.current) return;
        if (recovered) {
          await present(recovered);
          return;
        }

        hasOpeningRef.current = false;
        const willRetry = attempt < MAX_OPENING_RETRIES;
        setIsRetrying(willRetry);
        setError(
          willRetry
            ? null
            : toUserMessage(error, "Could not start the interview."),
        );
        if (willRetry) {
          setTimeout(
            () => {
              if (isMountedRef.current) setAttempt((count) => count + 1);
            },
            RETRY_DELAY_MS * (attempt + 1),
          );
        }
      }
    };

    void open();
    // Runs when the interview becomes able to open, not when a message or a
    // callback changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [canOpen, scenarioValue, attempt]);

  return { isHydrated, isRetrying };
}
