"use client";

import { useEffect, useState } from "react";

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
  strengths: string[];
  gaps: string[];
}

interface LoopReport {
  rounds: LoopRound[];
  totals: {
    roundsCompleted: number;
    roundsTotal: number;
    averageScore: number | null;
    /** Last scored round minus the first, in points. */
    delta: number | null;
    totalTurns: number;
    totalMinutes: number;
  };
}

/** The report for one interview loop. */
export function useLoopReport(loopId: string) {
  const [report, setReport] = useState<LoopReport | null>(null);
  const [error, setError] = useState<string | null>(null);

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
              ? "This interview loop could not be found."
              : "Couldn't load the loop report. Try again.",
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
  }, [loopId]);

  return { report, error };
}
