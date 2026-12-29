import type { MicroFeedbackTone } from "@/modules/assessment/domain/micro-feedback";

import { formatMessageTime } from "./interview-stage-labels";
import type { ResumedMessage } from "./session-bootstrap";

/** One message as the interview screens show it. */
export interface TranscriptMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  timestamp: string;
  /** Pace, fillers and pauses, for a spoken answer. */
  delivery?: string | null;
  feedbackHint?: string | null;
  feedbackTone?: MicroFeedbackTone;
  feedbackLoading?: boolean;
}

export function restoreTranscript(
  messages: readonly ResumedMessage[] = [],
): TranscriptMessage[] {
  return messages.map((row) => ({
    id: row.id,
    role: row.role === "user" ? "user" : "ai",
    content: row.content,
    timestamp: formatMessageTime(new Date(row.createdAt)),
  }));
}
