import { describe, expect, it } from "vitest";

import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { DialLevel } from "@/modules/personas/domain/dials";

import { chooseSurprise } from "./surprises";

const TURNS = 400;

function ask(
  level: DialLevel,
  turnIndex: number,
  recentStrategies: InterviewStrategy[] = [],
) {
  return chooseSurprise({
    level,
    roundType: "behavioral",
    recentStrategies,
    seed: { sessionId: "session", turnIndex },
  });
}

function rate(level: DialLevel): number {
  const asked = Array.from({ length: TURNS }, (_, turn) => ask(level, turn));
  return asked.filter(Boolean).length / TURNS;
}

describe("chooseSurprise", () => {
  it("never happens at low, and is likelier at high than at medium", () => {
    expect(rate("low")).toBe(0);
    expect(rate("medium")).toBeCloseTo(0.5, 1);
    expect(rate("high")).toBeCloseTo(0.8, 1);
  });

  it("gives the same turn the same answer", () => {
    expect(ask("high", 7)).toBe(ask("high", 7));
  });

  it("asks at most one at medium and four at high, never two in a row", () => {
    const after = (level: DialLevel, recent: InterviewStrategy[]) =>
      Array.from({ length: TURNS }, (_, turn) => ask(level, turn, recent)).some(
        Boolean,
      );
    const twist = "HYPOTHETICAL_TWIST";
    expect(after("medium", ["PROBE_ACTION", twist])).toBe(false);
    expect(after("high", ["PROBE_ACTION", twist])).toBe(true);
    expect(after("high", [twist])).toBe(false);
    expect(after("high", ["PROBE_ACTION", twist, twist, twist, twist])).toBe(
      false,
    );
  });

  it("asks a technical round about the system, not about people", () => {
    const technical = new Set(
      Array.from({ length: TURNS }, (_, turnIndex) =>
        chooseSurprise({
          level: "high",
          roundType: "system_design",
          recentStrategies: [],
          seed: { sessionId: "session", turnIndex },
        }),
      ),
    );
    const story = new Set(
      Array.from({ length: TURNS }, (_, turn) => ask("high", turn)),
    );
    technical.delete(null);
    story.delete(null);
    expect(technical.size).toBeGreaterThan(1);
    expect([...technical].some((angle) => story.has(angle))).toBe(false);
  });
});
