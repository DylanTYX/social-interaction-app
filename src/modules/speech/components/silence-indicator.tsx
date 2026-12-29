"use client";

import { useEffect, useState } from "react";

import type { SilenceDeadline } from "@/modules/speech/hooks/use-speech-answer";
import { cn } from "@/shared/lib/utils";

/** The countdown before a quiet answer ends itself. */
export function SilenceIndicator({
  deadline,
  className,
}: {
  deadline: SilenceDeadline | null;
  className?: string;
}) {
  // Stored with the deadline it was taken for, so a sample from an earlier
  // pause is ignored.
  const [reading, setReading] = useState<{
    atMs: number;
    nowMs: number;
  } | null>(null);

  const deadlineAtMs = deadline?.atMs ?? null;

  useEffect(() => {
    if (deadlineAtMs === null) return;

    const sample = () => setReading({ atMs: deadlineAtMs, nowMs: Date.now() });
    queueMicrotask(sample);
    const id = setInterval(sample, 100);
    return () => clearInterval(id);
  }, [deadlineAtMs]);

  if (deadline === null || deadlineAtMs === null) return null;
  if (!reading || reading.atMs !== deadlineAtMs) return null;

  const secondsLeft = Math.max(
    1,
    Math.ceil((deadlineAtMs - reading.nowMs) / 1000),
  );

  return (
    <div
      aria-live="polite"
      className={cn(
        "text-xs font-medium text-warning transition-colors duration-150",
        className,
      )}
    >
      {deadline.pending === "submit"
        ? `Submitting in ${secondsLeft}s…`
        : `Checking you're still there in ${secondsLeft}s…`}
    </div>
  );
}
