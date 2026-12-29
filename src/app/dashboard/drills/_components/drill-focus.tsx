import { Target, X } from "lucide-react";

import type { Criterion } from "@/modules/assessment/domain/rubrics";
import { Button } from "@/shared/components/ui/button";
import { capitalise } from "@/shared/lib/text";

/** The part of an answer this drill is practising. */
export function DrillFocus({
  criterion: { label, advice },
  onClear,
}: {
  criterion: Criterion;
  onClear: () => void;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg bg-primary-subtle px-4 py-3">
      <Target className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden />
      <p className="min-w-0 flex-1 text-sm leading-relaxed text-foreground">
        <span className="font-semibold">Working on: {label}.</span>{" "}
        {capitalise(advice)}.
      </p>
      <Button
        variant="ghost"
        size="icon"
        className="-my-1.5 -mr-2 size-8"
        aria-label={`Stop working on ${label}`}
        onClick={onClear}
      >
        <X />
      </Button>
    </div>
  );
}
