import { describe, expect, it } from "vitest";

import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { formatScore } from "@/shared/lib/format";

import {
  computeSessionStats,
  describeStatsWindow,
  formatPracticeMinutes,
  MIN_SCORED_TURNS,
  MIN_TURNS_TO_SCORE,
  STATS_WINDOW,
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

describe("computeSessionStats", () => {
  it("counts every session but averages only the scored ones", () => {
    const stats = computeSessionStats([
      session({ averageScore: 80 }),
      session({ averageScore: 60 }),
      session({ averageScore: null, status: "in_progress" }),
    ]);

    expect(stats.total).toBe(3);
    expect(stats.completed).toBe(2);
    expect(stats.averageScore).toBe(70);
  });

  it("ignores a session too short to mean anything", () => {
    const stats = computeSessionStats([
      session({ averageScore: 60, turnCount: 12 }),
      session({ averageScore: 100, turnCount: 2 }),
    ]);

    expect(stats.averageScore).toBe(60);
    expect(stats.bestScore).toBe(60);
    expect(stats.total).toBe(2);
    expect(stats.completed).toBe(1);
  });

  it("ignores an in-progress session that already carries a score", () => {
    // An average is saved on every turn, so unfinished interviews have one too.
    const stats = computeSessionStats([
      session({ averageScore: 60, status: "completed" }),
      session({ averageScore: 95, status: "in_progress" }),
    ]);

    expect(stats.averageScore).toBe(60);
    expect(stats.completed).toBe(1);
  });

  it("counts a session exactly at the threshold", () => {
    const stats = computeSessionStats([
      session({ averageScore: 80, turnCount: MIN_TURNS_TO_SCORE }),
    ]);
    expect(stats.averageScore).toBe(80);
  });

  it("prefers scored answers over messages when it knows both", () => {
    // One-word replies are not scored, so a long session can have one scored
    // answer.
    const stats = computeSessionStats([
      session({ averageScore: 60, turnCount: 12, scoredTurnCount: 5 }),
      session({ averageScore: 100, turnCount: 12, scoredTurnCount: 1 }),
    ]);

    expect(stats.averageScore).toBe(60);
    expect(stats.completed).toBe(1);
  });

  it("counts a session exactly at the scored-answer threshold", () => {
    const stats = computeSessionStats([
      session({
        averageScore: 80,
        turnCount: 12,
        scoredTurnCount: MIN_SCORED_TURNS,
      }),
    ]);
    expect(stats.averageScore).toBe(80);
  });

  it("falls back to the message count when the scored count is absent", () => {
    const stats = computeSessionStats([
      session({ averageScore: 65, turnCount: 12, scoredTurnCount: null }),
      session({ averageScore: 90, turnCount: 2, scoredTurnCount: undefined }),
    ]);

    expect(stats.averageScore).toBe(65);
    expect(stats.completed).toBe(1);
  });

  it("does not round the average", () => {
    const stats = computeSessionStats([
      session({ averageScore: 70 }),
      session({ averageScore: 71 }),
    ]);
    expect(stats.averageScore).toBe(70.5);
  });

  it("returns null rather than 0 when nothing is scored", () => {
    const stats = computeSessionStats([
      session({ averageScore: null, status: "in_progress" }),
    ]);
    expect(stats.averageScore).toBeNull();
    expect(stats.bestScore).toBeNull();
  });

  it("treats a missing duration as zero, not NaN", () => {
    const stats = computeSessionStats([
      session({ durationMinutes: null }),
      session({ durationMinutes: 15 }),
    ]);
    expect(stats.totalMinutes).toBe(15);
  });

  it("splits the mode mix so the two counts always sum to the total", () => {
    const stats = computeSessionStats([
      session({ practiceMode: "voice" }),
      session({ practiceMode: "voice" }),
      session({ practiceMode: "text" }),
    ]);
    expect(stats.voiceCount).toBe(2);
    expect(stats.textCount).toBe(1);
    expect(stats.voiceCount + stats.textCount).toBe(stats.total);
  });

  it("survives an empty list without dividing by zero", () => {
    const stats = computeSessionStats([]);
    expect(stats).toEqual({
      total: 0,
      completed: 0,
      averageScore: null,
      bestScore: null,
      totalMinutes: 0,
      voiceCount: 0,
      textCount: 0,
    });
  });

  it("takes the best score, not the last", () => {
    const stats = computeSessionStats([
      session({ averageScore: 90 }),
      session({ averageScore: 40 }),
    ]);
    expect(stats.bestScore).toBe(90);
  });
});

describe("formatPracticeMinutes", () => {
  it("formats zero one way, not two", () => {
    expect(formatPracticeMinutes(0)).toBe("0 min");
    expect(formatPracticeMinutes(-5)).toBe("0 min");
  });

  it("switches to hours at 60 minutes", () => {
    expect(formatPracticeMinutes(59)).toBe("59 min");
    expect(formatPracticeMinutes(60)).toBe("1.0h");
    expect(formatPracticeMinutes(150)).toBe("2.5h");
  });
});

describe("formatScore", () => {
  it("renders an em dash for unscored, never 0%", () => {
    expect(formatScore(null)).toBe("—");
    expect(formatScore(0)).toBe("0%");
    expect(formatScore(70.4)).toBe("70%");
  });
});

describe("describeStatsWindow", () => {
  it("says 'All time' only while that is actually true", () => {
    expect(describeStatsWindow(0)).toBe("All time");
    expect(describeStatsWindow(STATS_WINDOW - 1)).toBe("All time");
  });

  it("stops claiming 'All time' once the window is saturated", () => {
    expect(describeStatsWindow(STATS_WINDOW)).toBe(
      `Last ${STATS_WINDOW} sessions`,
    );
  });
});
