/** The analysis stored with each demo answer, written by hand instead of a model. */

import {
  type CriterionLevels,
  overallScore,
} from "@/modules/assessment/domain/criteria";
import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import {
  HIGHEST_LEVEL,
  LOWEST_LEVEL,
  rubricFor,
} from "@/modules/assessment/domain/rubrics";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";

import type { PlannedRoundType } from "./plan";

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

/** What the analysis says about an answer, besides its marks. */
export interface AnswerNotes {
  strength: string;
  gap: string;
  followup: string;
}

/**
 * How each part sits around the answer's own level. One part is clearly lowest,
 * so the Progress page has something to say.
 */
const LEANINGS: Record<PlannedRoundType, Record<string, number>> = {
  behavioral: { relevance: 0.8, situation: 0.4, action: -0.1, result: -1 },
  technical_swe: {
    problemFraming: 0.2,
    approach: 0.4,
    correctness: 0.4,
    complexity: -0.2,
    edgeCases: -1,
    codeQuality: 0.1,
    communication: 0.3,
  },
  screening: { relevance: 0.5, motivation: -0.7, fit: 0, clarity: 0.2 },
};

function sentence(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}.`;
}

export function authoredAnalysis(input: {
  type: PlannedRoundType;
  /** The score to aim for, out of 100. */
  score: number;
  answer: string;
  random: () => number;
  notes: AnswerNotes;
}): AnalysisResult {
  const { type, score, answer, random, notes } = input;
  const tier = tierFor(score);
  const rubric = rubricFor(type);
  const criteria: CriterionLevels = Object.fromEntries(
    rubric.map(({ key }) => [
      key,
      round1(
        clamp(
          score / 20 + (LEANINGS[type][key] ?? 0) + (random() - 0.5) * 0.6,
          LOWEST_LEVEL,
          HIGHEST_LEVEL,
        ),
      ),
    ]),
  );
  const lowest = rubric.reduce((a, b) =>
    (criteria[b.key] ?? 0) < (criteria[a.key] ?? 0) ? b : a,
  );

  return {
    overallScore: overallScore(criteria) ?? score,
    roundType: type,
    criteria,
    strengths: tier === "weak" ? [] : [notes.strength],
    gaps: tier === "strong" ? [] : [notes.gap],
    nextStep: sentence(lowest.advice),
    followupTopics: [notes.followup],
    languageSignals: detectBehavioralSignals(answer),
  };
}

export function strategyFor(
  type: PlannedRoundType,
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
