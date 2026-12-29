import type { SupabaseClient } from "@supabase/supabase-js";

import type { Criterion } from "@/modules/assessment/domain/rubrics";
import type {
  AnswerMode,
  SuggestedAnswerResult,
} from "@/modules/coaching/domain/coach-contract";
import {
  COACH_MAX_TOKENS,
  CoachRequestError,
  requestCoaching,
} from "@/modules/coaching/domain/coach-prompt";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { COACH_MODEL } from "@/shared/llm/models";
import { requireOpenAIKey } from "@/shared/llm/openai-client";
import { UsageCollector } from "@/shared/llm/token-usage";
import { ClientVisibleError } from "@/shared/server/errors";

import { getCoachAnswer, saveCoachAnswer } from "./coach-answer-repository";

const LOG_SCOPE = "[POST /api/coach/suggested-answer]";
const COACHING_FAILED = "Couldn't write coaching for that answer. Try again.";

/** Coach one answer. Given a turn, the result is stored and reused. */
export async function coachAnswer(
  supabase: SupabaseClient,
  input: {
    question: string;
    answer: string;
    roundType: InterviewRoundType | undefined;
    answerMode: AnswerMode;
    /** The part being practised, when a drill was opened for one. */
    focus: Criterion | null;
    /** Absent for a drill, which belongs to no session. */
    turn: { sessionId: string; turnIndex: number } | null;
  },
): Promise<SuggestedAnswerResult> {
  const { turn, roundType } = input;

  if (turn) {
    const cached = await getCoachAnswer(
      supabase,
      turn.sessionId,
      turn.turnIndex,
    );
    if (cached) return cached;
  }

  const answer = await generateCoaching(supabase, input);

  if (turn) {
    await saveCoachAnswer(supabase, {
      ...turn,
      roundType: roundType ?? null,
      answer,
    });
  }
  return answer;
}

async function generateCoaching(
  supabase: SupabaseClient,
  input: {
    question: string;
    answer: string;
    roundType: InterviewRoundType | undefined;
    answerMode: AnswerMode;
    focus: Criterion | null;
  },
): Promise<SuggestedAnswerResult> {
  const usage = new UsageCollector();
  const coached = await requestCoaching({
    question: input.question,
    answer: input.answer,
    roundType: input.roundType,
    answerMode: input.answerMode,
    focus: input.focus,
    apiKey: requireOpenAIKey(),
    usage,
  }).catch((error: unknown) => {
    if (!(error instanceof CoachRequestError)) throw error;
    console.error(
      `${LOG_SCOPE} OpenAI rejected the request:`,
      error.status,
      error.detail,
    );
    throw new ClientVisibleError(COACHING_FAILED, 502);
  });

  // Before the checks below: an unusable reply was still billed.
  await usage.flush(supabase);

  if (coached.finishReason === "length") {
    console.error(`${LOG_SCOPE} truncated at ${COACH_MAX_TOKENS} tokens.`);
    throw new ClientVisibleError(
      "That answer was too long to coach. Try a shorter one.",
      502,
    );
  }

  if (coached.omittedFields.length > 0 || coached.repaired) {
    console.warn(
      `${LOG_SCOPE} ${COACH_MODEL} omitted [${coached.omittedFields.join(", ")}]` +
        `${coached.repaired ? " (JSON repaired)" : ""}` +
        `${coached.contractWarnings.length ? ` warnings: ${coached.contractWarnings.join("; ")}` : ""}`,
    );
  }

  if (!coached.result.suggestedAnswer && !coached.result.rewrite) {
    console.error(`${LOG_SCOPE} model returned no usable coaching.`);
    throw new ClientVisibleError(COACHING_FAILED, 502);
  }

  return coached.result;
}
