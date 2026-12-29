"use client";

import { AnswerCountdown } from "@/shared/components/answer-countdown";
import { useAnswerTimer } from "@/shared/hooks/use-answer-timer";

/** Time left for this answer. Give it a new `key` to restart it. */
export function AnswerTimer({
  timeLimitSeconds,
  disabled,
  onExpire,
  className,
}: {
  timeLimitSeconds: number;
  /** Stops the clock while the interviewer replies. */
  disabled: boolean;
  onExpire: () => void;
  className?: string;
}) {
  const { deadlineMs } = useAnswerTimer({
    timeLimitSeconds,
    disabled,
    onExpire: () => {
      if (disabled) return false;
      onExpire();
      return true;
    },
  });
  return (
    <AnswerCountdown
      deadlineMs={deadlineMs}
      timeLimitSeconds={timeLimitSeconds}
      paused={disabled}
      label="Time left"
      className={className}
    />
  );
}
