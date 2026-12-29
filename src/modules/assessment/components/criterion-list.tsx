import type { ReactNode } from "react";

import { HIGHEST_LEVEL } from "@/modules/assessment/domain/rubrics";
import { cn } from "@/shared/lib/utils";

/** Five segments filled up to a mark from 1 to 5. */
function LevelPips({ value, muted }: { value: number; muted?: boolean }) {
  // Filled to the mark that is printed beside it.
  const shown = Math.round(value * 10) / 10;
  return (
    <span className="flex w-20 sm:w-28 shrink-0 gap-1" aria-hidden>
      {Array.from({ length: HIGHEST_LEVEL }, (_, index) => (
        <span
          key={index}
          className="h-2 flex-1 overflow-hidden rounded-[3px] bg-border"
        >
          <span
            className={cn("block h-full", muted ? "bg-warning" : "bg-primary")}
            style={{
              width: `${Math.min(1, Math.max(0, shown - index)) * 100}%`,
            }}
          />
        </span>
      ))}
    </span>
  );
}

export interface CriterionRow {
  key: string;
  label: string;
  /** From 1 to 5. */
  average: number;
  note?: ReactNode;
  /** Shown after the mark, such as how it has changed. */
  detail?: ReactNode;
}

/** The parts a score is made of, each marked out of 5. */
export function CriterionList({
  criteria,
  weakestKey,
}: {
  criteria: readonly CriterionRow[];
  /** Drawn in amber as the part to work on. */
  weakestKey?: string | null;
}) {
  return (
    <ul className="divide-y divide-border border-y border-border">
      {criteria.map(({ key, label, average, note, detail }) => (
        <li key={key} className="flex items-center gap-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-foreground">{label}</p>
            {note && (
              <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                {note}
              </p>
            )}
          </div>
          <LevelPips value={average} muted={key === weakestKey} />
          <p className="w-8 shrink-0 text-right font-semibold text-foreground tabular-nums">
            {average.toFixed(1)}
            <span className="sr-only"> out of 5</span>
          </p>
          {detail !== undefined && (
            <div className="w-14 shrink-0 text-right text-xs tabular-nums">
              {detail}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}
