"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";

import { updateInterviewSetup } from "@/modules/interview/domain/interview-setup";
import { getScenarioByValue } from "@/modules/interview/domain/scenarios";
import {
  type CodeLanguage,
  DEFAULT_CODE_LANGUAGE,
} from "@/modules/rounds/domain/code-answer";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { questionsForRound } from "@/modules/rounds/domain/round-length";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";

import {
  type InterviewBootstrap,
  useInterviewSessionBootstrap,
} from "./use-interview-session-bootstrap";
import { useInterviewTurnState } from "./use-interview-turn-state";

interface CodeDraft {
  /** The problem the code is for. */
  problem: string | null;
  code: string;
}

/** Session loading and progress shared by the text and voice screens. */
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
    totalQuestions: questionsForRound(activeRound),
    resumed,
  });

  // Held here because leaving the editor unmounts it.
  const [codeDraft, setCodeDraft] = useState<CodeDraft>({
    problem: null,
    code: "",
  });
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
    codeDraft,
    setCodeDraft,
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
