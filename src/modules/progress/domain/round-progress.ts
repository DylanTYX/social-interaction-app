import type { DialLevel } from "@/modules/personas/domain/dials";
import {
  type InterviewRoundType,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import { sessionRoundType } from "@/modules/sessions/domain/session-launch-meta";
import { displayTitle } from "@/modules/sessions/domain/session-organisation";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import type { RoundBreakdown } from "./progress-insights";
import { isScoredSession } from "./session-stats";

/** One scored session on a round type's chart. */
export interface TrendPoint {
  id: string;
  /** From 0 to 100. */
  score: number;
  title: string;
  createdAt: string;
  challenge: DialLevel;
}

export interface RoundProgress {
  type: InterviewRoundType;
  /** Oldest first. */
  points: TrendPoint[];
  breakdown: RoundBreakdown | undefined;
}

/** Progress for every round type with anything to show, most practised first. */
export function buildRoundProgress(
  sessions: readonly InterviewSessionSummary[],
  breakdowns: readonly RoundBreakdown[],
): RoundProgress[] {
  const scored = sessions
    .filter(isScoredSession)
    .sort((a, b) => Date.parse(a.createdAt) - Date.parse(b.createdAt));

  return ROUND_TYPES.map((type) => ({
    type,
    points: scored
      .filter((entry) => sessionRoundType(entry) === type)
      .map((entry) => ({
        id: entry.id,
        score: entry.averageScore,
        title: displayTitle(entry),
        createdAt: entry.createdAt,
        challenge: entry.personaConfig?.challenge ?? "medium",
      })),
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
}
