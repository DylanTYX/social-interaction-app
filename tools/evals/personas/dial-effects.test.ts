import { describe, expect, it } from "vitest";

import { BASE_DIALS, measureDial, simulateInterviews } from "./dial-effects";

const rising = (values: number[]) =>
  values.every((value, index) => index === 0 || value > values[index - 1]);

describe("what each dial changes in the rules", () => {
  it("is repeatable", () => {
    expect(simulateInterviews(BASE_DIALS)).toEqual(
      simulateInterviews(BASE_DIALS),
    );
  });

  it("more challenge questions more claims", () => {
    expect(
      rising(measureDial("challenge").map(({ effect }) => effect.quotedClaims)),
    ).toBe(true);
  });

  it("more follow-ups means fewer changes of topic", () => {
    expect(
      rising(measureDial("followUps").map(({ effect }) => -effect.newTopics)),
    ).toBe(true);
  });

  it("more surprises means more unexpected questions, and none at low", () => {
    const surprises = measureDial("surprises").map(
      ({ effect }) => effect.surprises,
    );
    expect(surprises[0]).toBe(0);
    expect(rising(surprises)).toBe(true);
  });

  it("warmth changes the tone only, never what is asked about", () => {
    const [low, medium, high] = measureDial("warmth");
    expect(low.effect).toEqual(medium.effect);
    expect(high.effect).toEqual(medium.effect);
  });
});
