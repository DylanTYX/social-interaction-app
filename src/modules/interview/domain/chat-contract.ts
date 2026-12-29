import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";
import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";

import type { InterviewProgress } from "./interview-progress";

/** Sent as the answer when the timer runs out with nothing said or written. */
export const NO_RESPONSE_MESSAGE =
  "[No response submitted before time expired.]";

/** Appended to a code answer sent because its time ran out. */
export const CODE_TIME_UP_NOTE = "[Time ran out — this is the code so far.]";

export function isTimedOutCodeAnswer(message: string): boolean {
  return message.trimEnd().endsWith(CODE_TIME_UP_NOTE);
}

export interface ChatTurnResponse {
  /** After the last answer, a closing line rather than a question. */
  aiMessage: string;
  turnCount: number;
  summary: string | null;
  progress: InterviewProgress;

  /** These are null when the answer could not be scored. */
  analysis: AnalysisResult | null;
  strategy: InterviewStrategy | null;
  tip: AnswerTip | null;
}
