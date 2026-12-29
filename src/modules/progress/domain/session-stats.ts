import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

export const STATS_WINDOW = 100;

interface SessionStats {
  total: number;
  /** Sessions long enough to count; see `isScoredSession`. */
  scored: number;
  totalMinutes: number;
  /** Different calendar days with a session on them. */
  daysActive: number;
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
  return {
    total: sessions.length,
    scored: sessions.filter(isScoredSession).length,
    totalMinutes: sessions.reduce(
      (sum, entry) => sum + (entry.durationMinutes ?? 0),
      0,
    ),
    daysActive: new Set(
      sessions
        .map(({ createdAt }) => new Date(createdAt))
        .filter((date) => !Number.isNaN(date.getTime()))
        .map((date) => date.toDateString()),
    ).size,
  };
}

export function formatPracticeMinutes(total: number): string {
  if (total <= 0) return "0 min";
  if (total < 60) return `${Math.round(total)} min`;
  return `${(total / 60).toFixed(1)} h`;
}
