import { ArrowRight, ChevronLeft, Mic } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/components/ui/button";

/** What the step buttons need to know, wherever they are shown. */
export interface SetupActionsProps {
  isVoice: boolean;
  isFirstStep: boolean;
  isLastStep: boolean;
  /** Null when the step is complete; empty when it is not but goes unsaid. */
  blockedReason: string | null;
  isCheckingMicrophone: boolean;
  isLaunching: boolean;
  onBack: () => void;
  onNext: () => void;
}

/** Continue and Back: stacked in the summary card, or in a bar on phones. */
export function SetupActions({
  isVoice,
  isFirstStep,
  isLastStep,
  blockedReason,
  isCheckingMicrophone,
  isLaunching,
  onBack,
  onNext,
  layout,
}: SetupActionsProps & { layout: "stack" | "bar" }) {
  const isStacked = layout === "stack";
  const startLabel = isCheckingMicrophone
    ? "Checking microphone…"
    : isLaunching
      ? "Starting…"
      : "Start interview";

  const next = (
    <Button
      className={isStacked ? "w-full" : "min-w-0 flex-1"}
      onClick={onNext}
      disabled={blockedReason !== null || isLaunching || isCheckingMicrophone}
    >
      {isLastStep ? (
        <>
          {isVoice && <Mic />}
          {startLabel}
        </>
      ) : (
        <>
          Continue
          <ArrowRight />
        </>
      )}
    </Button>
  );
  const back = (
    <Button
      variant="ghost"
      className={
        isStacked
          ? "w-full text-muted-foreground"
          : "shrink-0 text-muted-foreground"
      }
      onClick={onBack}
    >
      <ChevronLeft />
      {isFirstStep ? "Cancel" : "Back"}
    </Button>
  );

  return isStacked ? (
    <>
      {next}
      {back}
    </>
  ) : (
    <div className="flex items-center gap-2">
      {back}
      {next}
    </div>
  );
}

/** Why the step cannot be left yet. */
export function BlockedReason({ children }: { children: ReactNode }) {
  if (!children) return null;
  return (
    <p className="text-xs leading-5 text-warning-emphasis" role="status">
      {children}
    </p>
  );
}
