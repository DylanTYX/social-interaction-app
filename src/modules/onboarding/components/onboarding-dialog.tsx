"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { saveInterviewSetup } from "@/modules/interview/domain/interview-setup";
import {
  isOnboardingComplete,
  markOnboardingComplete,
  START_TOUR_EVENT,
} from "@/modules/onboarding/client/onboarding";
import {
  ONBOARDING_GOALS,
  type OnboardingGoal,
} from "@/modules/onboarding/domain/onboarding-goals";
import { createDefaultInterviewSetup } from "@/modules/sessions/domain/setup-config";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

const SCENARIO = "custom";

/** Asks a new user what they are preparing for, and starts setup from it. */
export function OnboardingDialog() {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  // Storage is only readable in the browser, so this waits for the mount.
  useEffect(() => {
    let cancelled = false;
    queueMicrotask(() => {
      if (!cancelled && !isOnboardingComplete()) setOpen(true);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const complete = () => {
    markOnboardingComplete();
    setOpen(false);
  };

  const handlePick = ({ brief, practiceMode }: OnboardingGoal) => {
    saveInterviewSetup({
      ...createDefaultInterviewSetup(),
      scenarioValue: SCENARIO,
      customScenarioBrief: brief,
      practiceMode,
    });
    complete();
    router.push(`/simulate/setup?mode=${practiceMode}&scenario=${SCENARIO}`);
  };

  const handleSkip = () => {
    complete();
    window.dispatchEvent(new Event(START_TOUR_EVENT));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>What are you preparing for?</DialogTitle>
          <DialogDescription>
            We&apos;ll set up your first interview from it. You can change
            everything in the setup wizard.
          </DialogDescription>
        </DialogHeader>
        <div className="grid gap-2">
          {ONBOARDING_GOALS.map((goal) => (
            <Button
              key={goal.id}
              variant="outline"
              className="h-auto w-full min-w-0 flex-col items-start gap-1 py-3 text-left whitespace-normal"
              onClick={() => handlePick(goal)}
            >
              <span className="font-semibold text-foreground">
                {goal.title}
              </span>
              <span className="text-xs font-normal text-muted-foreground">
                {goal.description}
              </span>
            </Button>
          ))}
        </div>
        <Button variant="ghost" onClick={handleSkip}>
          Skip for now
        </Button>
      </DialogContent>
    </Dialog>
  );
}
