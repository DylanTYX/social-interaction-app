import { Loader2 } from "lucide-react";

import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";
import { cn } from "@/shared/lib/utils";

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
        "rounded-lg border border-warning-border bg-warning-subtle px-3.5 py-2.5 text-left text-sm leading-relaxed text-warning-emphasis",
        className,
      )}
    >
      {tip === "loading" ? (
        <span className="flex items-center gap-2">
          <Loader2 className="size-3.5 animate-spin" aria-hidden />
          Reading your answer…
        </span>
      ) : (
        <>
          {tip.strength && (
            <p>
              <strong className="font-semibold">Good.</strong> {tip.strength}
            </p>
          )}
          {tip.nextStep && (
            <p className={cn(tip.strength && "mt-1")}>
              <strong className="font-semibold">Tip.</strong> {tip.nextStep}
            </p>
          )}
        </>
      )}
    </div>
  );
}
