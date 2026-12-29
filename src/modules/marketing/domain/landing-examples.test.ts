import { describe, expect, it } from "vitest";

import { SIGNAL_READINGS } from "@/modules/assessment/domain/signal-readings";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideNextMove } from "@/modules/interview/domain/next-move";

import { EXAMPLE_REPORT, FOLLOW_UP_EXAMPLE } from "./landing-examples";

/** The landing page may only show what the app would really do. */
describe("the landing page's follow-up example", () => {
  const { answerBefore, marker, answerAfter, reading, followUp } =
    FOLLOW_UP_EXAMPLE;
  const languageSignals = detectBehavioralSignals(
    answerBefore + marker + answerAfter,
  );

  it("highlights the phrase the app would flag, with the app's own reading", () => {
    expect(languageSignals.signals).toHaveLength(1);
    const [signal] = languageSignals.signals;
    expect(signal.markers).toEqual([marker]);
    expect(SIGNAL_READINGS[signal.type]).toBe(reading);
  });

  it.each(["medium", "high"] as const)(
    "asks about it at %s challenge",
    (challenge) => {
      const move = decideNextMove(makeAnalysis({ languageSignals }), {
        dials: {
          warmth: "medium",
          challenge,
          followUps: "medium",
          surprises: "low",
        },
        recentStrategies: [],
        seed: { sessionId: "landing", turnIndex: 1 },
      });
      expect(move.strategy).toBe("CHALLENGE_OWNERSHIP");
      expect(move.instruction).toContain(`"${marker}"`);
      expect(followUp).toMatch(/responsible for/);
    },
  );
});

describe("the landing page's example report", () => {
  it("adds up: the score is the average of the parts", () => {
    const parts = EXAMPLE_REPORT.criteria.map(({ average }) => average);
    const mean = parts.reduce((sum, part) => sum + part, 0) / parts.length;
    expect(EXAMPLE_REPORT.score / 20).toBeCloseTo(mean, 1);
  });
});
