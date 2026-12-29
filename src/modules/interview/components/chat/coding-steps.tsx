import { Check } from "lucide-react";

import type { TranscriptMessage } from "@/modules/interview/domain/transcript";
import { cn } from "@/shared/lib/utils";

const STEPS = ["Talk it through", "Write the code", "Discuss"] as const;

function currentStep(messages: readonly TranscriptMessage[]): number {
  const answers = messages.filter(({ role }) => role === "user");
  if (answers.some(({ content }) => content.includes("```"))) return 2;
  return answers.length > 0 ? 1 : 0;
}

/** The three parts of a coding interview, and which one this is. */
export function CodingSteps({
  messages,
}: {
  messages: readonly TranscriptMessage[];
}) {
  const current = currentStep(messages);
  return (
    <ol className="hidden items-center gap-7 text-sm lg:flex">
      {STEPS.map((step, index) => {
        const isDone = index < current;
        const isCurrent = index === current;
        return (
          <li
            key={step}
            aria-current={isCurrent ? "step" : undefined}
            className={cn(
              "flex items-center gap-2 transition-colors duration-150",
              isCurrent
                ? "font-semibold text-foreground"
                : "text-muted-foreground",
            )}
          >
            <span
              className={cn(
                "flex size-6 items-center justify-center rounded-full border text-xs font-semibold tabular-nums",
                isCurrent &&
                  "border-primary bg-primary text-primary-foreground",
                isDone && "border-success-border bg-success-subtle",
                !isCurrent && !isDone && "border-input",
              )}
            >
              {isDone ? (
                <Check
                  className="size-3.5 text-success-emphasis"
                  aria-label="Done"
                />
              ) : (
                index + 1
              )}
            </span>
            {step}
          </li>
        );
      })}
    </ol>
  );
}
