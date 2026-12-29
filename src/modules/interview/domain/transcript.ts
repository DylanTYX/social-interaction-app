import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";

import type { ResumedMessage } from "./session-bootstrap";

/** One message as the interview screens show it. */
export interface TranscriptMessage {
  id: string;
  role: "user" | "ai";
  content: string;
  /** Coaching on this answer; "loading" while it is being marked. */
  tip?: AnswerTip | "loading" | null;
}

export function restoreTranscript(
  messages: readonly ResumedMessage[] = [],
): TranscriptMessage[] {
  return messages.map((row) => ({
    id: row.id,
    role: row.role === "user" ? "user" : "ai",
    content: row.content,
  }));
}

/** `crypto.randomUUID` is missing on insecure origins. */
export function createMessageId(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }
  return `msg-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}
