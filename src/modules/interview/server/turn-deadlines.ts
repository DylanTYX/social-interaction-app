/** How long a turn waits, in milliseconds, for work it can go on without. */

/** For the answer's score, which steers the reply. */
export const STEER_DEADLINE_MS = Number(process.env.STEER_DEADLINE_MS ?? 4000);

/** For a late score, after the reply and before the turn is stored. */
export const PERSIST_DEADLINE_MS = Number(
  process.env.PERSIST_DEADLINE_MS ?? 3000,
);

/** For job-description retrieval, before the score is even requested. */
export const RETRIEVAL_DEADLINE_MS = Number(
  process.env.RETRIEVAL_DEADLINE_MS ?? 3000,
);

/**
 * Resolve to null once `ms` has passed. `promise` keeps running, so a caller
 * holding it can still use a late result.
 */
export async function raceDeadline<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T | null> {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      promise,
      new Promise<null>((resolve) => {
        timeout = setTimeout(() => resolve(null), ms);
      }),
    ]);
  } finally {
    clearTimeout(timeout);
  }
}

/** Like `raceDeadline`, with a deadline of zero meaning none. */
export function withDeadline<T>(
  promise: Promise<T>,
  ms: number,
): Promise<T | null> {
  return ms > 0 ? raceDeadline(promise, ms) : promise;
}
