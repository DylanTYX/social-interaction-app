"use client";

import { useMemo } from "react";

import {
  describeDifficulty,
  type DifficultyBand,
} from "@/modules/assessment/domain/interview-difficulty";
import {
  type RoundBreakdown,
  sessionRoundType,
} from "@/modules/progress/domain/progress-insights";
import { isScoredSession } from "@/modules/progress/domain/session-stats";
import {
  type InterviewRoundType,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

/** One scored session on a round type's chart. */
export interface TrendPoint {
  id: string;
  score: number;
  title: string;
  createdAt: string;
  strictness?: number;
  warmth?: number;
  band: DifficultyBand;
}

export interface RoundProgress {
  type: InterviewRoundType;
  /** Oldest first. */
  points: TrendPoint[];
  breakdown: RoundBreakdown | undefined;
}

/** Progress for every round type with anything to show, most practised first. */
export function useRoundProgress(
  sessions: InterviewSessionSummary[],
  breakdowns: RoundBreakdown[],
): RoundProgress[] {
  return useMemo(() => {
    const scored = sessions
      .filter(isScoredSession)
      .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

    return ROUND_TYPES.map((type) => ({
      type,
      points: scored
        .filter((entry) => sessionRoundType(entry) === type)
        .map((entry) => {
          const { strictness, warmth } = entry.personaConfig ?? {};
          return {
            id: entry.id,
            score: entry.averageScore,
            title: displayTitle(entry),
            createdAt: entry.createdAt,
            strictness,
            warmth,
            band: describeDifficulty(strictness, warmth).band,
          };
        }),
      breakdown: breakdowns.find((round) => round.roundType === type),
    }))
      .filter(
        ({ points, breakdown }) =>
          points.length > 0 || (breakdown?.answers ?? 0) > 0,
      )
      .sort(
        (a, b) =>
          b.points.length - a.points.length ||
          (b.breakdown?.answers ?? 0) - (a.breakdown?.answers ?? 0),
      );
  }, [sessions, breakdowns]);
}
