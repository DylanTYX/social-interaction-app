import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";

/** A strong behavioural answer, with any field overridden. */
export function makeAnalysis(
  overrides: Partial<AnalysisResult> = {},
): AnalysisResult {
  return {
    overallScore: 85,
    roundType: "behavioral",
    criteria: { relevance: 5, situation: 4, action: 4, result: 4 },
    strengths: ["Clear ownership"],
    gaps: [],
    nextStep: null,
    followupTopics: ["trade-offs"],
    languageSignals: {
      signals: [],
      firstPersonSingular: 3,
      firstPersonPlural: 0,
    },
    ...overrides,
  };
}
