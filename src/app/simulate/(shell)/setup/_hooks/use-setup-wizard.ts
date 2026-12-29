import { useRouter } from "next/navigation";
import { useState } from "react";

import type { SetupActionsProps } from "@/modules/interview/components/setup/setup-actions";
import {
  SETUP_STEPS,
  type SetupStepId,
  stepBlockedReason,
} from "@/modules/interview/domain/setup-steps";

import { getLaunchMode, useLaunchInterview } from "./use-launch-interview";
import { useMicrophoneCheck } from "./use-microphone-check";
import { useSetupDocuments } from "./use-setup-documents";
import { useSetupDraft } from "./use-setup-draft";
import { useSetupPersona } from "./use-setup-persona";

/** The setup being built, the step it is on, and what the buttons do. */
export function useSetupWizard() {
  const router = useRouter();
  const [stepIndex, setStepIndex] = useState(0);
  const [direction, setDirection] = useState<"forward" | "back">("forward");

  const { setup, setSetup, updateSetup, updateMode } = useSetupDraft();
  const persona = useSetupPersona(setup.personaConfig, setSetup);
  const documents = useSetupDocuments(setup);
  const microphone = useMicrophoneCheck();
  const launch = useLaunchInterview({
    setup,
    documents,
    personas: persona.library.library,
  });

  const step = SETUP_STEPS[stepIndex];
  const isFirstStep = stepIndex === 0;
  const isLastStep = stepIndex === SETUP_STEPS.length - 1;

  const goToIndex = (nextIndex: number) => {
    setDirection(nextIndex < stepIndex ? "back" : "forward");
    setStepIndex(nextIndex);
  };

  const startInterview = async () => {
    const needsMicrophone =
      setup.practiceMode === "voice" || getLaunchMode(setup) === "voice";
    if (needsMicrophone && microphone.status !== "ready") {
      const works = await microphone.check();
      if (!works) return;
    }
    await launch.launch();
  };

  const actions: SetupActionsProps = {
    isVoice: setup.practiceMode === "voice",
    isFirstStep,
    isLastStep,
    blockedReason: stepBlockedReason(step.id, setup, documents.missing),
    isCheckingMicrophone: microphone.status === "checking",
    isLaunching: launch.isLaunching,
    onBack: () => {
      if (isFirstStep) router.push("/dashboard");
      else goToIndex(stepIndex - 1);
    },
    onNext: () => {
      if (isLastStep) void startInterview();
      else goToIndex(stepIndex + 1);
    },
  };

  return {
    setup,
    updateSetup,
    updateMode,
    persona,
    documents,
    microphone,
    step,
    stepIndex,
    direction,
    goToStep: (id: SetupStepId) =>
      goToIndex(SETUP_STEPS.findIndex((candidate) => candidate.id === id)),
    actions,
    error: launch.error ?? persona.library.error,
  };
}

export type SetupWizardState = ReturnType<typeof useSetupWizard>;
