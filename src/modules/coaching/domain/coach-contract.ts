/** The response of `/api/coach/suggested-answer`. */
export interface SuggestedAnswerResult {
  suggestedAnswer: string;
  /** The candidate's own answer, improved. */
  rewrite: string;
  tips: string[];
}

const ANSWER_MODES = ["text", "speech", "code"] as const;
export type AnswerMode = (typeof ANSWER_MODES)[number];

export function isAnswerMode(value: unknown): value is AnswerMode {
  return (
    typeof value === "string" &&
    (ANSWER_MODES as readonly string[]).includes(value)
  );
}
