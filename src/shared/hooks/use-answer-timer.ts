"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export function formatRemainingTime(seconds: number) {
  // Negative between the deadline passing and the auto-submit landing.
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  const remainder = safe % 60;
  return `${minutes.toString().padStart(2, "0")}:${remainder
    .toString()
    .padStart(2, "0")}`;
}

/** The per-answer deadline, and the auto-submit when it passes. */
export function useAnswerTimer({
  timeLimitSeconds,
  disabled,
  onExpire,
}: {
  timeLimitSeconds: number;
  /** Stops the clock, for example while the interviewer is speaking. */
  disabled?: boolean;
  /** Called when the deadline passes, until it returns true for "submitted". */
  onExpire: () => boolean;
}) {
  const [deadlineMs, setDeadlineMs] = useState<number>(
    () => Date.now() + timeLimitSeconds * 1000,
  );
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const hasExpiredRef = useRef(false);
  // So the paused time can be added back to the deadline on resume.
  const pausedAtRef = useRef<number | null>(null);
  // Callers rebuild `onExpire` on every keystroke; a ref keeps the interval from
  // being re-armed each time.
  const onExpireRef = useRef(onExpire);

  useEffect(() => {
    onExpireRef.current = onExpire;
  }, [onExpire]);

  const clearTimer = useCallback(() => {
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (disabled) {
      if (pausedAtRef.current === null) pausedAtRef.current = Date.now();
      clearTimer();
      return;
    }

    if (pausedAtRef.current !== null) {
      const pausedFor = Date.now() - pausedAtRef.current;
      pausedAtRef.current = null;
      if (pausedFor > 0) {
        setDeadlineMs((current) => current + pausedFor);
        return;
      }
    }

    if (timerRef.current) return;

    timerRef.current = setInterval(() => {
      if (Date.now() < deadlineMs || hasExpiredRef.current) return;

      hasExpiredRef.current = true;
      if (onExpireRef.current()) {
        clearTimer();
      } else {
        hasExpiredRef.current = false;
      }
    }, 250);

    return clearTimer;
  }, [clearTimer, deadlineMs, disabled]);

  useEffect(() => clearTimer, [clearTimer]);

  return { deadlineMs };
}

/**
 * Under a minute, or the last 15% of a short limit — whichever is sooner, so a
 * 60-second limit does not spend its whole life in the warning colour.
 */
export function isTimerWarning(
  remainingSeconds: number,
  timeLimitSeconds: number,
) {
  return remainingSeconds <= Math.min(60, timeLimitSeconds * 0.15);
}
