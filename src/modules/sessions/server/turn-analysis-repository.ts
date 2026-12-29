import type { SupabaseClient } from "@supabase/supabase-js";

import type { AnswerScoreRow } from "@/modules/sessions/domain/answer-score";

/** Far past the longest configured round. */
const MAX_TURN_ANALYSES = 200;

export interface TurnAnalysisRecord {
  id: string;
  turnIndex: number;
  roundType: string | null;
  overallScore: number | null;
  strategy: string | null;
  confidence: number | null;
  analysis: Record<string, unknown>;
  createdAt: string;
}

const TURN_ANALYSIS_COLUMNS =
  "id, turn_index, round_type, overall_score, strategy, confidence, analysis, created_at";

interface TurnAnalysisRow {
  id: string;
  turn_index: number;
  round_type: string | null;
  overall_score: number | null;
  strategy: string | null;
  confidence: number | null;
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
    confidence: row.confidence,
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

/**
 * Rubric scores and the analyzer's judgements for the user's most recent
 * answers, newest first, across every session. Reads named paths out of the
 * stored analysis, which is mostly raw text this does not need.
 */
export async function listRecentAnswerScores(
  supabase: SupabaseClient,
): Promise<AnswerScoreRow[]> {
  const { data, error } = await supabase
    .from("interview_turn_analyses")
    .select(
      "round_type, star:analysis->starAnalysis, technical:analysis->technicalScores, specificity:analysis->specificityMetrics, quality:analysis->responseQuality, omitted:analysis->omittedFields, notes:analysis->gaps",
    )
    .order("created_at", { ascending: false })
    .limit(MAX_ANSWER_SCORES);

  if (error) throw error;
  return (
    (data ?? []) as Array<{
      round_type: string | null;
      star: unknown;
      technical: unknown;
      specificity: unknown;
      quality: unknown;
      omitted: unknown;
      notes: unknown;
    }>
  ).map((row) => ({
    roundType: row.round_type,
    star: row.star,
    technical: row.technical,
    specificity: row.specificity,
    quality: row.quality,
    omitted: row.omitted,
    notes: row.notes,
  }));
}

interface PreviousTurnSignal {
  strategy: string | null;
  /** What the previous turn decided to probe next. */
  nextFocus: string | null;
}

/** The decision signal carried over from the previous scored turn. */
export async function getPreviousTurnSignal(
  supabase: SupabaseClient,
  sessionId: string,
): Promise<PreviousTurnSignal> {
  const { data, error } = await supabase
    .from("interview_turn_analyses")
    .select("strategy, analysis")
    .eq("session_id", sessionId)
    .order("turn_index", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return { strategy: null, nextFocus: null };

  const topics = (data.analysis as { followupTopics?: unknown } | null)
    ?.followupTopics;
  const nextFocus =
    Array.isArray(topics) && typeof topics[0] === "string" && topics[0].trim()
      ? topics[0].trim()
      : null;

  return { strategy: data.strategy ?? null, nextFocus };
}
