import { describe, expect, it } from "vitest";

import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import {
  computeSessionStats,
  formatPracticeMinutes,
  isScoredSession,
  MIN_SCORED_TURNS,
  MIN_TURNS_TO_SCORE,
} from "./session-stats";

function session(
  partial: Partial<InterviewSessionSummary> = {},
): InterviewSessionSummary {
  return {
    id: "s1",
    practiceMode: "text",
    scenarioTitle: null,
    scenarioValue: "custom",
    personaName: "Sarah Chen",
    status: "completed",
    // Above `MIN_TURNS_TO_SCORE`.
    turnCount: 12,
    averageScore: 70,
    durationMinutes: 20,
    startedAt: "2026-01-01T00:00:00Z",
    endedAt: "2026-01-01T00:20:00Z",
    createdAt: "2026-01-01T00:00:00Z",
    ...partial,
  };
}

describe("isScoredSession", () => {
  it("needs a finished interview with a score", () => {
    expect(isScoredSession(session())).toBe(true);
    // An average is saved on every turn, so unfinished interviews have one too.
    expect(isScoredSession(session({ status: "in_progress" }))).toBe(false);
    expect(isScoredSession(session({ averageScore: null }))).toBe(false);
  });

  it("goes by scored answers, not messages, when it knows both", () => {
    // One-word replies are not scored, so a long session can have few.
    const scoredAnswers = (scoredTurnCount: number) =>
      isScoredSession(session({ turnCount: 12, scoredTurnCount }));
    expect(scoredAnswers(MIN_SCORED_TURNS - 1)).toBe(false);
    expect(scoredAnswers(MIN_SCORED_TURNS)).toBe(true);
  });

  it("falls back to the message count for older sessions", () => {
    const messages = (turnCount: number) =>
      isScoredSession(session({ turnCount, scoredTurnCount: null }));
    expect(messages(MIN_TURNS_TO_SCORE - 1)).toBe(false);
    expect(messages(MIN_TURNS_TO_SCORE)).toBe(true);
  });
});

describe("computeSessionStats", () => {
  it("counts every session, and separately those that were scored", () => {
    expect(
      computeSessionStats([
        session(),
        session({ status: "in_progress" }),
        session({ turnCount: 2 }),
      ]),
    ).toMatchObject({ total: 3, scored: 1 });
  });

  it("treats a missing duration as zero, not NaN", () => {
    expect(
      computeSessionStats([
        session({ durationMinutes: null }),
        session({ durationMinutes: 15 }),
      ]).totalMinutes,
    ).toBe(15);
  });

  it("counts a day once, however many interviews it had", () => {
    const at = (day: number, hour: number) =>
      session({ createdAt: new Date(2026, 0, day, hour).toISOString() });
    expect(
      computeSessionStats([
        at(1, 9),
        at(1, 18),
        at(3, 9),
        session({ createdAt: "not a date" }),
      ]).daysActive,
    ).toBe(2);
  });

  it("survives an empty list", () => {
    expect(computeSessionStats([])).toEqual({
      total: 0,
      scored: 0,
      totalMinutes: 0,
      daysActive: 0,
    });
  });
});

describe("formatPracticeMinutes", () => {
  it("formats zero one way, not two", () => {
    expect(formatPracticeMinutes(0)).toBe("0 min");
    expect(formatPracticeMinutes(-5)).toBe("0 min");
  });

  it("switches to hours at 60 minutes", () => {
    expect(formatPracticeMinutes(59)).toBe("59 min");
    expect(formatPracticeMinutes(60)).toBe("1.0 h");
    expect(formatPracticeMinutes(150)).toBe("2.5 h");
  });
});
