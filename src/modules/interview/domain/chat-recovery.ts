import { countAnswers } from "./answers";
import type { ChatTurnResponse } from "./chat-contract";

interface ResumeTranscript {
  messages?: Array<{ role: "user" | "assistant"; content: string }>;
  session?: { turnCount?: number; summary?: string | null };
}

/**
 * After a failed stream, finds the reply if the server had already saved it.
 */
export async function recoverPersistedTurn(
  sessionId: string,
  expectedUserMessage: string,
  totalQuestions: number,
): Promise<ChatTurnResponse | null> {
  try {
    const response = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}/resume`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;

    const payload = (await response.json()) as ResumeTranscript;
    const messages = payload.messages ?? [];
    if (messages.length < 2) return null;

    const last = messages[messages.length - 1];
    const previous = messages[messages.length - 2];

    // The turn was saved only if the transcript ends with this answer and a
    // reply.
    if (last.role !== "assistant" || previous.role !== "user") return null;
    if (previous.content.trim() !== expectedUserMessage.trim()) return null;

    return {
      aiMessage: last.content,
      turnCount: payload.session?.turnCount ?? messages.length,
      summary: payload.session?.summary ?? null,
      progress: {
        answered: countAnswers(messages).answered,
        total: totalQuestions,
      },
      // The analysis was in the final frame, which never arrived.
      analysis: null,
      strategy: null,
      tip: null,
    };
  } catch {
    // The caller falls back to an ordinary retry.
    return null;
  }
}

/** The same for the opening greeting. */
export async function recoverPersistedOpening(
  sessionId: string,
): Promise<string | null> {
  try {
    const response = await fetch(
      `/api/sessions/${encodeURIComponent(sessionId)}/resume`,
      { cache: "no-store" },
    );
    if (!response.ok) return null;

    const payload = (await response.json()) as ResumeTranscript;
    const messages = payload.messages ?? [];
    if (messages.length !== 1) return null;
    if (messages[0].role !== "assistant") return null;
    const content = messages[0].content?.trim();
    return content || null;
  } catch {
    return null;
  }
}
