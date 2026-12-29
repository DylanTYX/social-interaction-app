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
    <ol className="hidden items-center gap-5 text-sm lg:flex">
      {STEPS.map((step, index) => (
        <li
          key={step}
          aria-current={index === current ? "step" : undefined}
          className={cn(
            "flex items-center gap-1.5",
            index === current
              ? "font-semibold text-foreground"
              : "text-muted-foreground",
          )}
        >
          {step}
          {index < current && (
            <Check className="size-4 text-success" aria-label="done" />
          )}
        </li>
      ))}
    </ol>
  );
}
