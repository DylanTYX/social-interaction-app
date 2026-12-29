"use client";

import {
  PRACTICE_LEVEL_SPECS,
  PRACTICE_LEVELS,
  type PracticeLevel,
} from "@/modules/sessions/domain/practice-level";
import { Button } from "@/shared/components/ui/button";
import { ChoiceCard, ChoiceCards } from "@/shared/components/ui/choice-cards";

import { SetupQuestion } from "./setup-question";

/** How hard it should be, which fills in everything beside it. */
export function LevelSection({
  value,
  isAdjusted,
  onChange,
  onUndo,
}: {
  value: PracticeLevel | undefined;
  /** Something the level filled in has been changed since. */
  isAdjusted: boolean;
  onChange: (level: PracticeLevel) => void;
  /** Brings back the changes a level replaced, when there were any. */
  onUndo: (() => void) | null;
}) {
  const label = value && PRACTICE_LEVEL_SPECS[value].label;
  return (
    <SetupQuestion
      title="How hard should it be?"
      id="setup-level"
      // Beside the title, because the bar on phones can cover what is below.
      action={
        value && (
          <div role="status" className="shrink-0">
            {isAdjusted && (
              <Button
                type="button"
                variant="link"
                size="inline"
                onClick={() => onChange(value)}
              >
                Reset to {label}
              </Button>
            )}
            {onUndo && (
              <>
                <span className="sr-only">{label} replaced your changes.</span>
                <Button
                  type="button"
                  variant="link"
                  size="inline"
                  onClick={onUndo}
                >
                  Restore my changes
                </Button>
              </>
            )}
          </div>
        )
      }
    >
      <ChoiceCards
        aria-labelledby="setup-level"
        value={value ?? null}
        onValueChange={(level) => onChange(level as PracticeLevel)}
        className="sm:grid-cols-3"
      >
        {PRACTICE_LEVELS.map((level) => (
          <ChoiceCard key={level} value={level}>
            <span className="block text-sm font-medium text-foreground">
              {PRACTICE_LEVEL_SPECS[level].label}
              {level === value && isAdjusted && ", adjusted"}
            </span>
            <span className="mt-1 block text-sm text-muted-foreground">
              {PRACTICE_LEVEL_SPECS[level].hint}
            </span>
          </ChoiceCard>
        ))}
      </ChoiceCards>
    </SetupQuestion>
  );
}
