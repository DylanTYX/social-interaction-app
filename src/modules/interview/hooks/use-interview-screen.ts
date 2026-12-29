"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { targetTurnsForRound } from "@/modules/interview/domain/interview-progress";
import { updateInterviewSetup } from "@/modules/interview/domain/interview-setup";
import { getScenarioByValue } from "@/modules/interview/domain/scenarios";
import {
  type CodeLanguage,
  DEFAULT_CODE_LANGUAGE,
} from "@/modules/rounds/domain/code-answer";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";

import {
  type InterviewBootstrap,
  useInterviewSessionBootstrap,
} from "./use-interview-session-bootstrap";
import { useInterviewTurnState } from "./use-interview-turn-state";

/** Session loading and scoring state shared by the text and voice screens. */
export function useInterviewScreen(mode: PracticeMode) {
  const router = useRouter();
  const bootstrap = useInterviewSessionBootstrap(useSearchParams(), mode);
  const { sessionId, interviewLoop, resumed } = bootstrap;

  const activeRound = interviewLoop.rounds[interviewLoop.currentRoundIndex];
  const scenario = getScenarioByValue(
    bootstrap.scenarioValue,
    bootstrap.customScenarioBrief,
  );
  const turn = useInterviewTurnState({
    sessionId,
    personaName: bootstrap.personaConfig.name,
    targetTurns: targetTurnsForRound(activeRound),
    initialAnalyses: resumed?.analyses,
    initialDecision: resumed?.lastDecision,
    initialDeliverySnapshots: resumed?.deliverySnapshots,
  });

  // Held here rather than in the editor, which remounts after every turn.
  const [codeLanguage, setCodeLanguage] = useState<CodeLanguage>(
    ROUND_TYPE_SPECS[activeRound?.type ?? "technical_swe"].defaults.language ??
      DEFAULT_CODE_LANGUAGE,
  );

  useEffect(() => {
    if (bootstrap.status === "redirect-setup") {
      router.replace(`/simulate/setup?mode=${mode}`);
    } else if (bootstrap.status === "redirect-voice") {
      router.replace("/simulate/voice?mode=voice");
    }
  }, [bootstrap.status, mode, router]);

  useRememberSetup(bootstrap, mode);

  const goToReport = () =>
    router.push(sessionId ? `/simulate/report/${sessionId}` : "/dashboard");

  return {
    mode,
    bootstrap,
    scenario,
    activeRound,
    turn,
    codeLanguage,
    setCodeLanguage,
    goToReport,
  };
}

export type InterviewScreen = ReturnType<typeof useInterviewScreen>;

/** Make this interview's settings the starting point for the next setup. */
function useRememberSetup(bootstrap: InterviewBootstrap, mode: PracticeMode) {
  const {
    status,
    scenarioValue,
    customScenarioBrief,
    streamResponses,
    liveCoachingEnabled,
    personaConfig,
    interviewLoop,
    voiceConfig,
  } = bootstrap;

  useEffect(() => {
    if (status !== "ready") return;
    updateInterviewSetup({
      scenarioValue,
      streamResponses,
      liveCoachingEnabled,
      personaConfig,
      practiceMode: mode,
      interviewLoop,
      ...(mode === "voice" ? { customScenarioBrief, voiceConfig } : {}),
    });
  }, [
    status,
    scenarioValue,
    customScenarioBrief,
    streamResponses,
    liveCoachingEnabled,
    personaConfig,
    interviewLoop,
    voiceConfig,
    mode,
  ]);
}
