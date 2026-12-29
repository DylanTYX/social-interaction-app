/** Counts how long an interview is actually on screen, ignoring time away. */

/** The most one report may add. */
export const ACTIVITY_CHUNK_SECONDS = 120;

export const ACTIVITY_FLUSH_INTERVAL_MS = 30_000;

/** The longest gap between two readings that still counts as time spent. */
export const MAX_COUNTED_GAP_MS = 2 * ACTIVITY_FLUSH_INTERVAL_MS;

export interface ActiveTimeTracker {
  /**
   * Starts or stops the count; call it on every change and at least every
   * flush.
   */
  setCounting(counting: boolean, nowMs: number): void;
  /**
   * Returns the whole seconds counted so far, up to one report, and removes
   * them.
   */
  take(nowMs: number): number;
  /** Puts back seconds whose report failed to save. */
  restore(seconds: number): void;
}

export function createActiveTimeTracker(): ActiveTimeTracker {
  let countingSince: number | null = null;
  let pendingMs = 0;

  const settle = (nowMs: number) => {
    if (countingSince === null) return;
    pendingMs += Math.min(
      Math.max(0, nowMs - countingSince),
      MAX_COUNTED_GAP_MS,
    );
    countingSince = nowMs;
  };

  return {
    setCounting(counting, nowMs) {
      settle(nowMs);
      countingSince = counting ? (countingSince ?? nowMs) : null;
    },
    take(nowMs) {
      settle(nowMs);
      // The leftover fraction of a second is kept for the next report.
      const seconds = Math.min(
        Math.floor(pendingMs / 1000),
        ACTIVITY_CHUNK_SECONDS,
      );
      pendingMs -= seconds * 1000;
      return seconds;
    },
    restore(seconds) {
      pendingMs += Math.max(0, seconds) * 1000;
    },
  };
}
