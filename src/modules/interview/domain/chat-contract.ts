import type { MicroFeedbackResult } from "@/modules/assessment/domain/micro-feedback";
import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";

/** Sent as the answer when the timer runs out with nothing said or written. */
export const NO_RESPONSE_MESSAGE =
  "[No response submitted before time expired.]";

/** Appended to a code answer sent because its time ran out. */
export const CODE_TIME_UP_NOTE = "[Time ran out — this is the code so far.]";

export function isTimedOutCodeAnswer(message: string): boolean {
  return message.trimEnd().endsWith(CODE_TIME_UP_NOTE);
}

export interface ChatTurnResponse {
  aiMessage: string;
  turnCount: number;
  summary: string | null;

  /** Null when the answer could not be scored. */
  analysis: AnalysisResult | null;
  strategy: InterviewStrategy | null;
  decisionReason: string | null;
  confidence: number | null;

  shouldEscalate: boolean | null;
  shouldSlowDown: boolean | null;

  followupSummary: string | null;

  microFeedback: MicroFeedbackResult | null;
}
