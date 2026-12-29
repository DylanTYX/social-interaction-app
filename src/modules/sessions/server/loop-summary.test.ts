import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";

const listSessionsInLoop = vi.fn();
const listTurnAnalyses = vi.fn();

vi.mock("./session-repository", () => ({
  listSessionsInLoop: () => listSessionsInLoop(),
}));
vi.mock("./turn-analysis-repository", () => ({
  listTurnAnalyses: (_: unknown, id: string) => listTurnAnalyses(id),
}));

const { summariseLoop } = await import("./loop-summary");

const ROUNDS = [
  { id: "a", title: "Behavioural", type: "behavioral" },
  { id: "b", title: "Coding", type: "technical_swe" },
];

const session = (id: string, index: number) => ({
  id,
  practiceMode: "voice",
  status: "completed",
  averageScore: 60,
  turnCount: 2,
  durationMinutes: 10,
  scenarioTitle: "Engineer",
  launchMeta: {
    interviewLoop: { enabled: true, currentRoundIndex: index, rounds: ROUNDS },
  },
  metrics: null,
});

beforeEach(() => {
  listSessionsInLoop.mockResolvedValue([session("s1", 0), session("s2", 1)]);
  listTurnAnalyses.mockImplementation(async (id: string) => [
    {
      overallScore: 60,
      analysis:
        id === "s1"
          ? {
              criteria: { relevance: 4, situation: 4, action: 3, result: 2 },
              nextStep: "Say how it ended.",
            }
          : { criteria: { approach: 5, correctness: 5 } },
    },
  ]);
});

describe("summariseLoop", () => {
  it("says what to work on in each round, from that round's own rubric", async () => {
    const loop = await summariseLoop({} as SupabaseClient, "loop");

    expect(loop?.rounds[0].focus).toMatchObject({
      criterion: { key: "result", average: 2 },
      nextStep: "Say how it ended.",
    });
    expect(loop?.rounds[1].focus).toBeNull();
  });

  it("does not average rounds that are marked on different things", async () => {
    const loop = await summariseLoop({} as SupabaseClient, "loop");

    expect(loop?.totals).toEqual({
      roundsCompleted: 2,
      roundsTotal: 2,
      totalTurns: 4,
      totalMinutes: 20,
    });
  });

  it("returns null when the loop has no rounds", async () => {
    listSessionsInLoop.mockResolvedValue([]);
    expect(await summariseLoop({} as SupabaseClient, "loop")).toBeNull();
  });
});
