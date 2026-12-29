import { describe, expect, it } from "vitest";

import { describeDifficulty, difficultyBias } from "./interview-difficulty";

describe("difficultyBias", () => {
  it("matches the expression the interviewer prompt actually uses", () => {
    expect(difficultyBias(9, 4)).toBe(1.25);
    expect(difficultyBias(6, 9)).toBe(-0.75);
  });

  it("treats missing dials as neutral rather than zero", () => {
    expect(difficultyBias(undefined, undefined)).toBe(0);
  });
});

describe("describeDifficulty", () => {
  it("calls a strict, cool interviewer demanding", () => {
    expect(describeDifficulty(9, 4).band).toBe("demanding");
  });

  it("calls a warm, lenient interviewer supportive", () => {
    expect(describeDifficulty(4, 9).band).toBe("gentle");
  });

  it("treats a small difference as balanced", () => {
    expect(describeDifficulty(6, 5).band).toBe("balanced");
    expect(describeDifficulty(5, 5).band).toBe("balanced");
  });

  it("always gives the user a sentence they can act on", () => {
    for (const [strictness, warmth] of [
      [9, 4],
      [5, 5],
      [4, 9],
    ]) {
      const context = describeDifficulty(strictness, warmth);
      expect(context.note.length).toBeGreaterThan(20);
      expect(context.label.length).toBeGreaterThan(0);
    }
  });
});
