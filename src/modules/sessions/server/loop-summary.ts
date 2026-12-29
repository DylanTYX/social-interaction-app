import type { SupabaseClient } from "@supabase/supabase-js";

import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import {
  readLaunchMeta,
  readLoopProgress,
} from "@/modules/sessions/domain/session-launch-meta";

import type { SessionRecord, SessionStatus } from "./session-record";
import { listSessionsInLoop } from "./session-repository";
import {
  listTurnAnalyses,
  type TurnAnalysisRecord,
} from "./turn-analysis-repository";

/** Strengths and gaps listed per round. */
const MAX_POINTS = 3;

interface LoopRoundSummary {
  sessionId: string;
  roundIndex: number;
  title: string | null;
  roundType: InterviewRoundType | null;
  practiceMode: PracticeMode;
  status: SessionStatus;
  averageScore: number | null;
  turnCount: number;
  durationMinutes: number | null;
  createdAt: string;
  turnScores: number[];
  strengths: string[];
  gaps: string[];
}

/** Every round of an interview loop with its totals, or null when none exist. */
export async function summariseLoop(supabase: SupabaseClient, loopId: string) {
  const sessions = await listSessionsInLoop(supabase, loopId);
  if (sessions.length === 0) return null;

  const rounds = await Promise.all(
    sessions.map(async (session, position) =>
      summariseRound(
        session,
        position,
        await listTurnAnalyses(supabase, session.id),
      ),
    ),
  );
  return { loopId, rounds, totals: totalRounds(rounds) };
}

function summariseRound(
  session: SessionRecord,
  position: number,
  analyses: TurnAnalysisRecord[],
): LoopRoundSummary {
  const loop =
    readLoopProgress(session)?.loop ?? readLaunchMeta(session)?.interviewLoop;
  // A retried round shifts later positions, so the stored index wins.
  const roundIndex = loop?.currentRoundIndex ?? position;
  const round = loop?.rounds?.[roundIndex];

  return {
    sessionId: session.id,
    roundIndex,
    title: round?.title ?? session.scenarioTitle,
    roundType: round?.type ?? null,
    practiceMode: session.practiceMode,
    status: session.status,
    averageScore: session.averageScore,
    turnCount: session.turnCount,
    durationMinutes: session.durationMinutes,
    createdAt: session.createdAt,
    turnScores: analyses.map((a) => a.overallScore).filter(isNumber),
    strengths: mostRepeated(analyses, "strengths"),
    gaps: mostRepeated(analyses, "gaps"),
  };
}

function totalRounds(rounds: LoopRoundSummary[]) {
  const scores = rounds.map((round) => round.averageScore).filter(isNumber);

  return {
    roundsCompleted: rounds.filter((r) => r.status === "completed").length,
    roundsTotal: rounds.length,
    averageScore: scores.length
      ? Math.round(sum(scores) / scores.length)
      : null,
    /** Change from the first scored round to the last. */
    delta:
      scores.length >= 2
        ? Math.round(scores[scores.length - 1] - scores[0])
        : null,
    totalTurns: sum(rounds.map((r) => r.turnCount)),
    totalMinutes: sum(rounds.map((r) => r.durationMinutes ?? 0)),
  };
}

function mostRepeated(
  analyses: TurnAnalysisRecord[],
  key: "strengths" | "gaps",
): string[] {
  const counts = new Map<string, number>();

  for (const { analysis } of analyses) {
    const items = analysis?.[key];
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (typeof item !== "string" || !item.trim()) continue;
      const text = item.trim();
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_POINTS)
    .map(([text]) => text);
}

function isNumber(value: number | null): value is number {
  return typeof value === "number";
}

function sum(values: number[]): number {
  return values.reduce((total, value) => total + value, 0);
}
