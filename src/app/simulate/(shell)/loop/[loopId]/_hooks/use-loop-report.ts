"use client";

import { useEffect, useState } from "react";

import type { PracticeFocus } from "@/modules/assessment/domain/practice-focus";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
  UserFacingError,
} from "@/shared/lib/user-facing-error";

export interface LoopRound {
  sessionId: string;
  roundIndex: number;
  title: string | null;
  roundType: InterviewRoundType | null;
  practiceMode: "text" | "voice";
  status: string;
  averageScore: number | null;
  turnCount: number;
  focus: PracticeFocus | null;
  strengths: string[];
  gaps: string[];
}

interface LoopReport {
  rounds: LoopRound[];
  totals: {
    roundsCompleted: number;
    roundsTotal: number;
    totalTurns: number;
    totalMinutes: number;
  };
}

/** The report for one interview loop. */
export function useLoopReport(loopId: string) {
  const [report, setReport] = useState<LoopReport | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;

    void (async () => {
      try {
        const response = await fetch(
          `/api/loops/${encodeURIComponent(loopId)}`,
          { cache: "no-store" },
        );
        if (!response.ok) {
          throw new UserFacingError(
            response.status === 404
              ? "We couldn't find this full day."
              : "Couldn't load this report. Try again.",
          );
        }
        const payload = (await response.json()) as LoopReport;
        if (!cancelled) setReport(payload);
      } catch (err) {
        if (!cancelled) setError(toUserMessage(err, GENERIC_ERROR_MESSAGE));
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [loopId, attempt]);

  const retry = () => {
    setError(null);
    setAttempt((count) => count + 1);
  };

  return { report, error, retry };
}
