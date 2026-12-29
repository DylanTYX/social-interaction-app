import { describe, expect, it } from "vitest";

import { formatScore, formatScoreChange } from "./score-display";

describe("formatScore", () => {
  it("shows a stored score out of 5, to one decimal", () => {
    expect(formatScore(68)).toBe("3.4");
    expect(formatScore(100)).toBe("5.0");
  });

  it("never shows less than the lowest mark", () => {
    // Older sessions were scored from 0.
    expect(formatScore(0)).toBe("1.0");
  });

  it("shows a dash for no score, never a zero", () => {
    expect(formatScore(null)).toBe("—");
  });
});

describe("formatScoreChange", () => {
  it("signs the change, and does not sign nothing", () => {
    expect(formatScoreChange(8)).toBe("+0.4");
    expect(formatScoreChange(-4)).toBe("−0.2");
    expect(formatScoreChange(0.4)).toBe("0.0");
  });
});
