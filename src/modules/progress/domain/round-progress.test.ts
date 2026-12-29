import { describe, expect, it } from "vitest";

import type { SessionLaunchMeta } from "@/modules/sessions/domain/session-launch-meta";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";

import { summariseAnswers } from "./progress-insights";
import { buildRoundProgress } from "./round-progress";

function session(
  id: string,
  type: string,
  day: number,
  partial: Partial<InterviewSessionSummary> = {},
): InterviewSessionSummary {
  const at = `2026-09-0${day}T10:00:00Z`;
  return {
    id,
    practiceMode: "text",
    scenarioTitle: null,
    scenarioValue: "custom",
    personaName: "Sarah Chen",
    status: "completed",
    turnCount: 12,
    averageScore: 70,
    durationMinutes: 20,
    startedAt: at,
    endedAt: at,
    createdAt: at,
    launchMeta: {
      interviewLoop: { currentRoundIndex: 0, rounds: [{ type }] },
    } as unknown as SessionLaunchMeta,
    ...partial,
  };
}

describe("buildRoundProgress", () => {
  it("keeps each type apart, oldest first, most practised type first", () => {
    const progress = buildRoundProgress(
      [
        session("coding", "technical_swe", 3),
        session("late", "behavioral", 4),
        session("early", "behavioral", 1),
      ],
      [],
    );
    expect(
      progress.map(({ type, points }) => [type, points.map(({ id }) => id)]),
    ).toEqual([
      ["behavioral", ["early", "late"]],
      ["technical_swe", ["coding"]],
    ]);
  });

  it("leaves unscored interviews off the chart", () => {
    expect(
      buildRoundProgress(
        [session("open", "behavioral", 1, { status: "in_progress" })],
        [],
      ),
    ).toEqual([]);
  });

  it("shows a type with marked answers but no finished interview yet", () => {
    const [round] = buildRoundProgress(
      [],
      summariseAnswers([
        {
          roundType: "hr",
          analysis: { criteria: { relevance: 4 } },
          notes: [],
        },
      ]),
    );
    expect(round).toMatchObject({ type: "hr", points: [] });
    expect(round.breakdown?.answers).toBe(1);
  });
});
