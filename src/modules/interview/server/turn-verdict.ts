import { deriveTip } from "@/modules/assessment/domain/answer-tip";
import {
  COMPETENCIES,
  type CompetencyCoverage,
  uncoveredCompetencies,
} from "@/modules/assessment/domain/competencies";
import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import {
  decideNextMove,
  type MoveContext,
  type NextMove,
} from "@/modules/interview/domain/next-move";
import type { SessionRecord } from "@/modules/sessions/server/session-record";

/** What the client is told about the answer it just sent. */
export type TurnVerdict = Pick<
  ChatTurnResponse,
  "analysis" | "strategy" | "tip"
>;

export const UNSCORED: TurnVerdict = {
  analysis: null,
  strategy: null,
  tip: null,
};

/** Somewhere for a change of topic to land, rotated so sessions vary. */
function pickUncoveredProbe(coverage: CompetencyCoverage): string | null {
  const remaining = uncoveredCompetencies(coverage);
  if (remaining.length === 0 || remaining.length === COMPETENCIES.length) {
    return null;
  }
  const offset = Object.keys(coverage.covered).length % remaining.length;
  return remaining[offset]?.probe ?? null;
}

export function buildMoveContext(input: {
  session: SessionRecord;
  coverage: CompetencyCoverage;
  recentStrategies: readonly InterviewStrategy[];
}): MoveContext {
  const { session, coverage, recentStrategies } = input;
  return {
    dials: session.personaConfig,
    recentStrategies,
    seed: { sessionId: session.id, turnIndex: session.turnCount },
    uncoveredCompetency: pickUncoveredProbe(coverage),
  };
}

/** Turn a score into the interviewer's next move and the user's tip. */
export function judgeAnswer(
  analysis: AnalysisResult,
  context: MoveContext,
): { verdict: TurnVerdict; move: NextMove } {
  const move = decideNextMove(analysis, context);
  return {
    move,
    verdict: { analysis, strategy: move.strategy, tip: deriveTip(analysis) },
  };
}
