import {
  describeProgress,
  type InterviewProgress,
} from "@/modules/interview/domain/interview-progress";
import { cn } from "@/shared/lib/utils";

/** "Question 2 of 4", over one segment per question. */
export function QuestionProgress({
  progress,
  onDark = false,
  className,
}: {
  progress: InterviewProgress;
  onDark?: boolean;
  className?: string;
}) {
  return (
    <div className={cn("w-full max-w-56", className)}>
      <p
        className={cn(
          "text-sm font-medium tabular-nums",
          onDark ? "text-white" : "text-foreground",
        )}
      >
        {describeProgress(progress)}
      </p>
      <div className="mt-2 flex gap-1" aria-hidden>
        {Array.from({ length: progress.total }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full transition-colors duration-300",
              index < progress.answered
                ? onDark
                  ? "bg-white"
                  : "bg-primary"
                : index === progress.answered
                  ? onDark
                    ? "bg-white/50"
                    : "bg-primary/40"
                  : onDark
                    ? "bg-white/15"
                    : "bg-border",
            )}
          />
        ))}
      </div>
    </div>
  );
}
