import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { rubricAverage } from "@/modules/assessment/domain/rubric-average";

import type { InterviewSessionState } from "./interview-session-state";

export interface InterviewMetrics {
  sessionId: string;
  personaName: string;
  turnCount: number;
  followupCount: number;
  averageOverallScore: number;
  averageSTARScore: number;
  averageSpecificityScore: number;
  averageConfidenceScore: number;
  improvementTrend: "improving" | "declining" | "stable";
  dominantGap: string;
  lastUpdated: string;
}

interface MetricsSnapshot {
  analyses: AnalysisResult[];
  state: InterviewSessionState;
  /** Turns taken before a resume, which `state.turnCount` does not include. */
  restoredTurns: number;
}

function getAverage(values: number[]): number {
  if (values.length === 0) {
    return 0;
  }

  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

const MIN_TURNS_FOR_TREND = 4;
/** On a 0-100 scale. */
const TREND_THRESHOLD = 8;

function getTrend(values: number[]): "improving" | "declining" | "stable" {
  if (values.length < MIN_TURNS_FOR_TREND) {
    return "stable";
  }

  // Halves rather than the first and last answers, which vary too much alone.
  const midpoint = Math.floor(values.length / 2);
  const firstHalf = values.slice(0, midpoint);
  const secondHalf = values.slice(values.length - midpoint);

  const delta = getAverage(secondHalf) - getAverage(firstHalf);

  if (delta > TREND_THRESHOLD) return "improving";
  if (delta < -TREND_THRESHOLD) return "declining";
  return "stable";
}

function getDominantGap(analyses: AnalysisResult[]): string {
  if (analyses.length === 0) {
    return "No analysis available yet.";
  }

  const gapCounts = new Map<string, number>();

  for (const analysis of analyses) {
    for (const gap of analysis.gaps) {
      gapCounts.set(gap, (gapCounts.get(gap) ?? 0) + 1);
    }
  }

  let dominantGap = "No dominant gap detected.";
  let dominantCount = 0;

  for (const [gap, count] of gapCounts.entries()) {
    if (count > dominantCount) {
      dominantGap = gap;
      dominantCount = count;
    }
  }

  return dominantGap;
}

export function buildInterviewMetrics(
  snapshot: MetricsSnapshot,
): InterviewMetrics {
  const { analyses, state, restoredTurns } = snapshot;

  const overallScores = analyses.map((analysis) => analysis.overallScore);
  const specificityScores = analyses.map(
    (analysis) => analysis.specificityMetrics.vaguenessScore,
  );
  const confidenceScores = analyses.map(
    (analysis) => analysis.confidenceIndicators.assertivenessScore,
  );
  return {
    sessionId: state.sessionId,
    personaName: state.personaName,
    turnCount: restoredTurns + state.turnCount,
    followupCount: state.followupCount,
    averageOverallScore: getAverage(overallScores),
    averageSTARScore: getAverage(analyses.map(rubricAverage)),
    averageSpecificityScore: getAverage(specificityScores),
    averageConfidenceScore: getAverage(confidenceScores),
    improvementTrend: getTrend(overallScores),
    dominantGap: getDominantGap(analyses),
    lastUpdated: state.updatedAt,
  };
}
