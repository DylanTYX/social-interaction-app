import { describe, expect, it } from "vitest";

import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import {
  DIAL_LEVELS,
  type InterviewerDials,
} from "@/modules/personas/domain/dials";

import {
  decideNextMove,
  followUpsOnTopic,
  type MoveContext,
} from "./next-move";

const DIALS: InterviewerDials = {
  warmth: "medium",
  challenge: "medium",
  followUps: "medium",
  surprises: "low",
};

function context({
  recentStrategies = [],
  ...dials
}: Partial<InterviewerDials> &
  Partial<Pick<MoveContext, "recentStrategies">> = {}): MoveContext {
  return {
    dials: { ...DIALS, ...dials },
    recentStrategies,
    seed: { sessionId: "session", turnIndex: 3 },
  };
}

const weakResult = makeAnalysis({
  criteria: { relevance: 5, situation: 4, action: 4, result: 1 },
});

describe("decideNextMove", () => {
  it("asks about the part that was missed", () => {
    expect(decideNextMove(weakResult, context()).strategy).toBe(
      "EXPLORE_RESULT",
    );
  });

  it("asks about the first of several misses, in rubric order", () => {
    const analysis = makeAnalysis({
      criteria: { relevance: 4, situation: 2, action: 1, result: 1 },
    });
    expect(decideNextMove(analysis, context()).strategy).toBe(
      "CLARIFY_SITUATION",
    );
  });

  it("asks about the lowest part when none was clearly missed", () => {
    const analysis = makeAnalysis({
      criteria: { relevance: 4, situation: 3.4, action: 3, result: 4 },
    });
    expect(decideNextMove(analysis, context()).strategy).toBe(
      "CHALLENGE_OWNERSHIP",
    );
  });

  it("asks a harder question after a first answer that holds up", () => {
    expect(decideNextMove(makeAnalysis(), context()).strategy).toBe(
      "ACKNOWLEDGE_STRENGTH",
    );
  });

  it("moves on once a follow-up has been answered well", () => {
    expect(
      decideNextMove(
        makeAnalysis(),
        context({ recentStrategies: ["EXPLORE_RESULT"] }),
      ).strategy,
    ).toBe("PIVOT_TOPIC");
  });

  it.each([
    ["low", 1],
    ["medium", 2],
    ["high", 3],
  ] as const)(
    "leaves a topic after its %s limit of follow-ups, however weak the answer",
    (followUps, limit) => {
      const asked = (count: number) =>
        decideNextMove(
          weakResult,
          context({
            followUps,
            recentStrategies:
              Array<InterviewStrategy>(count).fill("EXPLORE_RESULT"),
          }),
        ).strategy;
      expect(asked(limit - 1)).toBe("EXPLORE_RESULT");
      expect(asked(limit)).toBe("PIVOT_TOPIC");
    },
  );

  it("offers an uncovered topic only in a behavioural round", () => {
    const moveOn = (analysis = makeAnalysis()) =>
      decideNextMove(analysis, {
        ...context({ recentStrategies: ["EXPLORE_RESULT"] }),
        uncoveredCompetency: "Tell me about a failure.",
      }).instruction;
    expect(moveOn()).toContain("Tell me about a failure.");
    const coding = makeAnalysis({
      roundType: "technical_swe",
      criteria: { approach: 5 },
    });
    expect(moveOn(coding)).not.toContain("Tell me about a failure.");
    // Changing the problem would throw away the code written so far.
    expect(moveOn(coding)).toContain("Do not set a new problem");
  });
});

describe("the challenge dial", () => {
  const vagueRole = makeAnalysis({
    languageSignals: detectBehavioralSignals(
      "I was involved in the migration effort for our main service.",
    ),
  });
  const vagueLesson = makeAnalysis({
    languageSignals: detectBehavioralSignals(
      "I learned to communicate earlier with stakeholders.",
    ),
  });
  const quotes = (
    analysis: typeof vagueRole,
    challenge: "low" | "medium" | "high",
  ) =>
    decideNextMove(analysis, context({ challenge })).instruction.includes('"');

  it("quotes a vague claim back from medium up", () => {
    expect(DIAL_LEVELS.map((level) => quotes(vagueRole, level))).toEqual([
      false,
      true,
      true,
    ]);
  });

  it("questions the lesser kinds of claim only at high", () => {
    expect(DIAL_LEVELS.map((level) => quotes(vagueLesson, level))).toEqual([
      false,
      false,
      true,
    ]);
  });

  it("sorts out an unclear story before questioning its wording", () => {
    const unclear = {
      ...vagueRole,
      criteria: { relevance: 5, situation: 1, action: 4, result: 4 },
    };
    expect(quotes(unclear, "high")).toBe(false);
  });
});

describe("followUpsOnTopic", () => {
  it("counts back to the last change of topic", () => {
    expect(followUpsOnTopic([])).toBe(0);
    expect(
      followUpsOnTopic(["PROBE_ACTION", "EXPLORE_RESULT", "PIVOT_TOPIC"]),
    ).toBe(2);
    expect(followUpsOnTopic(["PIVOT_TOPIC", "PROBE_ACTION"])).toBe(0);
  });
});
