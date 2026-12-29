"use client";

import { useEffect, useState } from "react";

import {
  formatRemainingTime,
  isTimerWarning,
} from "@/shared/hooks/use-answer-timer";
import { cn } from "@/shared/lib/utils";

/** The "Response timer: 04:32" line above the answer box. */
export function AnswerCountdown({
  deadlineMs,
  timeLimitSeconds,
  paused = false,
  label = "Response timer",
  className,
}: {
  /** From `useAnswerTimer`, which owns expiry and auto-submit. */
  deadlineMs?: number;
  timeLimitSeconds: number;
  /** Holds the digits at their last reading. */
  paused?: boolean;
  /** Pass `null` to show the digits alone, where the layout labels them. */
  label?: string | null;
  className?: string;
}) {
  const [reading, setReading] = useState<{
    deadlineMs: number;
    clockMs: number;
  } | null>(null);

  useEffect(() => {
    if (paused) return;

    const deadline = deadlineMs ?? Date.now() + timeLimitSeconds * 1000;
    const sample = () =>
      setReading({ deadlineMs: deadline, clockMs: Date.now() });

    queueMicrotask(sample);
    const id = setInterval(sample, 250);
    return () => clearInterval(id);
  }, [paused, deadlineMs, timeLimitSeconds]);

  const remainingSeconds = reading
    ? Math.max(0, Math.ceil((reading.deadlineMs - reading.clockMs) / 1000))
    : timeLimitSeconds;
  const warning = isTimerWarning(remainingSeconds, timeLimitSeconds);

  return (
    <div
      className={cn(
        "text-xs font-medium transition-colors duration-150",
        warning ? "text-warning-emphasis" : "text-muted-foreground",
        className,
      )}
    >
      {label !== null && <>{label}: </>}
      {formatRemainingTime(remainingSeconds)}
    </div>
  );
}
