import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";
import { recoverPersistedTurn } from "@/modules/interview/domain/chat-recovery";
import { consumeChatStream } from "@/modules/interview/domain/chat-stream";
import { apiErrorFrom, readJson } from "@/shared/lib/fetch-json";

interface TurnRequest {
  sessionId: string;
  userMessage: string;
}

interface StreamedTurnRequest extends TurnRequest {
  /** To rebuild the progress of a turn whose reply was lost. */
  totalQuestions: number;
}

function postChat(body: Record<string, unknown>): Promise<Response> {
  return fetch("/api/chat", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

/** Ask the interviewer to open the interview. */
export async function requestOpening(sessionId: string): Promise<string> {
  const response = await postChat({
    sessionId,
    mode: "opening",
    streamResponse: false,
  });
  return (await readJson<ChatTurnResponse>(response)).aiMessage;
}

/** Send an answer and wait for the whole reply. */
export async function requestTurn(
  request: TurnRequest,
): Promise<ChatTurnResponse> {
  return readJson<ChatTurnResponse>(
    await postChat({ ...request, streamResponse: false }),
  );
}

/**
 * Send an answer and stream the reply. When the stream breaks, the turn is
 * recovered from the server if it was stored, and requested again if not.
 */
export async function streamTurn(
  { totalQuestions, ...request }: StreamedTurnRequest,
  onDelta: (chunk: string) => void,
): Promise<{ turn: ChatTurnResponse; streamBroke: boolean }> {
  const response = await postChat({ ...request, streamResponse: true });
  if (!response.ok) throw await apiErrorFrom(response);

  try {
    return {
      turn: await consumeChatStream<ChatTurnResponse>(response, onDelta),
      streamBroke: false,
    };
  } catch {
    const recovered = await recoverPersistedTurn(
      request.sessionId,
      request.userMessage,
      totalQuestions,
    );
    return {
      turn: recovered ?? (await requestTurn(request)),
      streamBroke: true,
    };
  }
}
