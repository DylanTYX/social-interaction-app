import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type InterviewStrategy,
  isInterviewStrategy,
} from "@/modules/assessment/domain/interview-strategy";
import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";

/** Far past the longest configured round. */
const MAX_TURN_ANALYSES = 200;

export interface TurnAnalysisRecord {
  id: string;
  turnIndex: number;
  roundType: string | null;
  overallScore: number | null;
  strategy: string | null;
  analysis: Record<string, unknown>;
  createdAt: string;
}

const TURN_ANALYSIS_COLUMNS =
  "id, turn_index, round_type, overall_score, strategy, analysis, created_at";

interface TurnAnalysisRow {
  id: string;
  turn_index: number;
  round_type: string | null;
  overall_score: number | null;
  strategy: string | null;
  analysis: Record<string, unknown>;
  created_at: string;
}

function rowToTurnAnalysis(row: TurnAnalysisRow): TurnAnalysisRecord {
  return {
    id: row.id,
    turnIndex: row.turn_index,
    roundType: row.round_type,
    overallScore: row.overall_score,
    strategy: row.strategy,
    analysis: row.analysis,
    createdAt: row.created_at,
  };
}

/** Scored turns for one session, oldest first. */
export async function listTurnAnalyses(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<TurnAnalysisRecord[]> {
  const { data, error } = await supabase
    .from("interview_turn_analyses")
    .select(TURN_ANALYSIS_COLUMNS)
    .eq("session_id", sessionId)
    .order("turn_index", { ascending: true })
    .limit(MAX_TURN_ANALYSES);

  if (error) throw error;
  return (data ?? []).map((row) => rowToTurnAnalysis(row as TurnAnalysisRow));
}

const MAX_ANSWER_SCORES = 500;

/** The stored marks of the user's most recent answers, newest first. */
export async function listRecentAnswerScores(
  supabase: SupabaseClient,
): Promise<AnswerScoreRow[]> {
  // Named paths, because the stored analysis is mostly text this does not need.
  const { data, error } = await supabase
    .from("interview_turn_analyses")
    .select(
      "round_type, criteria:analysis->criteria, starAnalysis:analysis->starAnalysis, technicalScores:analysis->technicalScores, notes:analysis->gaps",
    )
    .order("created_at", { ascending: false })
    .limit(MAX_ANSWER_SCORES);

  if (error) throw error;
  return (
    (data ?? []) as Array<{
      round_type: string | null;
      criteria: unknown;
      starAnalysis: unknown;
      technicalScores: unknown;
      notes: unknown;
    }>
  ).map(({ round_type, notes, criteria, starAnalysis, technicalScores }) => ({
    roundType: round_type,
    notes,
    // Without `criteria`, the row predates the current rubrics.
    analysis: criteria ? { criteria } : { starAnalysis, technicalScores },
  }));
}

export interface PreviousMoves {
  /** What the interviewer did after each scored answer, newest first. */
  strategies: InterviewStrategy[];
  /** What the previous turn found worth asking about next. */
  nextFocus: string | null;
}

/** How the interviewer has responded so far in this session. */
export async function getPreviousMoves(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<PreviousMoves> {
  const { data, error } = await supabase
    .from("interview_turn_analyses")
    .select("strategy, topics:analysis->followupTopics")
    .eq("session_id", sessionId)
    .order("turn_index", { ascending: false })
    .limit(MAX_TURN_ANALYSES);

  if (error) throw error;
  const rows = (data ?? []) as Array<{ strategy: unknown; topics: unknown }>;
  const topics = rows[0]?.topics;
  const topic: unknown = Array.isArray(topics) ? topics[0] : null;

  return {
    strategies: rows.map((row) => row.strategy).filter(isInterviewStrategy),
    nextFocus: typeof topic === "string" ? topic.trim() || null : null,
  };
}
