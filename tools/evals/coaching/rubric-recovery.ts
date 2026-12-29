/**
 * The `--recovery` check: one answer coached under every rubric, and a blind
 * judge guessing the round type from the coaching alone.
 */

import { requestCoaching } from "@/modules/coaching/domain/coach-prompt";
import { ROUND_TYPES } from "@/modules/rounds/domain/interview-rounds";

import { bulletList } from "./evaluate-fixture";
import { HELD_CONSTANT_ANSWER, HELD_CONSTANT_QUESTION } from "./fixtures";
import { askJudge, type OpenAIAccess } from "../lib/openai";

const RECOVERY_JUDGE = [
  "You are given coaching feedback on an interview answer.",
  "Decide which ONE kind of interview round the coaching was written for.",
  "Options: screening, behavioral, hr, technical_swe, system_design, cs_fundamentals.",
  'Reply with JSON only: {"roundType": string, "confidence": number}.',
].join("\n");

export async function measureRubricRecovery(access: OpenAIAccess) {
  const outcomes: { intended: string; recovered: string }[] = [];

  for (const roundType of ROUND_TYPES) {
    const { result } = await requestCoaching({
      question: HELD_CONSTANT_QUESTION,
      answer: HELD_CONSTANT_ANSWER,
      roundType,
      ...access,
    });
    const verdict = await askJudge<{ roundType: string }>(
      access,
      RECOVERY_JUDGE,
      `TIPS:\n${bulletList(result.tips)}\n\nREWRITE:\n${result.rewrite}`,
      100,
    );
    outcomes.push({ intended: roundType, recovered: verdict.roundType ?? "?" });
  }

  return {
    outcomes,
    correct: outcomes.filter((o) => o.intended === o.recovered).length,
    total: outcomes.length,
  };
}

export function printRubricRecovery({
  outcomes,
  correct,
  total,
}: Awaited<ReturnType<typeof measureRubricRecovery>>): void {
  console.log(
    "\n--- round-type differentiation (one answer, six rubrics, blind judge) ---",
  );
  console.log(
    `  rubric recovered from coaching    ${correct} of ${total}      (chance 1 of ${ROUND_TYPES.length})`,
  );
  for (const { intended, recovered } of outcomes) {
    if (intended !== recovered) console.log(`    ${intended} -> ${recovered}`);
  }
}
