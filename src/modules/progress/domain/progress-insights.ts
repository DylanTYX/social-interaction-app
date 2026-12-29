import {
  type CriterionAverage,
  averageCriteria,
  type CriterionLevels,
  readCriteria,
  weakestCriterion,
} from "@/modules/assessment/domain/criteria";
import {
  type DialLevel,
  difficultyBand,
} from "@/modules/personas/domain/dials";
import {
  type InterviewRoundType,
  isRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";
import {
  deliveryFigures,
  type DeliveryFigures,
  type DeliverySnapshot,
} from "@/modules/sessions/domain/delivery";
import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";

/** Scored sessions needed before a trend line is drawn. */
export const MIN_POINTS_FOR_TREND = 4;

/**
 * Sessions or answers needed before recent ones are compared with earlier ones:
 * two groups of four.
 */
export const MIN_ANSWERS_TO_COMPARE = MIN_POINTS_FOR_TREND * 2;

/** Answers of one round type needed before a weakest criterion is named. */
export const MIN_ANSWERS_TO_NAME_WEAKEST = 4;

/** The most sessions in each compared group. */
const MAX_COMPARE_WINDOW = 5;

const BAND_RANK = { gentle: 0, balanced: 1, demanding: 2 } as const;

/** The smallest change in average `BAND_RANK` worth mentioning. */
const DIFFICULTY_SHIFT_TO_MENTION = 0.75;

export function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

export function sessionRoundType(session: {
  launchMeta?: SessionLaunchMeta | null;
}): InterviewRoundType {
  const loop = session.launchMeta?.interviewLoop;
  const type = loop?.rounds?.[loop.currentRoundIndex ?? 0]?.type;
  return isRoundType(type) ? type : "behavioral";
}

interface RecentComparison {
  /** Sessions in each of the two groups. */
  window: number;
  /** From 0 to 100, like `change`. */
  recentAverage: number;
  /** Recent average minus the earlier one. */
  change: number;
  /** How the recent interviewers compare with the earlier ones. */
  difficultyShift: "tougher" | "gentler" | null;
}

/** Compares the latest sessions with the same number before them. */
export function compareRecent(
  points: ReadonlyArray<{ score: number; challenge: DialLevel }>,
): RecentComparison | null {
  if (points.length < MIN_ANSWERS_TO_COMPARE) return null;
  const window = Math.min(MAX_COMPARE_WINDOW, Math.floor(points.length / 2));
  const recent = points.slice(-window);
  const before = points.slice(-window * 2, -window);

  const difficulty = (group: typeof recent) =>
    mean(group.map((point) => BAND_RANK[difficultyBand(point)]));
  const shift = difficulty(recent) - difficulty(before);

  return {
    window,
    recentAverage: Math.round(mean(recent.map((point) => point.score))),
    change: Math.round(
      mean(recent.map((point) => point.score)) -
        mean(before.map((point) => point.score)),
    ),
    difficultyShift:
      shift >= DIFFICULTY_SHIFT_TO_MENTION
        ? "tougher"
        : shift <= -DIFFICULTY_SHIFT_TO_MENTION
          ? "gentler"
          : null,
  };
}

export interface CriterionProgress extends CriterionAverage {
  /** How many answers clearly missed it. */
  missed: number;
  /** Newer half minus the older; null below `MIN_ANSWERS_TO_COMPARE`. */
  change: number | null;
}

export interface RoundBreakdown {
  roundType: InterviewRoundType;
  answers: number;
  /** In rubric order. */
  criteria: CriterionProgress[];
  /** Null when there are too few answers or a tie for lowest. */
  weakest: CriterionProgress | null;
  /** The analyzer's notes on what answers lacked, newest first. */
  notes: string[];
}

/** A mark below this is a clear miss. */
const MISSED_BELOW = 2.5;

/** Expects answers newest first. */
function buildCriteria(
  type: InterviewRoundType,
  answers: readonly CriterionLevels[],
): CriterionProgress[] {
  const half = Math.floor(answers.length / 2);
  const comparable = answers.length >= MIN_ANSWERS_TO_COMPARE;
  const newer = comparable ? averageCriteria(type, answers.slice(0, half)) : [];
  const older = comparable ? averageCriteria(type, answers.slice(-half)) : [];
  const averageOf = (group: readonly CriterionAverage[], key: string) =>
    group.find((criterion) => criterion.key === key)?.average;

  return averageCriteria(type, answers).map((criterion) => {
    const after = averageOf(newer, criterion.key);
    const before = averageOf(older, criterion.key);
    return {
      ...criterion,
      missed: answers.filter(
        (levels) => (levels[criterion.key] ?? Infinity) < MISSED_BELOW,
      ).length,
      change:
        after !== undefined && before !== undefined
          ? Math.round((after - before) * 10) / 10
          : null,
    };
  });
}

const MAX_NOTES = 3;
const MAX_NOTE_CHARS = 180;

function buildNotes(rows: readonly AnswerScoreRow[]): string[] {
  const seen = new Set<string>();
  const notes: string[] = [];
  for (const row of rows) {
    if (!Array.isArray(row.notes)) continue;
    for (const raw of row.notes) {
      if (typeof raw !== "string") continue;
      const note = raw.replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_CHARS);
      const key = note.toLocaleLowerCase();
      if (!note || seen.has(key)) continue;
      seen.add(key);
      notes.push(note);
      if (notes.length >= MAX_NOTES) return notes;
    }
  }
  return notes;
}

/** Expects rows newest first; returns one breakdown per round type. */
export function summariseAnswers(
  rows: readonly AnswerScoreRow[],
): RoundBreakdown[] {
  const byType = new Map<InterviewRoundType, AnswerScoreRow[]>();
  for (const row of rows) {
    const type = isRoundType(row.roundType) ? row.roundType : "behavioral";
    const group = byType.get(type) ?? [];
    group.push(row);
    byType.set(type, group);
  }

  return [...byType.entries()]
    .map(([roundType, group]) => {
      const criteria = buildCriteria(
        roundType,
        group.map((row) => readCriteria(roundType, row.analysis)),
      );
      return {
        roundType,
        answers: group.length,
        criteria,
        weakest:
          group.length >= MIN_ANSWERS_TO_NAME_WEAKEST
            ? weakestCriterion(criteria)
            : null,
        notes: buildNotes(group),
      };
    })
    .sort((a, b) => b.answers - a.answers);
}

export interface DeliverySummary {
  answers: number;
  recent: DeliveryFigures;
  /** The same number of answers before that, when there are enough. */
  earlier: DeliveryFigures | null;
  since: string | null;
}

/** The most answers used for the headline figures. */
const DELIVERY_WINDOW = 10;

export function summariseDelivery(
  snapshots: readonly DeliverySnapshot[],
): DeliverySummary | null {
  if (snapshots.length === 0) return null;
  const ordered = [...snapshots].sort((a, b) =>
    a.recordedAt.localeCompare(b.recordedAt),
  );
  const window = Math.min(
    DELIVERY_WINDOW,
    ordered.length >= MIN_ANSWERS_TO_COMPARE
      ? Math.floor(ordered.length / 2)
      : ordered.length,
  );
  const recent = ordered.slice(-window);
  const earlier =
    ordered.length >= MIN_ANSWERS_TO_COMPARE
      ? ordered.slice(-window * 2, -window)
      : null;

  return {
    answers: ordered.length,
    recent: deliveryFigures(recent),
    earlier: earlier ? deliveryFigures(earlier) : null,
    since: ordered[0].recordedAt,
  };
}
