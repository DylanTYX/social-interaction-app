import type { SupabaseClient } from "@supabase/supabase-js";

type MessageRole = "user" | "assistant";

export interface MessageRecord {
  id: string;
  role: MessageRole;
  content: string;
  turnIndex: number;
  createdAt: string;
}

interface MessageRow {
  id: string;
  role: MessageRole;
  content: string;
  turn_index: number;
  created_at: string;
}

const MESSAGE_COLUMNS = "id, role, content, turn_index, created_at";

function rowToMessage(row: MessageRow): MessageRecord {
  return {
    id: row.id,
    role: row.role,
    content: row.content,
    turnIndex: row.turn_index,
    createdAt: row.created_at,
  };
}

/** A limit means "the most recent N", never "the first N". */
export async function listMessages(
  supabase: SupabaseClient,
  sessionId: string,
  options: { limit?: number; ascending?: boolean } = {},
): Promise<MessageRecord[]> {
  const { limit, ascending = true } = options;

  const request = supabase
    .from("interview_messages")
    .select(MESSAGE_COLUMNS)
    .eq("session_id", sessionId)
    // The tail can only be taken from a descending read.
    .order("turn_index", { ascending: limit ? false : ascending });

  const { data, error } = await (limit ? request.limit(limit) : request);
  if (error) throw error;

  const messages = (data ?? []).map((row) => rowToMessage(row as MessageRow));
  return limit && ascending ? messages.reverse() : messages;
}

export interface TurnAnalysisInput {
  /** The full AnalysisResult, stored verbatim. */
  analysis: Record<string, unknown>;
  roundType?: string | null;
  overallScore?: number | null;
  strategy?: string | null;
  confidence?: number | null;
}

/**
 * Append one turn and bump `turn_count`, returning the new count. The RPC locks
 * the session row, so overlapping turns cannot share an index. `userMessage` is
 * null for the opening, where the interviewer speaks first.
 */
export async function appendTurn(
  supabase: SupabaseClient,
  sessionId: string,
  userMessage: string | null,
  assistantMessage: string,
  turnAnalysis?: TurnAnalysisInput | null,
): Promise<{ turnCount: number }> {
  const { data, error } = await supabase.rpc("append_interview_turn", {
    p_session_id: sessionId,
    p_user_content: userMessage,
    p_assistant_content: assistantMessage,
    // With no analysis the messages are still stored, without a scored row.
    p_analysis: turnAnalysis?.analysis ?? null,
    p_round_type: turnAnalysis?.roundType ?? null,
    p_overall_score: roundedOrNull(turnAnalysis?.overallScore),
    p_strategy: turnAnalysis?.strategy ?? null,
    p_confidence: roundedOrNull(turnAnalysis?.confidence),
  });

  if (error) throw error;

  const turnCount = typeof data === "number" ? data : Number(data);
  if (!Number.isFinite(turnCount)) {
    throw new Error("append_interview_turn returned an unexpected value.");
  }

  return { turnCount };
}

function roundedOrNull(value: number | null | undefined): number | null {
  return typeof value === "number" ? Math.round(value) : null;
}
