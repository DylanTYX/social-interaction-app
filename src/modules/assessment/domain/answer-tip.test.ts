import { describe, expect, it } from "vitest";

import { deriveTip } from "./answer-tip";

describe("deriveTip", () => {
  it("gives one strength and one next step, as sentences", () => {
    expect(
      deriveTip({
        strengths: ["Clear ownership", "Good pace"],
        gaps: ["No outcome"],
        nextStep: "Say what changed",
      }),
    ).toEqual({ strength: "Clear ownership.", nextStep: "Say what changed." });
  });

  it("falls back to the main gap", () => {
    expect(
      deriveTip({ strengths: [], gaps: ["No outcome."], nextStep: null }),
    ).toEqual({ strength: null, nextStep: "No outcome." });
  });

  it("says nothing when there is nothing to change", () => {
    expect(
      deriveTip({ strengths: ["Great"], gaps: [], nextStep: null }),
    ).toBeNull();
  });
});
