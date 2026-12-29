import { describe, expect, it } from "vitest";

import { consumeChatStream } from "./chat-stream";

function sseStream(frames: string[], options: { until?: Promise<void> } = {}) {
  const encoder = new TextEncoder();
  let index = 0;

  return new ReadableStream<Uint8Array>({
    async pull(controller) {
      if (index < frames.length) {
        controller.enqueue(encoder.encode(frames[index]));
        index += 1;
        return;
      }
      // Stands in for the work the server does after sending `done`.
      await options.until;
      controller.close();
    },
  });
}

function response(stream: ReadableStream<Uint8Array>) {
  return { body: stream } as unknown as Response;
}

const frame = (event: string, data: unknown) =>
  `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;

describe("consumeChatStream", () => {
  it("resolves on the done event while the body is still open", async () => {
    let finishServerWork!: () => void;
    const serverStillWorking = new Promise<void>((resolve) => {
      finishServerWork = resolve;
    });

    const result = await consumeChatStream<{ aiMessage: string }>(
      response(
        sseStream(
          [
            frame("start", { status: "streaming" }),
            frame("delta", { chunk: "Hello" }),
            frame("done", { aiMessage: "Hello there." }),
          ],
          { until: serverStillWorking },
        ),
      ),
      () => {},
    );

    expect(result.aiMessage).toBe("Hello there.");

    finishServerWork();
  });

  it("delivers every delta before resolving", async () => {
    const deltas: string[] = [];

    await consumeChatStream(
      response(
        sseStream([
          frame("delta", { chunk: "Thanks " }),
          frame("delta", { chunk: "for that." }),
          frame("done", { aiMessage: "Thanks for that." }),
        ]),
      ),
      (chunk) => deltas.push(chunk),
    );

    expect(deltas).toEqual(["Thanks ", "for that."]);
  });

  it("still throws when the body ends without a done frame", async () => {
    await expect(
      consumeChatStream(
        response(sseStream([frame("delta", { chunk: "half a rep" })])),
        () => {},
      ),
    ).rejects.toThrow(/ended before the final payload/i);
  });

  it("surfaces an in-band error frame", async () => {
    await expect(
      consumeChatStream(
        response(sseStream([frame("error", { error: "Failed to generate." })])),
        () => {},
      ),
    ).rejects.toThrow("Failed to generate.");
  });
});
