import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

import type { DecisionOutcome } from "./decision-engine";

export type InterviewStage = "intro" | "questioning" | "wrap_up" | "report";

export interface InterviewSessionState {
  sessionId: string;
  personaName: string;
  /** Scored exchanges only. */
  turnCount: number;
  followupCount: number;
  lastStrategy?: InterviewStrategy;
  lastQuestion?: string;
  lastAnalysis?: AnalysisResult;
  lastDecision?: DecisionOutcome;
  createdAt: string;
  updatedAt: string;
}

interface RecordTurnInput {
  question?: string;
  analysis?: AnalysisResult;
  decision?: DecisionOutcome;
}

function now(): string {
  return new Date().toISOString();
}

export function createInterviewSessionState(
  sessionId: string,
  personaName: string,
): InterviewSessionState {
  const timestamp = now();
  return {
    sessionId,
    personaName,
    turnCount: 0,
    followupCount: 0,
    createdAt: timestamp,
    updatedAt: timestamp,
  };
}

export function recordInterviewTurn(
  state: InterviewSessionState,
  input: RecordTurnInput,
): InterviewSessionState {
  // A follow-up digs into the previous answer rather than opening a new topic.
  const isFollowup =
    input.decision !== undefined &&
    input.decision.strategy !== "ACKNOWLEDGE_STRENGTH";

  return {
    ...state,
    turnCount: state.turnCount + 1,
    followupCount: state.followupCount + (isFollowup ? 1 : 0),
    lastStrategy: input.decision?.strategy ?? state.lastStrategy,
    lastQuestion: input.question ?? state.lastQuestion,
    lastAnalysis: input.analysis ?? state.lastAnalysis,
    lastDecision: input.decision ?? state.lastDecision,
    updatedAt: now(),
  };
}

export function interviewStage(
  state: InterviewSessionState,
  targetTurns: number,
): InterviewStage {
  if (state.turnCount === 0) return "intro";
  if (state.turnCount >= targetTurns) return "report";
  if (state.turnCount >= targetTurns - 2) return "wrap_up";
  return "questioning";
}
