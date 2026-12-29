import { describe, expect, it } from "vitest";

import { describeStyle } from "./interviewer-behaviour";

describe("describeStyle", () => {
  it("describes the tone and the difficulty in three words", () => {
    expect(describeStyle({ warmth: "high", challenge: "low" })).toBe(
      "Warm and patient",
    );
    expect(describeStyle({ warmth: "low", challenge: "high" })).toBe(
      "Reserved and demanding",
    );
  });
});
