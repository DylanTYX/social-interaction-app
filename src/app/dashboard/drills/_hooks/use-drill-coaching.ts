"use client";

import { useRef, useState } from "react";

import type {
  AnswerMode,
  SuggestedAnswerResult,
} from "@/modules/coaching/domain/coach-contract";
import type { DrillQuestion } from "@/modules/question-bank";
import { getCategoryMeta } from "@/modules/question-bank";
import type { DeliveryMetrics } from "@/modules/speech/domain/speech-metrics";
import { readJson } from "@/shared/lib/fetch-json";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** The shortest answer worth coaching. */
export const MIN_ANSWER_CHARS = 10;

/**
 * The coaching on one drill answer. `focusKey` is the part of the rubric being
 * practised, if any.
 */
export function useDrillCoaching(focusKey?: string) {
  // Kept apart from the draft, which can be edited after it was coached: the
  // result must be compared with the words it is about.
  const [submittedAnswer, setSubmittedAnswer] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SuggestedAnswerResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [delivery, setDelivery] = useState<DeliveryMetrics | null>(null);

  /** Bumped to ignore the reply to an answer that has been left behind. */
  const requestRef = useRef(0);

  const clear = () => {
    requestRef.current += 1;
    setLoading(false);
    setSubmittedAnswer("");
    setResult(null);
    setError(null);
    setDelivery(null);
  };

  const coach = async (
    question: DrillQuestion,
    answer: string,
    answerMode: AnswerMode,
  ) => {
    const trimmed = answer.trim();
    if (trimmed.length < MIN_ANSWER_CHARS || loading) return;

    const request = (requestRef.current += 1);
    const isCurrent = () => request === requestRef.current;

    setLoading(true);
    setSubmittedAnswer(trimmed);
    setError(null);
    setResult(null);
    try {
      const response = await fetch("/api/coach/suggested-answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: question.prompt,
          answer: trimmed,
          roundType: getCategoryMeta(question.category).roundType,
          answerMode,
          focus: focusKey,
        }),
      });
      const coached = await readJson<SuggestedAnswerResult>(response);
      if (isCurrent()) setResult(coached);
    } catch (err) {
      if (isCurrent())
        setError(toUserMessage(err, "Couldn't write feedback. Try again."));
    } finally {
      if (isCurrent()) setLoading(false);
    }
  };

  const coachTyped = (question: DrillQuestion, answer: string) => {
    // A typed answer has no delivery, and the last spoken one's is not about it.
    setDelivery(null);
    void coach(question, answer, "text");
  };

  const coachSpoken = (
    question: DrillQuestion,
    transcript: string,
    measured: DeliveryMetrics | null,
  ) => {
    setDelivery(measured);
    if (transcript.trim().length < MIN_ANSWER_CHARS) {
      setError(
        transcript.trim()
          ? "That was too short to coach. Try answering in a few sentences."
          : "Nothing was picked up. Check your microphone and try again.",
      );
      setResult(null);
      return;
    }
    void coach(question, transcript, "speech");
  };

  return {
    submittedAnswer,
    loading,
    result,
    error,
    delivery,
    clear,
    coachTyped,
    coachSpoken,
  };
}
