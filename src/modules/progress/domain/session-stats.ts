import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

export const STATS_WINDOW = 100;

export function describeStatsWindow(total: number): string {
  return total >= STATS_WINDOW ? `Last ${STATS_WINDOW} sessions` : "All time";
}

interface SessionStats {
  total: number;
  /** Sessions that count toward the average; see `isScoredSession`. */
  completed: number;
  /** Unrounded; null when nothing is scored. */
  averageScore: number | null;
  bestScore: number | null;
  totalMinutes: number;
  voiceCount: number;
  textCount: number;
}

/** For older sessions, which have no `scoredTurnCount`. */
export const MIN_TURNS_TO_SCORE = 6;

export const MIN_SCORED_TURNS = 3;

/** Finished, and long enough for its score to mean something. */
export function isScoredSession(
  entry: InterviewSessionSummary,
): entry is InterviewSessionSummary & { averageScore: number } {
  return (
    typeof entry.averageScore === "number" &&
    entry.status === "completed" &&
    (typeof entry.scoredTurnCount === "number"
      ? entry.scoredTurnCount >= MIN_SCORED_TURNS
      : entry.turnCount >= MIN_TURNS_TO_SCORE)
  );
}

export function computeSessionStats(
  sessions: readonly InterviewSessionSummary[],
): SessionStats {
  const scored = sessions.filter(isScoredSession);
  const voiceCount = sessions.filter(
    (entry) => entry.practiceMode === "voice",
  ).length;

  return {
    total: sessions.length,
    completed: scored.length,
    averageScore:
      scored.length > 0
        ? scored.reduce((sum, entry) => sum + entry.averageScore, 0) /
          scored.length
        : null,
    bestScore:
      scored.length > 0
        ? scored.reduce((max, entry) => Math.max(max, entry.averageScore), 0)
        : null,
    totalMinutes: sessions.reduce(
      (sum, entry) => sum + (entry.durationMinutes ?? 0),
      0,
    ),
    voiceCount,
    textCount: sessions.length - voiceCount,
  };
}

export function formatPracticeMinutes(total: number): string {
  if (total <= 0) return "0 min";
  if (total < 60) return `${Math.round(total)} min`;
  return `${(total / 60).toFixed(1)}h`;
}
