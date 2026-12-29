import {
  COMPETENCIES,
  type CompetencyCoverage,
  uncoveredCompetencies,
} from "@/modules/assessment/domain/competencies";
import { deriveMicroFeedback } from "@/modules/assessment/domain/micro-feedback";
import {
  type AnalysisResult,
  isInterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";
import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import {
  decideInterviewAction,
  type DecisionContext,
  estimateFollowupDifficulty,
} from "@/modules/interview/domain/decision-engine";
import { summarizeFollowup } from "@/modules/interview/domain/followup-summary";
import { buildSteeringBlock } from "@/modules/interview/domain/steering-block";
import type { SessionRecord } from "@/modules/sessions/server/session-record";

/** What the client is told about the answer it just sent. */
export type TurnVerdict = Omit<
  ChatTurnResponse,
  "aiMessage" | "turnCount" | "summary"
>;

export const UNSCORED: TurnVerdict = {
  analysis: null,
  strategy: null,
  decisionReason: null,
  confidence: null,
  shouldEscalate: null,
  shouldSlowDown: null,
  followupSummary: null,
  microFeedback: null,
};

/** Somewhere for a topic pivot to land, rotated so sessions vary. */
function pickUncoveredProbe(coverage: CompetencyCoverage): string | null {
  const remaining = uncoveredCompetencies(coverage);
  if (remaining.length === 0 || remaining.length === COMPETENCIES.length) {
    return null;
  }
  const offset = Object.keys(coverage.covered).length % remaining.length;
  return remaining[offset]?.probe ?? null;
}

export function buildDecisionContext(input: {
  session: SessionRecord;
  coverage: CompetencyCoverage;
  previousStrategy: string | null | undefined;
}): DecisionContext {
  const { session, coverage, previousStrategy } = input;
  const persona = session.personaConfig;

  return {
    personaName: session.personaName,
    strictness: persona.strictness,
    warmth: persona.warmth,
    probingDepth: persona.probingDepth,
    pushback: persona.pushback,
    unpredictability: persona.unpredictability,
    questioningStyle: persona.questioningStyle,
    seed: { sessionId: session.id, turnIndex: session.turnCount },
    uncoveredCompetency: pickUncoveredProbe(coverage),
    previousStrategy: isInterviewStrategy(previousStrategy)
      ? previousStrategy
      : undefined,
  };
}

/** Turn a score into the next move, and the private note that asks for it. */
export function judgeAnswer(
  analysis: AnalysisResult,
  session: SessionRecord,
  context: DecisionContext,
): { verdict: TurnVerdict; steeringNote: string } {
  const decision = decideInterviewAction(analysis, context);
  const persona = session.personaConfig;

  return {
    verdict: {
      analysis,
      strategy: decision.strategy,
      decisionReason: decision.reason,
      confidence: decision.confidence,
      shouldEscalate: decision.shouldEscalate,
      shouldSlowDown: decision.shouldSlowDown,
      followupSummary: summarizeFollowup(decision.strategy, analysis),
      microFeedback: deriveMicroFeedback(analysis),
    },
    steeringNote: buildSteeringBlock(
      analysis,
      decision.strategy,
      decision.reason,
      decision.nextFocus,
      estimateFollowupDifficulty(analysis, context),
      decision.shouldEscalate,
      decision.shouldSlowDown,
      {
        warmth: persona.warmth,
        pushback: persona.pushback ?? 5,
        strictness: persona.strictness,
        pace: persona.pace,
        probingDepth: persona.probingDepth,
        unpredictability: persona.unpredictability,
        seed: context.seed,
      },
    ),
  };
}
