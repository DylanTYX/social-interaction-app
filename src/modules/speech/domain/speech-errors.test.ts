import { describe, expect, it } from "vitest";

import { describeSpeechError } from "./speech-errors";

describe("describeSpeechError", () => {
  it("explains an abnormal websocket close", () => {
    const message = describeSpeechError(
      "Speech recognition error: websocket error code: 1006",
    );
    expect(message).toContain("microphone lost its connection");
    expect(message).not.toContain("1006");
  });

  it("explains a refused microphone permission", () => {
    expect(
      describeSpeechError(
        "Microphone permission denied. Please allow access in browser settings.",
      ),
    ).toContain("blocking the microphone");
  });

  it("explains a microphone another app holds", () => {
    expect(
      describeSpeechError("Failed to start listening: NotReadableError"),
    ).toContain("Another app is using your microphone");
  });

  it("never shows the text of a failure it does not know", () => {
    const message = describeSpeechError(
      "Speech recognition error: wss://region.stt.example.com RequestId: 1f2e",
    );
    expect(message).toMatch(/something went wrong with the microphone/i);
    expect(message).not.toMatch(/wss|example|RequestId/);
  });

  it("passes null through, so an absent error stays absent", () => {
    expect(describeSpeechError(null)).toBeNull();
  });
});
