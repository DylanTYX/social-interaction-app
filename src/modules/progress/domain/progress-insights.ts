import { difficultyBias } from "@/modules/assessment/domain/interview-difficulty";
import {
  STAR_ADVICE,
  STAR_KEYS,
  TECHNICAL_AREAS,
} from "@/modules/assessment/domain/report-insights";
import {
  type InterviewRoundType,
  isRoundType,
} from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";
import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";
import type {
  DeliverySnapshot,
  SessionLaunchMeta,
} from "@/modules/sessions/domain/session-launch-meta";
import {
  type FillerLabel,
  fillerLabelFor,
  paceFromWpm,
  type PaceLabel,
} from "@/modules/speech/domain/speech-metrics";

import { findMissing } from "./rubric-checks";
import {
  asObject,
  finiteNumber,
  starJudged,
  starPart,
} from "./stored-analysis";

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

/** The smallest change in average `difficultyBias` worth mentioning. */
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
  recentAverage: number;
  /** Recent average minus the earlier one, in whole points. */
  change: number;
  /** How the recent interviewers compare with the earlier ones. */
  difficultyShift: "tougher" | "gentler" | null;
}

/** Compares the latest sessions with the same number before them. */
export function compareRecent(
  points: ReadonlyArray<{
    score: number;
    strictness?: number;
    warmth?: number;
  }>,
): RecentComparison | null {
  if (points.length < MIN_ANSWERS_TO_COMPARE) return null;
  const window = Math.min(MAX_COMPARE_WINDOW, Math.floor(points.length / 2));
  const recent = points.slice(-window);
  const before = points.slice(-window * 2, -window);

  const bias = (group: typeof recent) =>
    mean(group.map((point) => difficultyBias(point.strictness, point.warmth)));
  const shift = bias(recent) - bias(before);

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

export interface CriterionAverage {
  key: string;
  label: string;
  advice: string;
  /** Out of 10. */
  average: number;
  answers: number;
  /** Null below `MIN_ANSWERS_TO_COMPARE` answers. */
  change: number | null;
  earlier: number | null;
}

export interface MissingItem {
  id: string;
  label: string;
  advice: string;
  /** How many answers lacked it. */
  answers: number;
  /** How many answers were judged on it at all. */
  checked: number;
}

export interface RoundBreakdown {
  roundType: InterviewRoundType;
  answers: number;
  /** In rubric order. */
  criteria: CriterionAverage[];
  /** Null when there are too few answers or a tie for lowest. */
  weakest: CriterionAverage | null;
  missing: MissingItem[];
  /** The analyzer's notes on what answers lacked, newest first. */
  notes: string[];
}

function criterionValues(
  rows: readonly AnswerScoreRow[],
  read: (row: AnswerScoreRow) => unknown,
): number[] {
  return rows.flatMap((row) => {
    const value = finiteNumber(read(row));
    return value === null ? [] : [Math.max(0, Math.min(10, value))];
  });
}

function buildCriteria(
  type: InterviewRoundType,
  rows: readonly AnswerScoreRow[],
): CriterionAverage[] {
  const definitions: Array<{
    key: string;
    label: string;
    advice: string;
    read: (row: AnswerScoreRow) => unknown;
  }> = isTechnicalRound(type)
    ? TECHNICAL_AREAS.map(([key, label, advice]) => ({
        key,
        label,
        advice,
        read: (row) => asObject(row.technical)?.[key],
      }))
    : STAR_KEYS.map(([label, key]) => ({
        key,
        label,
        advice: STAR_ADVICE[label],
        // An unjudged STAR block is all zeros and would drag the average down.
        read: (row) =>
          starJudged(row.star) ? starPart(row.star, key)?.quality : undefined,
      }));

  // Rows arrive newest first, so the first half is the recent one.
  const half = Math.floor(rows.length / 2);
  const comparable = rows.length >= MIN_ANSWERS_TO_COMPARE;

  return definitions.flatMap(({ key, label, advice, read }) => {
    const all = criterionValues(rows, read);
    if (all.length === 0) return [];
    const recent = comparable ? criterionValues(rows.slice(0, half), read) : [];
    const older = comparable
      ? criterionValues(rows.slice(rows.length - half), read)
      : [];
    const hasBoth = recent.length > 0 && older.length > 0;
    return [
      {
        key,
        label,
        advice,
        average: mean(all),
        answers: all.length,
        change: hasBoth
          ? Math.round((mean(recent) - mean(older)) * 10) / 10
          : null,
        earlier: hasBoth ? mean(older) : null,
      },
    ];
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
      const criteria = buildCriteria(roundType, group);
      const sorted = [...criteria].sort((a, b) => a.average - b.average);
      const lowest = sorted[0];
      const tied =
        lowest !== undefined &&
        sorted.filter((criterion) => criterion.average === lowest.average)
          .length > 1;

      return {
        roundType,
        answers: group.length,
        criteria,
        weakest:
          lowest && !tied && group.length >= MIN_ANSWERS_TO_NAME_WEAKEST
            ? lowest
            : null,
        missing: findMissing(roundType, group),
        notes: buildNotes(group),
      };
    })
    .sort((a, b) => b.answers - a.answers);
}

interface DeliveryFigures {
  /** Over answers long enough to time; null if there are none. */
  wpm: number | null;
  paceLabel: PaceLabel | null;
  /** Pooled across answers, so long ones weigh more. */
  fillersPer100: number | null;
  fillerLabel: FillerLabel | null;
  longPausesPerAnswer: number | null;
  answers: number;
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

/** Shorter answers do not give a reliable pace. */
const MIN_WORDS_TO_TIME = 5;
const MIN_SECONDS_TO_TIME = 2;

function deliveryFigures(
  snapshots: readonly DeliverySnapshot[],
): DeliveryFigures {
  const timed = snapshots.filter(
    (entry) =>
      entry.wordCount >= MIN_WORDS_TO_TIME &&
      entry.durationSeconds >= MIN_SECONDS_TO_TIME,
  );
  const timedWords = timed.reduce((sum, entry) => sum + entry.wordCount, 0);
  const timedSeconds = timed.reduce(
    (sum, entry) => sum + entry.durationSeconds,
    0,
  );
  const wpm =
    timedSeconds > 0 ? Math.round((timedWords / timedSeconds) * 60) : null;

  const words = snapshots.reduce((sum, entry) => sum + entry.wordCount, 0);
  const fillers = snapshots.reduce((sum, entry) => sum + entry.fillerCount, 0);
  const fillersPer100 =
    words > 0 ? Math.round((fillers / words) * 1000) / 10 : null;

  return {
    wpm,
    paceLabel: paceFromWpm(wpm),
    fillersPer100,
    fillerLabel: fillersPer100 === null ? null : fillerLabelFor(fillersPer100),
    longPausesPerAnswer: snapshots.length
      ? Math.round(
          (snapshots.reduce((sum, entry) => sum + entry.longPauseCount, 0) /
            snapshots.length) *
            10,
        ) / 10
      : null,
    answers: snapshots.length,
  };
}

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
