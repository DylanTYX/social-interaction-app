import { describe, expect, it } from "vitest";

import { briefTitle, resolveScenarioForLaunch } from "./scenarios";

describe("briefTitle", () => {
  it("returns a short brief unchanged", () => {
    expect(briefTitle("Backend interview at a fintech")).toBe(
      "Backend interview at a fintech",
    );
  });

  it("truncates a long brief for use as a label", () => {
    const long = "x".repeat(80);
    const title = briefTitle(long);
    expect(title).toHaveLength(57);
    expect(title.endsWith("…")).toBe(true);
  });

  it("falls back when the brief is empty", () => {
    expect(briefTitle("   ").length).toBeGreaterThan(0);
    expect(briefTitle("   ")).not.toContain("…");
  });
});

describe("resolveScenarioForLaunch", () => {
  it("gives the interviewer the role in the user's words", () => {
    expect(
      resolveScenarioForLaunch({
        scenarioValue: "custom",
        customScenarioBrief: "  Junior data analyst at a bank ",
      }),
    ).toEqual({
      value: "custom",
      title: "Junior data analyst at a bank",
      description:
        "The candidate is interviewing for: Junior data analyst at a bank",
    });
  });

  it("still names an older session's scenario", () => {
    expect(resolveScenarioForLaunch({ scenarioValue: "conflict" }).title).toBe(
      "Conflict Resolution",
    );
  });
});
