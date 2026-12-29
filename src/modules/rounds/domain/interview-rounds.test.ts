import { describe, expect, it } from "vitest";

import {
  createDefaultInterviewLoop,
  normalizeInterviewLoop,
} from "./interview-rounds";

describe("normalizeInterviewLoop", () => {
  it("clamps round duration and falls back on a bad round type", () => {
    const loop = normalizeInterviewLoop(
      {
        rounds: [
          {
            id: "r1",
            title: "Round 1",
            type: "nonsense" as unknown as "behavioral",
            durationMinutes: 999,
            practiceMode: "text",
            focus: "Practice.",
          },
        ],
      },
      "text",
    );

    expect(loop.rounds[0].type).toBe("behavioral");
    expect(loop.rounds[0].durationMinutes).toBe(90);
  });

  it("marks a single-round loop as not enabled", () => {
    const loop = normalizeInterviewLoop(
      { enabled: true, rounds: createDefaultInterviewLoop().rounds },
      "text",
    );
    expect(loop.enabled).toBe(false);
  });
});
