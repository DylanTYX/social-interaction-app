import {
  type DeliveryMetrics,
  type FillerLabel,
  fillerLabelFor,
  paceFromWpm,
  type PaceLabel,
} from "@/modules/speech/domain/speech-metrics";

/** How one spoken answer was delivered. */
export interface DeliverySnapshot {
  /** Null when the answer was too short to judge pace. */
  wpm: number | null;
  wordCount: number;
  durationSeconds: number;
  fillerCount: number;
  longPauseCount: number;
  /** Absent from older sessions. */
  longestPauseSeconds?: number;
  recordedAt: string;
}

/** Per session. */
export const MAX_DELIVERY_SNAPSHOTS = 30;

export function deliverySnapshotFromMetrics(
  metrics: DeliveryMetrics,
): DeliverySnapshot {
  return {
    wpm: metrics.wpm,
    wordCount: metrics.wordCount,
    durationSeconds: metrics.durationSeconds,
    fillerCount: metrics.fillerCount,
    longPauseCount: metrics.longPauseCount,
    longestPauseSeconds: metrics.longestPauseSeconds,
    recordedAt: new Date().toISOString(),
  };
}

function readCount(raw: unknown): number | null {
  return typeof raw === "number" && Number.isFinite(raw) && raw >= 0
    ? raw
    : null;
}

/** The spoken answers in a session's metrics, dropping anything malformed. */
export function readDeliverySnapshots(
  metrics: Record<string, unknown> | null | undefined,
): DeliverySnapshot[] {
  const value = metrics?.deliverySnapshots;
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];
    const row = entry as Record<string, unknown>;
    const wordCount = readCount(row.wordCount);
    const durationSeconds = readCount(row.durationSeconds);
    const fillerCount = readCount(row.fillerCount);
    const longPauseCount = readCount(row.longPauseCount);
    if (
      wordCount === null ||
      durationSeconds === null ||
      fillerCount === null ||
      longPauseCount === null ||
      typeof row.recordedAt !== "string"
    ) {
      return [];
    }
    return [
      {
        wpm: readCount(row.wpm),
        wordCount,
        durationSeconds,
        fillerCount,
        longPauseCount,
        longestPauseSeconds: readCount(row.longestPauseSeconds) ?? undefined,
        recordedAt: row.recordedAt,
      },
    ];
  });
}

export interface DeliveryFigures {
  /** Over answers long enough to time; null if there are none. */
  wpm: number | null;
  paceLabel: PaceLabel | null;
  /** Pooled across answers, so long ones weigh more. */
  fillersPer100: number | null;
  fillerLabel: FillerLabel | null;
  longPausesPerAnswer: number | null;
  /** Null when no answer recorded one. */
  longestPauseSeconds: number | null;
  answers: number;
}

/** Shorter answers do not give a reliable pace. */
const MIN_WORDS_TO_TIME = 5;
const MIN_SECONDS_TO_TIME = 2;

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function toOneDecimal(value: number): number {
  return Math.round(value * 10) / 10;
}

/** How a group of spoken answers sounded. */
export function deliveryFigures(
  snapshots: readonly DeliverySnapshot[],
): DeliveryFigures {
  const timed = snapshots.filter(
    (entry) =>
      entry.wordCount >= MIN_WORDS_TO_TIME &&
      entry.durationSeconds >= MIN_SECONDS_TO_TIME,
  );
  const timedSeconds = sum(timed.map((entry) => entry.durationSeconds));
  const wpm =
    timedSeconds > 0
      ? Math.round(
          (sum(timed.map((entry) => entry.wordCount)) / timedSeconds) * 60,
        )
      : null;

  const words = sum(snapshots.map((entry) => entry.wordCount));
  const fillers = sum(snapshots.map((entry) => entry.fillerCount));
  const fillersPer100 =
    words > 0 ? toOneDecimal((fillers / words) * 100) : null;
  const pauses = snapshots.flatMap(({ longestPauseSeconds }) =>
    longestPauseSeconds === undefined ? [] : [longestPauseSeconds],
  );

  return {
    wpm,
    paceLabel: paceFromWpm(wpm),
    fillersPer100,
    fillerLabel: fillersPer100 === null ? null : fillerLabelFor(fillersPer100),
    longPausesPerAnswer:
      snapshots.length > 0
        ? toOneDecimal(
            sum(snapshots.map((entry) => entry.longPauseCount)) /
              snapshots.length,
          )
        : null,
    longestPauseSeconds: pauses.length > 0 ? Math.max(...pauses) : null,
    answers: snapshots.length,
  };
}
