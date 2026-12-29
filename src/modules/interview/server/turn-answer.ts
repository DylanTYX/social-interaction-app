import { NO_RESPONSE_MESSAGE } from "@/modules/interview/domain/chat-contract";

import type { ConversationMessage } from "./rolling-summary";

/** Shorter answers than this are not worth a scoring call. */
const MIN_ANALYZABLE_CHARS = 10;
const TRIVIAL_ANSWER =
  /^(yes|no|ok|okay|sure|ready|i'?m ready|yep|yeah|nope)\.?$/i;

/** The placeholder the client sends when the response timer runs out. */
export function isSilentAnswer(message: string): boolean {
  return message.trim() === NO_RESPONSE_MESSAGE;
}

export function isTrivialAnswer(message: string): boolean {
  const trimmed = message.trim();
  return (
    trimmed.length < MIN_ANALYZABLE_CHARS ||
    TRIVIAL_ANSWER.test(trimmed) ||
    isSilentAnswer(message)
  );
}

/** The last thing the interviewer said, which the answer responds to. */
export function findPriorQuestion(
  messages: ConversationMessage[],
): string | null {
  return messages.findLast((m) => m.role === "assistant")?.content ?? null;
}
