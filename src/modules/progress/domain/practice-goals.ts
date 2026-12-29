import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

const GOAL_STORAGE_KEY = "convotrainer.weeklyGoal";
const DEFAULT_WEEKLY_GOAL = 3;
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

interface PracticeDay {
  /** Local calendar date, `YYYY-MM-DD`. */
  date: string;
  /** "Mon" to "Sun". */
  label: string;
  sessions: number;
  isToday: boolean;
  isFuture: boolean;
}

interface PracticeProgress {
  /** Monday to Sunday. */
  thisWeek: number;
  days: PracticeDay[];
}

const DAY_LABELS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

function localDateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function computePracticeProgress(
  sessions: InterviewSessionSummary[],
  now: Date = new Date(),
): PracticeProgress {
  const practised = sessions
    .filter((entry) => entry.turnCount >= MIN_TURNS_TO_PRACTISE)
    .map((entry) => Date.parse(entry.createdAt))
    .filter((ts) => !Number.isNaN(ts));

  const weekStart = startOfWeek(now);
  const counts = new Map<string, number>();
  for (const ts of practised) {
    if (ts < weekStart.getTime()) continue;
    const key = localDateKey(new Date(ts));
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const todayKey = localDateKey(now);
  const days = DAY_LABELS.map((label, index) => {
    const date = new Date(weekStart);
    date.setDate(weekStart.getDate() + index);
    const key = localDateKey(date);
    return {
      date: key,
      label,
      sessions: counts.get(key) ?? 0,
      isToday: key === todayKey,
      isFuture: key > todayKey,
    };
  });

  return {
    thisWeek: days.reduce((sum, day) => sum + day.sessions, 0),
    days,
  };
}
