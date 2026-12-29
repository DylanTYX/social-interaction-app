import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

const GOAL_STORAGE_KEY = "convotrainer.weeklyGoal";
export const DEFAULT_WEEKLY_GOAL = 3;
export const WEEKLY_GOAL_OPTIONS = [2, 3, 5, 7] as const;

export function loadWeeklyGoal(): number {
  if (typeof window === "undefined") return DEFAULT_WEEKLY_GOAL;
  const raw = window.localStorage.getItem(GOAL_STORAGE_KEY);
  const parsed = raw ? Number.parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_WEEKLY_GOAL;
}

export function saveWeeklyGoal(goal: number): void {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(GOAL_STORAGE_KEY, String(goal));
}

function startOfWeek(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const daysSinceMonday = (day + 6) % 7;
  d.setDate(d.getDate() - daysSinceMonday);
  d.setHours(0, 0, 0, 0);
  return d;
}

/** The opening greeting plus one exchange. */
export const MIN_TURNS_TO_PRACTISE = 3;

/** Sessions since Monday that got past the opening. */
export function countThisWeek(
  sessions: readonly InterviewSessionSummary[],
  now: Date = new Date(),
): number {
  const weekStart = startOfWeek(now).getTime();
  return sessions.filter(
    ({ turnCount, createdAt }) =>
      turnCount >= MIN_TURNS_TO_PRACTISE && Date.parse(createdAt) >= weekStart,
  ).length;
}
