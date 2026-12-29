"use client";

import { useCallback, useMemo, useState } from "react";

import {
  type AnalysisResult,
  type InterviewStrategy,
  isInterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";
import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import {
  buildInterviewMetrics,
  type InterviewMetrics,
} from "@/modules/interview/domain/interview-metrics";
import { isInterviewComplete } from "@/modules/interview/domain/interview-progress";
import {
  createInterviewSessionState,
  type InterviewSessionState,
  type InterviewStage,
  interviewStage,
  recordInterviewTurn,
} from "@/modules/interview/domain/interview-session-state";
import type { LastTurnDecision } from "@/modules/interview/domain/session-bootstrap";
import {
  appendDimensionSnapshot,
  type DeliverySnapshot,
  deliverySnapshotFromMetrics,
  type DimensionSnapshot,
  dimensionSnapshotFromAnalysis,
  MAX_DELIVERY_SNAPSHOTS,
} from "@/modules/sessions/domain/session-launch-meta";
import type { DeliveryMetrics } from "@/modules/speech/domain/speech-metrics";

import { useActiveSessionTime } from "./use-active-session-time";

export interface InterviewTurnState {
  sessionState: InterviewSessionState;
  analyses: AnalysisResult[];
  metrics: InterviewMetrics | null;
  lastFollowupPrompt: string | null;
  lastDecisionReason: string | null;
  lastStrategy: InterviewStrategy | null;
  lastConfidence: number | null;
  /** One per scored spoken answer, including those restored on resume. */
  deliverySnapshots: DeliverySnapshot[];
  /** Includes turns restored on resume. */
  scoredTurns: number;
  targetTurns: number;
  stage: InterviewStage;
  /** Record and persist a turn. Null when the turn was not scored. */
  applyTurn: (
    turn: ChatTurnResponse,
    extras?: { delivery?: DeliveryMetrics | null },
  ) => { isComplete: boolean } | null;
  /** Mark the session complete and persist its final metrics. */
  endSession: () => Promise<void>;
}

/** Best-effort mirror of progress to the session row. */
async function persistTurn(
  sessionId: string,
  input: {
    metrics: InterviewMetrics;
    snapshots: DimensionSnapshot[];
    deliverySnapshots: DeliverySnapshot[];
    completed: boolean;
    flushActiveTime: () => Promise<void>;
  },
): Promise<void> {
  const body: Record<string, unknown> = {
    averageScore: Number.isFinite(input.metrics.averageOverallScore)
      ? Math.round(input.metrics.averageOverallScore)
      : null,
    metrics: {
      ...input.metrics,
      dimensionSnapshots: input.snapshots,
      ...(input.deliverySnapshots.length > 0
        ? { deliverySnapshots: input.deliverySnapshots }
        : {}),
    },
  };

  if (input.completed) {
    body.status = "completed";
    body.endedAt = new Date().toISOString();
    await input.flushActiveTime();
  }

  try {
    await fetch(`/api/sessions/${sessionId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
  } catch {
    // A failed mirror must not interrupt the interview.
  }
}

/** Scored-turn bookkeeping for an interview session. */
export function useInterviewTurnState({
  sessionId,
  personaName,
  targetTurns,
  initialAnalyses: restoredAnalyses,
  initialDeliverySnapshots: restoredDelivery,
  initialDecision,
}: {
  sessionId: string | null;
  personaName: string;
  /** How many scored turns this round runs for. */
  targetTurns: number;
  initialAnalyses?: AnalysisResult[];
  initialDeliverySnapshots?: DeliverySnapshot[];
  initialDecision?: LastTurnDecision | null;
}): InterviewTurnState {
  const [localState, setLocalState] = useState<InterviewSessionState>(() =>
    createInterviewSessionState(sessionId ?? "local", personaName),
  );
  // The real id and name are not known on the first render.
  const sessionState = useMemo(
    () => ({
      ...localState,
      sessionId: sessionId ?? localState.sessionId,
      personaName,
    }),
    [localState, sessionId, personaName],
  );

  const restoredTurns = restoredAnalyses?.length ?? 0;
  const scoredTurns = restoredTurns + localState.turnCount;
  const stage = interviewStage(
    { ...sessionState, turnCount: scoredTurns },
    targetTurns,
  );
  const flushActiveTime = useActiveSessionTime(sessionId, stage !== "report");

  const [analyses, setAnalyses] = useState<AnalysisResult[]>([]);
  const [metrics, setMetrics] = useState<InterviewMetrics | null>(null);
  const [snapshots, setSnapshots] = useState<DimensionSnapshot[]>([]);
  const [deliverySnapshots, setDeliverySnapshots] = useState<
    DeliverySnapshot[] | null
  >(null);
  const [lastFollowupPrompt, setLastFollowupPrompt] = useState<string | null>(
    null,
  );
  const [lastDecisionReason, setLastDecisionReason] = useState<string | null>(
    null,
  );
  const [lastStrategy, setLastStrategy] = useState<InterviewStrategy | null>(
    null,
  );
  const [lastConfidence, setLastConfidence] = useState<number | null>(null);

  // Restored history arrives after the first render, so it is merged here
  // rather than used as initial state.
  const effectiveAnalyses = useMemo(
    () => (analyses.length > 0 ? analyses : (restoredAnalyses ?? [])),
    [analyses, restoredAnalyses],
  );
  const effectiveSnapshots = useMemo(
    () =>
      snapshots.length > 0
        ? snapshots
        : effectiveAnalyses.map(dimensionSnapshotFromAnalysis),
    [snapshots, effectiveAnalyses],
  );
  const effectiveDelivery = useMemo(
    () => deliverySnapshots ?? restoredDelivery ?? [],
    [deliverySnapshots, restoredDelivery],
  );

  const restoredStrategy = isInterviewStrategy(initialDecision?.strategy)
    ? initialDecision.strategy
    : null;

  const applyTurn = useCallback<InterviewTurnState["applyTurn"]>(
    (turn, extras) => {
      if (!turn.analysis || !turn.strategy) return null;

      const { analysis, strategy } = turn;
      const confidence = turn.confidence ?? 50;

      const nextState = recordInterviewTurn(sessionState, {
        question: turn.aiMessage,
        analysis,
        decision: {
          strategy,
          reason: turn.decisionReason ?? "",
          confidence,
          shouldEscalate: turn.shouldEscalate ?? false,
          shouldSlowDown: turn.shouldSlowDown ?? false,
          nextFocus: analysis.followupTopics?.[0] ?? "specific examples",
        },
      });
      const nextAnalyses = [...effectiveAnalyses, analysis];
      const nextMetrics = buildInterviewMetrics({
        analyses: nextAnalyses,
        state: nextState,
        restoredTurns,
      });
      const nextSnapshots =
        appendDimensionSnapshot(
          { dimensionSnapshots: effectiveSnapshots },
          analysis,
        ).dimensionSnapshots ?? [];
      const nextDelivery = extras?.delivery
        ? [
            ...effectiveDelivery,
            deliverySnapshotFromMetrics(extras.delivery),
          ].slice(-MAX_DELIVERY_SNAPSHOTS)
        : effectiveDelivery;

      setLocalState(nextState);
      setAnalyses(nextAnalyses);
      setMetrics(nextMetrics);
      setSnapshots(nextSnapshots);
      if (extras?.delivery) setDeliverySnapshots(nextDelivery);
      setLastFollowupPrompt(turn.followupSummary);
      setLastDecisionReason(turn.decisionReason);
      setLastStrategy(strategy);
      setLastConfidence(confidence);

      const isComplete = isInterviewComplete(
        restoredTurns + nextState.turnCount,
        targetTurns,
      );
      if (sessionId) {
        void persistTurn(sessionId, {
          metrics: nextMetrics,
          snapshots: nextSnapshots,
          deliverySnapshots: nextDelivery,
          completed: isComplete,
          flushActiveTime,
        });
      }

      return { isComplete };
    },
    [
      effectiveAnalyses,
      effectiveSnapshots,
      effectiveDelivery,
      restoredTurns,
      sessionId,
      sessionState,
      targetTurns,
      flushActiveTime,
    ],
  );

  const endSession = useCallback(async () => {
    if (!sessionId) return;
    await persistTurn(sessionId, {
      metrics: buildInterviewMetrics({
        analyses: effectiveAnalyses,
        state: sessionState,
        restoredTurns,
      }),
      snapshots: effectiveSnapshots,
      deliverySnapshots: effectiveDelivery,
      completed: true,
      flushActiveTime,
    });
  }, [
    effectiveAnalyses,
    effectiveSnapshots,
    effectiveDelivery,
    sessionId,
    sessionState,
    restoredTurns,
    flushActiveTime,
  ]);

  return {
    sessionState,
    targetTurns,
    scoredTurns,
    stage,
    analyses: effectiveAnalyses,
    metrics,
    lastFollowupPrompt,
    lastDecisionReason,
    lastStrategy: lastStrategy ?? restoredStrategy,
    lastConfidence: lastConfidence ?? initialDecision?.confidence ?? null,
    deliverySnapshots: effectiveDelivery,
    applyTurn,
    endSession,
  };
}
