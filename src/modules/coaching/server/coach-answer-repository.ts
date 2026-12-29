import type { SupabaseClient } from "@supabase/supabase-js";

import type { SuggestedAnswerResult } from "@/modules/coaching/domain/coach-contract";

interface CoachAnswerRow {
  /** Older rows hold the suggested answer under `modelAnswer`. */
  answer: SuggestedAnswerResult & { modelAnswer?: string };
}

function decodePayload(row: CoachAnswerRow): SuggestedAnswerResult {
  const { modelAnswer, ...payload } = row.answer;
  return payload.suggestedAnswer || !modelAnswer
    ? payload
    : { ...payload, suggestedAnswer: modelAnswer };
}

export async function getCoachAnswer(
  supabase: SupabaseClient,
  sessionId: string,
  turnIndex: number,
): Promise<SuggestedAnswerResult | null> {
  const { data, error } = await supabase
    .from("coach_answers")
    .select("answer")
    .eq("session_id", sessionId)
    .eq("turn_index", turnIndex)
    .maybeSingle();

  if (error) throw error;
  return data ? decodePayload(data as CoachAnswerRow) : null;
}

/** Best-effort: an answer that cannot be stored is only generated again. */
export async function saveCoachAnswer(
  supabase: SupabaseClient,
  input: {
    sessionId: string;
    turnIndex: number;
    roundType: string | null;
    answer: SuggestedAnswerResult;
  },
): Promise<void> {
  try {
    const { error } = await supabase.from("coach_answers").upsert(
      {
        session_id: input.sessionId,
        turn_index: input.turnIndex,
        round_type: input.roundType,
        answer: input.answer,
      },
      { onConflict: "session_id,turn_index", ignoreDuplicates: true },
    );
    if (error) {
      console.warn("[coach-answers] cache write failed:", error.message);
    }
  } catch (error) {
    console.warn("[coach-answers] cache write threw:", error);
  }
}
