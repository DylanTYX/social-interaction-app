import type {
  InterviewRoundConfig,
  InterviewRoundType,
} from "./interview-rounds";
import { supportsCodeEditor } from "./round-types";

const MINUTES_PER_QUESTION = 2;
const CODING_MINUTES_PER_QUESTION = 5;

export function minutesPerQuestion(type?: InterviewRoundType): number {
  return supportsCodeEditor(type)
    ? CODING_MINUTES_PER_QUESTION
    : MINUTES_PER_QUESTION;
}

const MIN_QUESTIONS = 4;
const MAX_QUESTIONS = 20;

/** The lengths offered at setup, in questions. */
export const QUESTION_COUNTS = [4, 6, 8, 10, 12] as const;

/** For older sessions with no round configured. */
export const DEFAULT_QUESTIONS = 8;

/** How many questions a round runs for, follow-ups included. */
export function questionsForRound(
  round:
    | (Pick<InterviewRoundConfig, "durationMinutes"> &
        Partial<Pick<InterviewRoundConfig, "type">>)
    | undefined,
): number {
  if (!round || !(round.durationMinutes > 0)) return DEFAULT_QUESTIONS;
  const raw = Math.round(
    round.durationMinutes / minutesPerQuestion(round.type),
  );
  return Math.min(MAX_QUESTIONS, Math.max(MIN_QUESTIONS, raw));
}

/** The same round, running for this many questions. */
export function withQuestions<T extends InterviewRoundConfig>(
  round: T,
  questions: number,
): T {
  return {
    ...round,
    durationMinutes: questions * minutesPerQuestion(round.type),
  };
}
