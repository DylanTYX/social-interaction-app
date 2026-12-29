import type { ChatTurnResponse } from "@/modules/interview/domain/chat-contract";

const STREAM_FAILED = "The interviewer couldn't reply. Try sending that again.";

export interface CompletedTurn {
  result: ChatTurnResponse;
  /** Work the candidate is not waiting for. */
  finalize: () => Promise<void>;
}

function formatSseEvent(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * Stream a turn as server-sent events. A client that disconnects does not stop
 * it: the turn still finishes and is stored.
 */
export function streamTurn(
  run: (onChunk: (chunk: string) => void) => Promise<CompletedTurn>,
  /** Runs on every exit, including a failed turn. */
  alwaysFinalize: () => Promise<void>,
): Response {
  const encoder = new TextEncoder();
  let clientGone = false;

  const stream = new ReadableStream<Uint8Array>({
    async start(controller) {
      const send = (event: string, data: unknown) => {
        if (clientGone) return;
        try {
          controller.enqueue(encoder.encode(formatSseEvent(event, data)));
        } catch {
          clientGone = true;
        }
      };

      try {
        send("start", { status: "streaming" });
        const { result, finalize } = await run((chunk) => {
          send("delta", { chunk });
        });
        // Voice reopens the microphone on `done`, so nothing slow precedes it.
        send("done", result);

        try {
          await finalize();
        } catch (error) {
          console.error("[POST /api/chat] finalize failed:", error);
        }
      } catch (error) {
        // The 200 is already sent, so a failure has to be reported in-band.
        console.error("[POST /api/chat] stream failed:", error);
        send("error", { error: STREAM_FAILED });
      } finally {
        try {
          await alwaysFinalize();
        } catch (error) {
          console.error("[POST /api/chat] usage flush failed:", error);
        }

        if (!clientGone) {
          try {
            controller.close();
          } catch {
            // Already closed by a client disconnect.
          }
        }
      }
    },

    cancel() {
      clientGone = true;
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
    },
  });
}
