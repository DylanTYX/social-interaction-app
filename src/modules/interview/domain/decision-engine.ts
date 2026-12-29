import { difficultyBias } from "@/modules/assessment/domain/interview-difficulty";
import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

import {
  chooseStrategy,
  getVaguenessWeight,
  usesTechnicalRubric,
} from "./base-strategy";
import { maybeCurveball } from "./curveballs";
import { chooseEvidenceProbe } from "./evidence-probes";
import { STRATEGY_REASONS } from "./strategy-reasons";

export interface DecisionContext {
  personaName: string;
  previousStrategy?: InterviewStrategy;
  /** Each persona dial is 1-10. */
  strictness?: number;
  warmth?: number;
  pushback?: number;
  unpredictability?: number;
  questioningStyle?: string;
  /** Makes curveballs reproducible; without it none are thrown. */
  seed?: { sessionId: string; turnIndex: number };
  /** A question about a competency the round has not covered yet. */
  uncoveredCompetency?: string | null;
  probingDepth?: number;
}

export interface DecisionOutcome {
  strategy: InterviewStrategy;
  reason: string;
  confidence: number;
  shouldEscalate: boolean;
  shouldSlowDown: boolean;
  nextFocus: string;
}

export function decideInterviewAction(
  analysis: AnalysisResult,
  context: DecisionContext,
): DecisionOutcome {
  const base = chooseStrategy(analysis);

  // An answer that misread the question is clarified before anything else.
  const probe =
    base === "CLARIFY_SITUATION"
      ? null
      : chooseEvidenceProbe(analysis, context.probingDepth ?? 5);
  const strategy = probe?.strategy ?? maybeCurveball(base, context);
  const vaguenessWeight = getVaguenessWeight(analysis);
  const repeatedStrategy = context.previousStrategy === strategy;
  const strictness = context.strictness ?? 5;
  const warmth = context.warmth ?? 5;

  const confidence = Math.max(
    20,
    Math.min(
      95,
      Math.round(
        analysis.overallScore * 0.55 +
          (10 - (analysis.specificityMetrics?.vaguenessScore ?? 5)) * 3 +
          (analysis.confidenceIndicators?.assertivenessScore ?? 5) * 2 +
          strictness * 1.5 +
          (10 - warmth) * 0.5,
      ),
    ),
  );

  const shouldEscalate =
    analysis.overallScore < 45 || vaguenessWeight > 12 || repeatedStrategy;
  const shouldSlowDown =
    analysis.overallScore > 78 && warmth >= 7 && !repeatedStrategy;

  let reason =
    probe?.reason ??
    STRATEGY_REASONS[
      usesTechnicalRubric(analysis) ? "technical" : "behavioral"
    ][strategy];

  if (strategy === "PIVOT_TOPIC" && context.uncoveredCompetency) {
    reason += ` A good target: ${context.uncoveredCompetency}`;
  }

  if (repeatedStrategy) {
    reason +=
      " The previous strategy was repeated, so the next question should escalate slightly.";
  }

  return {
    strategy,
    reason,
    confidence,
    shouldEscalate,
    shouldSlowDown,
    nextFocus: analysis.followupTopics?.[0] ?? defaultFocus(analysis, strategy),
  };
}

function defaultFocus(
  analysis: AnalysisResult,
  strategy: InterviewStrategy,
): string {
  if (strategy === "ACKNOWLEDGE_STRENGTH") return "deeper reasoning";
  return usesTechnicalRubric(analysis)
    ? "the concrete approach and its tradeoffs"
    : "specific examples";
}

export function estimateFollowupDifficulty(
  analysis: AnalysisResult,
  context: DecisionContext,
): number {
  const base = Math.max(
    1,
    Math.min(10, Math.round(analysis.overallScore / 10)),
  );
  const repetitionBoost =
    context.previousStrategy &&
    context.previousStrategy === chooseStrategy(analysis)
      ? 1
      : 0;

  return Math.max(
    1,
    Math.min(
      10,
      Math.round(
        base +
          repetitionBoost +
          difficultyBias(context.strictness, context.warmth),
      ),
    ),
  );
}
