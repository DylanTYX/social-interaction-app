import { describe, expect, it } from "vitest";

import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import { summariseAnswers } from "./progress-insights";
import { recommendNext } from "./recommendations";

const NOW = new Date("2026-09-16T12:00:00Z");

function session(
  partial: Partial<InterviewSessionSummary> = {},
): InterviewSessionSummary {
  return {
    id: "s1",
    practiceMode: "voice",
    scenarioTitle: "Data analyst",
    scenarioValue: "custom",
    personaName: "Sarah Chen",
    status: "completed",
    turnCount: 12,
    averageScore: 70,
    durationMinutes: 20,
    startedAt: "2026-09-15T10:00:00Z",
    endedAt: "2026-09-15T10:20:00Z",
    createdAt: "2026-09-15T10:00:00Z",
    ...partial,
  };
}

const weakOnResult = summariseAnswers(
  Array.from({ length: 6 }, () => ({
    roundType: "behavioral",
    analysis: {
      criteria: { relevance: 4, situation: 4, action: 4, result: 2 },
    },
    notes: [],
  })),
);

describe("recommendNext", () => {
  it("starts a new user with a first interview", () => {
    expect(recommendNext([], [], NOW)).toMatchObject({
      kind: "first",
      href: "/simulate/setup",
    });
  });

  it("puts an unfinished interview before anything else", () => {
    const next = recommendNext(
      [session(), session({ status: "in_progress" })],
      weakOnResult,
      NOW,
    );
    expect(next.kind).toBe("resume");
    expect(next.reason).toContain("Data analyst");
    expect(next.href).toBeNull();
  });

  it("names the weakest part and opens a setup that practises it", () => {
    expect(recommendNext([session()], weakOnResult, NOW)).toEqual({
      kind: "weakest",
      title: "Next time, end on what changed, with a number if you have one",
      reason:
        "“Result” is your lowest mark across your last 6 behavioural answers.",
      href: "/simulate/setup?type=behavioral",
    });
  });

  it("welcomes someone back after a week away", () => {
    const old = session({ createdAt: "2026-09-08T10:00:00Z" });
    expect(recommendNext([old], [], NOW)).toMatchObject({ kind: "return" });
  });

  it("suggests speaking to someone who only types", () => {
    const typed = session({ practiceMode: "text" });
    expect(recommendNext([typed], [], NOW).kind).toBe("speak");
    expect(recommendNext([typed, session()], [], NOW).kind).toBe("next");
  });
});
