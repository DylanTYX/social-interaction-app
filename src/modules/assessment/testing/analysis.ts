import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";

/** A strong behavioural answer, with any field overridden. */
export function makeAnalysis(
  overrides: Partial<AnalysisResult> = {},
): AnalysisResult {
  return {
    overallScore: 80,
    starAnalysis: {
      situation: { present: true, quality: 8, context: "" },
      task: { present: true, quality: 8, clarity: "" },
      action: {
        present: true,
        quality: 8,
        specificity: 8,
        ownership: 8,
        summary: "",
      },
      result: { present: true, quality: 8, quantified: true, impact: "" },
    },
    specificityMetrics: {
      hasMetrics: true,
      metricCount: 2,
      hasTimeframes: true,
      hasStakeholders: true,
      vaguenessScore: 2,
      concreteExamples: 2,
    },
    confidenceIndicators: {
      hesitationMarkers: 0,
      assertivenessScore: 8,
      qualificationCount: 0,
      revisionsCount: 0,
      clarity: 8,
    },
    responseQuality: {
      length: 120,
      isRelevant: true,
      addressesExplicitly: true,
      depthLevel: "deep",
      thinkingVisible: true,
    },
    strengths: ["clear ownership"],
    gaps: [],
    followupTopics: ["tradeoffs"],
    ...overrides,
  };
}
