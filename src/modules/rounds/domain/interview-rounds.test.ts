import { describe, expect, it } from "vitest";

import {
  createDefaultInterviewLoop,
  normalizeInterviewLoop,
  resolveAnswerFormat,
} from "./interview-rounds";

describe("normalizeInterviewLoop", () => {
  it("preserves an explicit answerFormat", () => {
    const loop = normalizeInterviewLoop(
      {
        enabled: false,
        templateId: "single",
        breakMinutes: 0,
        currentRoundIndex: 0,
        rounds: [
          {
            id: "r1",
            title: "Round 1",
            type: "behavioral",
            durationMinutes: 15,
            practiceMode: "text",
            focus: "Practice.",
            answerFormat: "code",
          },
        ],
      },
      "text",
    );

    expect(loop.rounds[0].answerFormat).toBe("code");

    expect(resolveAnswerFormat(loop.rounds[0])).toBe("prose");
  });

  it("preserves an explicit opt-out on a technical round", () => {
    const loop = normalizeInterviewLoop(
      {
        rounds: [
          {
            id: "r1",
            title: "Round 1",
            type: "technical_swe",
            durationMinutes: 15,
            practiceMode: "text",
            focus: "Practice.",
            answerFormat: "prose",
          },
        ],
      },
      "text",
    );

    expect(resolveAnswerFormat(loop.rounds[0])).toBe("prose");
  });

  it("leaves answerFormat undefined when none was chosen", () => {
    const loop = normalizeInterviewLoop(
      {
        rounds: [
          {
            id: "r1",
            title: "Round 1",
            type: "technical_swe",
            durationMinutes: 15,
            practiceMode: "text",
            focus: "Practice.",
          },
        ],
      },
      "text",
    );

    expect(loop.rounds[0].answerFormat).toBeUndefined();
    expect(resolveAnswerFormat(loop.rounds[0])).toBe("code");
  });

  it("ignores a bad stored value rather than trusting it", () => {
    const loop = normalizeInterviewLoop(
      {
        rounds: [
          {
            id: "r1",
            title: "Round 1",
            type: "behavioral",
            durationMinutes: 15,
            practiceMode: "text",
            focus: "Practice.",
            answerFormat: "diagram" as unknown as "code",
          },
        ],
      },
      "text",
    );

    expect(loop.rounds[0].answerFormat).toBeUndefined();
  });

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
