"use client";

import {
  BlockedReason,
  SetupActions,
} from "@/modules/interview/components/setup/setup-actions";
import { SetupSummary } from "@/modules/interview/components/setup/setup-summary";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { cn } from "@/shared/lib/utils";

import { CurrentStep } from "./current-step";
import { Stepper } from "./stepper";
import { useSetupWizard } from "../_hooks/use-setup-wizard";

export function SetupWizard() {
  const wizard = useSetupWizard();
  const { step, actions, error } = wizard;

  return (
    <>
      <Stepper currentIndex={wizard.stepIndex} onStepSelect={wizard.goToStep} />

      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          {/* Keyed so each step remounts and its entrance animation replays. */}
          <div
            key={step.id}
            className={cn(
              "animate-in fade-in-0 duration-300 ease-soft",
              wizard.direction === "forward"
                ? "slide-in-from-right-4"
                : "slide-in-from-left-4",
            )}
          >
            <CurrentStep wizard={wizard} />
          </div>

          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}
        </div>

        <div className="lg:sticky lg:top-8">
          <SetupSummary
            setup={wizard.documents.resolvedSetup}
            microphoneStatus={wizard.microphone.status}
            stepLabel={step.label}
            actions={actions}
          />
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-[calc(3.5rem+env(safe-area-inset-bottom))] z-30 space-y-2 border-t border-border bg-card px-6 py-3 lg:hidden">
        <BlockedReason>{actions.blockedReason}</BlockedReason>
        <SetupActions {...actions} layout="bar" />
      </div>
    </>
  );
}
