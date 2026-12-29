import { parseModelJson } from "@/shared/lib/model-json";

import type { SuggestedAnswerResult } from "./coach-contract";

export const MIN_TIPS = 2;
/** Any further tips are dropped. */
export const MAX_TIPS = 4;
/** The prompt asks for about 12. */
const MAX_TIP_WORDS = 14;

export interface CoachParseResult {
  result: SuggestedAnswerResult;
  /** Fields the model left out, which `result` holds as empty. */
  omittedFields: string[];
  /** Whether the JSON was malformed and had to be repaired. */
  repaired: boolean;
  /** Tips that break the count or length the prompt asked for. */
  contractWarnings: string[];
}

export function parseCoachResult(content: string): CoachParseResult {
  const { value, repaired } = parseModelJson(content);
  const parsed = value as {
    suggestedAnswer?: unknown;
    rewrite?: unknown;
    tips?: unknown;
  };

  const omittedFields: string[] = [];
  const contractWarnings: string[] = [];

  const readText = (field: "suggestedAnswer" | "rewrite"): string => {
    const text = parsed[field];
    if (typeof text === "string" && text.trim()) return text;
    omittedFields.push(field);
    return "";
  };
  const suggestedAnswer = readText("suggestedAnswer");
  const rewrite = readText("rewrite");

  const tips = Array.isArray(parsed.tips)
    ? parsed.tips.filter((tip): tip is string => typeof tip === "string")
    : [];

  if (tips.length === 0) {
    omittedFields.push("tips");
  } else if (tips.length < MIN_TIPS || tips.length > MAX_TIPS) {
    contractWarnings.push(
      `tips count ${tips.length}, expected ${MIN_TIPS}-${MAX_TIPS}`,
    );
  }

  const overlong = tips.filter(
    (tip) => tip.trim().split(/\s+/).length > MAX_TIP_WORDS,
  ).length;
  if (overlong > 0) {
    contractWarnings.push(`${overlong} tip(s) over ${MAX_TIP_WORDS} words`);
  }

  return {
    result: { suggestedAnswer, rewrite, tips: tips.slice(0, MAX_TIPS) },
    omittedFields,
    repaired,
    contractWarnings,
  };
}
