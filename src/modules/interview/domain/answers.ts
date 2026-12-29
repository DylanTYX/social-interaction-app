import { NO_RESPONSE_MESSAGE } from "./chat-contract";

interface Message {
  role: "user" | "assistant";
  content: string;
}

/** Shorter answers than this are not worth a scoring call. */
const MIN_ANSWER_CHARS = 10;
const TRIVIAL_ANSWER =
  /^(yes|no|ok|okay|sure|ready|i'?m ready|yep|yeah|nope)\.?$/i;

/** The placeholder the client sends when the response timer runs out. */
export function isSilentAnswer(message: string): boolean {
  return message.trim() === NO_RESPONSE_MESSAGE;
}

/** Nothing worth marking: silence, or a word or two. */
export function isNonAnswer(message: string): boolean {
  const trimmed = message.trim();
  return (
    trimmed.length < MIN_ANSWER_CHARS ||
    TRIVIAL_ANSWER.test(trimmed) ||
    isSilentAnswer(message)
  );
}

/** The last thing the interviewer said, which the answer responds to. */
export function findPriorQuestion(messages: readonly Message[]): string | null {
  return messages.findLast((m) => m.role === "assistant")?.content ?? null;
}

export interface AnswerCount {
  /** Questions dealt with so far. */
  answered: number;
  /** Whether the latest message leaves its question open to be asked again. */
  reAsk: boolean;
}

/**
 * Counts the questions that have been dealt with. The first non-answer to a
 * question gets it asked again; a second one in a row uses the question up, so
 * that an interview always reaches its end.
 */
export function countAnswers(messages: readonly Message[]): AnswerCount {
  let answered = 0;
  let reAsk = false;
  for (const { role, content } of messages) {
    if (role !== "user") continue;
    reAsk = !reAsk && isNonAnswer(content);
    if (!reAsk) answered += 1;
  }
  return { answered, reAsk };
}
