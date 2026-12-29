import { UserFacingError } from "@/shared/lib/user-facing-error";
/** Reads the `/api/chat` event stream and resolves with its final message. */

type StreamEventPayload = {
  chunk?: string;
  error?: string;
};

export async function consumeChatStream<TResult>(
  response: Response,
  onDelta: (chunk: string) => void,
): Promise<TResult> {
  if (!response.body) {
    throw new Error("Streaming response did not include a body.");
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let handedOff = false;
  let buffer = "";
  let currentEvent = "";
  let currentData = "";
  let finalResult: TResult | null = null;

  const flushEvent = () => {
    const payload = currentData.trim();

    if (!currentEvent || !payload) {
      currentEvent = "";
      currentData = "";
      return;
    }

    if (currentEvent === "delta") {
      const parsed = JSON.parse(payload) as StreamEventPayload;
      if (parsed.chunk) {
        onDelta(parsed.chunk);
      }
    } else if (currentEvent === "done") {
      finalResult = JSON.parse(payload) as TResult;
    } else if (currentEvent === "error") {
      const parsed = JSON.parse(payload) as StreamEventPayload;
      throw new UserFacingError(
        parsed.error ??
          "The interviewer couldn't reply. Try sending that again.",
      );
    }

    currentEvent = "";
    currentData = "";
  };

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      const lines = buffer.split("\n");
      buffer = lines.pop() ?? "";

      for (const rawLine of lines) {
        const line = rawLine.trimEnd();

        if (line.startsWith("event:")) {
          flushEvent();
          currentEvent = line.slice(6).trim();
          continue;
        }

        if (line.startsWith("data:")) {
          currentData += line.slice(5).trim();
          continue;
        }

        if (line === "") {
          flushEvent();
        }
      }

      /**
       * Returns at `done`; the server may keep the connection open to save the
       * turn.
       */
      if (finalResult) break;
    }

    flushEvent();

    if (!finalResult) {
      throw new Error(
        "Streaming response ended before the final payload arrived.",
      );
    }

    handedOff = true;
    drainInBackground(reader);

    return finalResult;
  } finally {
    /**
     * A failed turn has nothing left to save, so the connection can be dropped.
     */
    if (!handedOff) {
      void reader.cancel().catch(() => {});
    }
  }
}

const DRAIN_TIMEOUT_MS = 30_000;

/** Reads to the end, because closing early could cancel the server's saves. */
function drainInBackground(reader: ReadableStreamDefaultReader<Uint8Array>) {
  void (async () => {
    const deadline = setTimeout(() => {
      void reader.cancel().catch(() => {});
    }, DRAIN_TIMEOUT_MS);

    try {
      for (;;) {
        const { done } = await reader.read();
        if (done) break;
      }
    } catch {
    } finally {
      clearTimeout(deadline);
      try {
        reader.releaseLock();
      } catch {}
    }
  })();
}
