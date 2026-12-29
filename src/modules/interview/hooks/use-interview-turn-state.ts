"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { countAnswers } from "@/modules/interview/domain/answers";
import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import {
  type InterviewProgress,
  isInterviewOver,
} from "@/modules/interview/domain/interview-progress";
import type { ResumedTranscript } from "@/modules/interview/domain/session-bootstrap";
import {
  type DeliverySnapshot,
  deliverySnapshotFromMetrics,
  MAX_DELIVERY_SNAPSHOTS,
} from "@/modules/sessions/domain/delivery";
import type { DeliveryMetrics } from "@/modules/speech/domain/speech-metrics";

import { useActiveSessionTime } from "./use-active-session-time";

interface TurnRecord {
  progress: InterviewProgress;
  /** From 0 to 100, one per scored answer. */
  scores: number[];
  delivery: DeliverySnapshot[];
}

export interface InterviewTurnState {
  progress: InterviewProgress;
  /** The last question has been answered. */
  isOver: boolean;
  /** Record and save an answered question. */
  applyTurn: (
    turn: ChatTurnResponse,
    delivery?: DeliveryMetrics | null,
  ) => { isOver: boolean };
  /** Mark the session complete. */
  endSession: () => Promise<void>;
}

/** Copies progress to the session row. A failure must not stop the interview. */
async function saveProgress(
  sessionId: string,
  { scores, delivery }: TurnRecord,
  completed: boolean,
): Promise<void> {
  try {
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        averageScore:
          scores.length > 0
            ? Math.round(
                scores.reduce((sum, score) => sum + score, 0) / scores.length,
              )
            : null,
        metrics: delivery.length > 0 ? { deliverySnapshots: delivery } : {},
        ...(completed && {
          status: "completed",
          endedAt: new Date().toISOString(),
        }),
      }),
    });
  } catch {
    // The transcript and scores are already stored by the server.
  }
}

/** How far through the interview the candidate is, and how they have scored. */
export function useInterviewTurnState({
  sessionId,
  totalQuestions,
  resumed,
}: {
  sessionId: string | null;
  totalQuestions: number;
  /** Arrives after the first render, when a session is being resumed. */
  resumed: ResumedTranscript | null;
}): InterviewTurnState {
  /** Null until a question is answered on this visit. */
  const [answeredHere, setAnsweredHere] = useState<TurnRecord | null>(null);
  const restored = useMemo<TurnRecord>(
    () => ({
      progress: {
        answered: countAnswers(resumed?.messages ?? []).answered,
        total: totalQuestions,
      },
      scores: resumed?.scores ?? [],
      delivery: resumed?.deliverySnapshots ?? [],
    }),
    [resumed, totalQuestions],
  );
  const record = answeredHere ?? restored;
  const isOver = isInterviewOver(record.progress);
  const flushActiveTime = useActiveSessionTime(sessionId, !isOver);

  const applyTurn = useCallback<InterviewTurnState["applyTurn"]>(
    (turn, delivery) => {
      const next: TurnRecord = {
        progress: turn.progress,
        scores: turn.analysis
          ? [...record.scores, turn.analysis.overallScore]
          : record.scores,
        delivery: delivery
          ? [...record.delivery, deliverySnapshotFromMetrics(delivery)].slice(
              -MAX_DELIVERY_SNAPSHOTS,
            )
          : record.delivery,
      };
      setAnsweredHere(next);

      const over = isInterviewOver(next.progress);
      if (sessionId) {
        void (async () => {
          if (over) await flushActiveTime();
          await saveProgress(sessionId, next, over);
        })();
      }
      return { isOver: over };
    },
    [record, sessionId, flushActiveTime],
  );

  const endSession = useCallback(async () => {
    if (!sessionId) return;
    await flushActiveTime();
    await saveProgress(sessionId, record, true);
  }, [record, sessionId, flushActiveTime]);

  // The page was closed after the last answer but before it was marked complete.
  const closedRef = useRef(false);
  const resumedAfterEnd =
    resumed !== null && isInterviewOver(restored.progress);
  useEffect(() => {
    if (!resumedAfterEnd || closedRef.current) return;
    closedRef.current = true;
    void endSession();
  }, [resumedAfterEnd, endSession]);

  return { progress: record.progress, isOver, applyTurn, endSession };
}
