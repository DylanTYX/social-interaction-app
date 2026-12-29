/** The analysis stored with each demo answer, written by hand instead of a model. */

import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";
import {
  analyzeText,
  detectBehavioralSignals,
} from "@/modules/assessment/domain/text-metrics";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";

export type Tier = "weak" | "ok" | "strong";

export function tierFor(score: number): Tier {
  return score < 60 ? "weak" : score < 70 ? "ok" : "strong";
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function round1(value: number): number {
  return Math.round(value * 10) / 10;
}

/** What the analysis says about an answer, besides its scores. */
export interface AnswerNotes {
  strength: string;
  gap: string;
  followup: string;
}

export function authoredAnalysis(input: {
  type: InterviewRoundType;
  score: number;
  answer: string;
  random: () => number;
  notes: AnswerNotes;
}): AnalysisResult {
  const { type, score, answer, random, notes } = input;
  const tier = tierFor(score);
  const counted = analyzeText(answer);
  /** A 0-10 rating near the answer's overall score, nudged at random. */
  const rating = (offset: number) =>
    round1(clamp(score / 10 + offset + (random() - 0.5) * 1.2, 0, 10));

  const star = {
    situation: {
      present: true,
      quality: rating(1),
      context: "Context is set in a sentence.",
    },
    task: {
      present: true,
      quality: rating(0.4),
      clarity:
        tier === "weak"
          ? "Shared task; personal role unclear."
          : "Own responsibility stated.",
    },
    action: {
      present: true,
      quality: rating(tier === "weak" ? -0.6 : 0.3),
      specificity: tier === "weak" ? 3 : tier === "ok" ? 6 : 8,
      ownership: tier === "weak" ? 3 : tier === "ok" ? 6 : 8,
      summary:
        tier === "weak"
          ? "Team activity described."
          : "Specific personal steps described.",
    },
    result: {
      present: tier !== "weak" || random() > 0.35,
      quality: rating(tier === "strong" ? -0.4 : -1.6),
      quantified: tier === "strong",
      impact:
        tier === "strong"
          ? "Measured outcome given."
          : "Outcome stated without a measure.",
    },
  };

  const technical = isTechnicalRound(type)
    ? {
        problemFraming: rating(tier === "strong" ? 0.8 : -0.4),
        approach: rating(0.6),
        correctness: rating(0.4),
        complexity: rating(tier === "weak" ? -1.4 : -0.2),
        communication: rating(0.5),
        // Kept lowest, so the analytics page has a clear weakest part.
        edgeCases: rating(tier === "strong" ? -0.6 : -1.8),
        codeQuality: rating(0.2),
      }
    : undefined;

  return {
    overallScore: score,
    roundType: type,
    starAnalysis: star,
    technicalScores: technical,
    specificityMetrics: {
      hasMetrics: counted.hasMetrics,
      metricCount: counted.metricCount,
      hasTimeframes: counted.hasTimeframes,
      hasStakeholders: tier !== "weak",
      vaguenessScore: tier === "weak" ? 7 : tier === "ok" ? 4 : 2,
      concreteExamples:
        tier === "weak" ? (random() > 0.5 ? 0 : 1) : tier === "ok" ? 1 : 2,
    },
    confidenceIndicators: {
      hesitationMarkers: counted.hesitationMarkers,
      assertivenessScore: tier === "weak" ? 5 : tier === "ok" ? 6.5 : 8,
      clarity: tier === "weak" ? 5 : tier === "ok" ? 7 : 8.5,
      qualificationCount: counted.qualificationCount,
      revisionsCount: counted.revisionsCount,
    },
    responseQuality: {
      length: counted.wordCount,
      isRelevant: true,
      addressesExplicitly: tier !== "weak" || random() > 0.3,
      depthLevel:
        tier === "weak" ? "surface" : tier === "ok" ? "moderate" : "deep",
      thinkingVisible: tier !== "weak",
    },
    languageSignals: detectBehavioralSignals(answer),
    strengths: tier === "weak" ? [] : [notes.strength],
    gaps: tier === "strong" ? [] : [notes.gap],
    followupTopics: [notes.followup],
    omittedFields: [],
  };
}

export function strategyFor(
  type: InterviewRoundType,
  tier: Tier,
): InterviewStrategy {
  if (isTechnicalRound(type)) {
    return tier === "weak"
      ? "PROBE_ACTION"
      : tier === "ok"
        ? "ASSESS_THINKING"
        : "HYPOTHETICAL_TWIST";
  }
  return tier === "weak"
    ? "CHALLENGE_OWNERSHIP"
    : tier === "ok"
      ? "EXPLORE_RESULT"
      : "ACKNOWLEDGE_STRENGTH";
}
