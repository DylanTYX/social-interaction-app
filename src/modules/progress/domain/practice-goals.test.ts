import { describe, expect, it } from "vitest";

import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import { countThisWeek, MIN_TURNS_TO_PRACTISE } from "./practice-goals";

// Wednesday 16 September 2026, local time.
const NOW = new Date(2026, 8, 16, 12, 0, 0);

function at(day: number, hour = 10): string {
  return new Date(2026, 8, day, hour, 0, 0).toISOString();
}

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
    turnCount: 12,
    averageScore: 70,
    durationMinutes: 20,
    startedAt: at(16),
    endedAt: at(16, 11),
    createdAt: at(16),
    ...partial,
  };
}

describe("countThisWeek", () => {
  it("counts from Monday", () => {
    expect(
      countThisWeek(
        [
          session({ createdAt: at(14) }), // Monday
          session({ createdAt: at(16) }), // Wednesday
          session({ createdAt: at(12) }), // last Saturday
        ],
        NOW,
      ),
    ).toBe(2);
  });

  it("counts Sunday as the end of the week, not the start", () => {
    const sunday = new Date(2026, 8, 20, 12);
    expect(countThisWeek([session({ createdAt: at(14) })], sunday)).toBe(1);
  });

  it("counts a short session, but not one that never got going", () => {
    const count = (turnCount: number) =>
      countThisWeek([session({ turnCount })], NOW);
    expect(count(MIN_TURNS_TO_PRACTISE)).toBe(1);
    expect(count(MIN_TURNS_TO_PRACTISE - 1)).toBe(0);
  });
});
