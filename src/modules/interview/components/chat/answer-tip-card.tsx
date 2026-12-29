import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";
import { cn } from "@/shared/lib/utils";

import { ActivityLine } from "./activity-line";

/** Coaching on the answer just given. */
export function AnswerTipCard({
  tip,
  className,
}: {
  tip: AnswerTip | "loading";
  className?: string;
}) {
  return (
    <div
      role="status"
      className={cn(
        "rounded-xl border border-border bg-card px-4 py-3 text-left text-sm leading-relaxed text-foreground",
        className,
      )}
    >
      {tip === "loading" ? (
        <ActivityLine>Reading your answer…</ActivityLine>
      ) : (
        <>
          {tip.strength && (
            <p>
              <strong className="font-semibold text-success-emphasis">
                Good.
              </strong>{" "}
              {tip.strength}
            </p>
          )}
          {tip.nextStep && (
            <p className={cn(tip.strength && "mt-1")}>
              <strong className="font-semibold text-warning-emphasis">
                Tip.
              </strong>{" "}
              {tip.nextStep}
            </p>
          )}
        </>
      )}
    </div>
  );
}
