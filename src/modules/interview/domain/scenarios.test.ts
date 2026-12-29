import { describe, expect, it } from "vitest";

import { briefTitle, resolveScenarioForLaunch } from "./scenarios";

describe("briefTitle", () => {
  it("returns a short brief unchanged", () => {
    expect(briefTitle("Backend interview at a fintech")).toBe(
      "Backend interview at a fintech",
    );
  });

  it("keeps the first sentence", () => {
    expect(briefTitle("Junior data analyst. The team is small.")).toBe(
      "Junior data analyst",
    );
    expect(briefTitle("Node.js developer")).toBe("Node.js developer");
  });

  it("cuts a long brief between words", () => {
    expect(
      briefTitle(
        "Senior backend engineer on the payments platform, working with Go",
      ),
    ).toBe("Senior backend engineer on the payments…");
    expect(briefTitle("x".repeat(80))).toHaveLength(49);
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

  it("is titled after the attached job, in fewer words than people type", () => {
    const { title, description } = resolveScenarioForLaunch({
      scenarioValue: "custom",
      customScenarioBrief: "A backend job at a payments company, mid level",
      jobDescription: {
        enabled: true,
        roleTitle: "Backend engineer",
        company: "Northwind",
      },
    });
    expect(title).toBe("Backend engineer, Northwind");
    expect(description).toContain("mid level");
  });

  it("tells the interviewer the attached job when no role was typed", () => {
    expect(
      resolveScenarioForLaunch({
        scenarioValue: "custom",
        customScenarioBrief: "",
        jobDescription: { enabled: true, savedTitle: "Data analyst advert" },
      }).description,
    ).toBe("The candidate is interviewing for: Data analyst advert");
  });

  it("still names an older session's scenario", () => {
    expect(resolveScenarioForLaunch({ scenarioValue: "conflict" }).title).toBe(
      "Conflict Resolution",
    );
  });
});
