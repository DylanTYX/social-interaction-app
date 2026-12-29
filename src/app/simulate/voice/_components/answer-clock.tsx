"use client";

import { useEffect, useState } from "react";

/** The clock counts up until this close to the limit, then counts down. */
const SHOW_REMAINING_SECONDS = 30;

function formatClock(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

/** How long the current answer has run. */
export function AnswerClock({
  deadlineMs,
  limitSeconds,
}: {
  /** When the answer will be cut off. */
  deadlineMs: number;
  limitSeconds: number;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    const sample = () => setNowMs(Date.now());
    queueMicrotask(sample);
    const id = setInterval(sample, 500);
    return () => clearInterval(id);
  }, []);

  const remaining =
    nowMs === null
      ? limitSeconds
      : Math.min(
          limitSeconds,
          Math.max(0, Math.ceil((deadlineMs - nowMs) / 1000)),
        );
  if (remaining <= SHOW_REMAINING_SECONDS) {
    return (
      <span className="font-medium text-white">
        {formatClock(remaining)} left for this answer.
      </span>
    );
  }
  return (
    <span className="tabular-nums">
      {formatClock(limitSeconds - remaining)}. Take your time, short pauses are
      fine.
    </span>
  );
}
