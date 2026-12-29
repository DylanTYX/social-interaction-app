/** Which moves the interviewer uses across answer qualities and dial settings. */

import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideInterviewAction } from "@/modules/interview/domain/decision-engine";
import { QUESTIONING_STYLES } from "@/modules/personas/domain/persona-engine";

/** Worst to best. */
const QUALITY_LADDER = [
  {
    label: "missing context",
    analysis: makeAnalysis({
      overallScore: 30,
      starAnalysis: {
        situation: { present: false, quality: 2, context: "" },
        task: { present: false, quality: 2, clarity: "" },
        action: {
          present: true,
          quality: 3,
          specificity: 3,
          ownership: 3,
          summary: "",
        },
        result: { present: false, quality: 2, quantified: false, impact: "" },
      },
    }),
  },
  {
    label: "vague action",
    analysis: makeAnalysis({
      overallScore: 45,
      starAnalysis: {
        situation: { present: true, quality: 6, context: "" },
        task: { present: true, quality: 6, clarity: "" },
        action: {
          present: true,
          quality: 3,
          specificity: 3,
          ownership: 6,
          summary: "",
        },
        result: { present: true, quality: 5, quantified: true, impact: "" },
      },
    }),
  },
  {
    label: "weak ownership",
    analysis: makeAnalysis({
      overallScore: 55,
      starAnalysis: {
        situation: { present: true, quality: 7, context: "" },
        task: { present: true, quality: 7, clarity: "" },
        action: {
          present: true,
          quality: 6,
          specificity: 6,
          ownership: 3,
          summary: "",
        },
        result: { present: true, quality: 6, quantified: true, impact: "" },
      },
    }),
  },
  {
    label: "no quantified result",
    analysis: makeAnalysis({
      overallScore: 62,
      starAnalysis: {
        situation: { present: true, quality: 7, context: "" },
        task: { present: true, quality: 7, clarity: "" },
        action: {
          present: true,
          quality: 7,
          specificity: 7,
          ownership: 7,
          summary: "",
        },
        result: { present: true, quality: 5, quantified: false, impact: "" },
      },
    }),
  },
  {
    label: "complete but hedged",
    analysis: makeAnalysis({
      overallScore: 68,
      specificityMetrics: {
        hasMetrics: true,
        metricCount: 1,
        hasTimeframes: true,
        hasStakeholders: true,
        vaguenessScore: 8,
        concreteExamples: 1,
      },
    }),
  },
  { label: "solid", analysis: makeAnalysis({ overallScore: 72 }) },
  { label: "strong", analysis: makeAnalysis({ overallScore: 85 }) },
  {
    label: "strong, hedged wording",
    analysis: makeAnalysis({
      overallScore: 85,
      languageSignals: detectBehavioralSignals(
        "I led the replatforming and we decided to move to Kafka.",
      ),
    }),
  },
] as const;

interface StrategyCoverage {
  /** Strategy to its share of all decisions. */
  shares: Record<string, number>;
  decisions: number;
  distinctStrategies: number;
  /** Which moves each answer quality can draw, in order. */
  byQuality: { label: string; strategies: string[] }[];
}

export function strategyCoverage(turns = 12): StrategyCoverage {
  const counts: Record<string, number> = {};
  const byQuality: { label: string; strategies: string[] }[] = [];

  for (const { label, analysis } of QUALITY_LADDER) {
    const seen = new Set<string>();
    for (const style of QUESTIONING_STYLES) {
      for (const probingDepth of [2, 5, 9] as const) {
        for (const unpredictability of [2, 5, 9] as const) {
          for (let turn = 0; turn < turns; turn += 1) {
            const { strategy } = decideInterviewAction(analysis, {
              personaName: "coverage",
              questioningStyle: style,
              probingDepth,
              unpredictability,
              pushback: 5,
              strictness: 5,
              warmth: 5,
              seed: { sessionId: "coverage", turnIndex: turn },
              uncoveredCompetency: "how they handle a production incident",
            });
            counts[strategy] = (counts[strategy] ?? 0) + 1;
            seen.add(strategy);
          }
        }
      }
    }
    byQuality.push({ label, strategies: [...seen].sort() });
  }

  const decisions = Object.values(counts).reduce((a, b) => a + b, 0);
  return {
    shares: Object.fromEntries(
      Object.entries(counts)
        .sort((a, b) => b[1] - a[1])
        .map(([strategy, n]) => [strategy, n / decisions]),
    ),
    decisions,
    distinctStrategies: Object.keys(counts).length,
    byQuality,
  };
}
