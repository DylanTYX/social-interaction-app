import {
  SETUP_STEPS,
  type SetupStepId,
} from "@/modules/interview/domain/setup-steps";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

/** Where you are in the wizard. Earlier steps can be jumped back to. */
export function Stepper({
  currentIndex,
  onStepSelect,
}: {
  currentIndex: number;
  onStepSelect: (stepId: SetupStepId) => void;
}) {
  return (
    <ol className="grid grid-cols-4 gap-2 sm:gap-4" aria-label="Steps">
      {SETUP_STEPS.map((step, index) => {
        const isActive = index === currentIndex;
        const isReached = index <= currentIndex;
        return (
          <li key={step.id} className="min-w-0">
            <Button
              type="button"
              variant="ghost"
              size="inline"
              disabled={!isReached || isActive}
              aria-current={isActive ? "step" : undefined}
              onClick={() => onStepSelect(step.id)}
              className="group block w-full pb-1 text-left hover:bg-transparent disabled:opacity-100"
            >
              <span
                aria-hidden
                className={cn(
                  "block h-1 rounded-full transition-colors duration-300 ease-soft",
                  isReached ? "bg-primary" : "bg-border",
                )}
              />
              <span
                className={cn(
                  "mt-2.5 flex min-w-0 items-baseline gap-2 text-sm font-medium",
                  isActive && "font-semibold text-foreground",
                  isReached &&
                    !isActive &&
                    "text-muted-foreground group-hover:text-foreground",
                  !isReached && "text-muted-foreground/70",
                )}
              >
                <span
                  className={cn(
                    "text-xs tabular-nums",
                    isActive ? "text-primary" : "text-muted-foreground/70",
                  )}
                >
                  {index + 1}
                </span>
                <span className="truncate">{step.label}</span>
              </span>
            </Button>
          </li>
        );
      })}
    </ol>
  );
}
