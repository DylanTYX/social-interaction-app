import { describe, expect, it } from "vitest";

import { weightedLevels } from "./weighted-levels";

type Choices = Record<string, number>;

function token(text: string, choices: Choices = {}) {
  return {
    token: text,
    logprob: 0,
    top_logprobs: Object.entries(choices).map(([choice, probability]) => ({
      token: choice,
      logprob: Math.log(probability),
    })),
  };
}

/** `{"criteria":{"action":<level>}}` as the model sends it. */
const reply = (level: ReturnType<typeof token>) => [
  token('{"'),
  token("criteria"),
  token('":{"'),
  token("action"),
  token('":'),
  level,
  token("}}"),
];

describe("weightedLevels", () => {
  it("weighs each level by how likely the model found it", () => {
    const { action } = weightedLevels(
      reply(token("3", { "3": 0.7, "4": 0.2, "2": 0.1 })),
      ["action"],
    );
    expect(action).toBeCloseTo(3.1);
  });

  it("ignores choices that are not levels", () => {
    const { action } = weightedLevels(
      reply(token("4", { "4": 0.6, "9": 0.2, null: 0.2 })),
      ["action"],
    );
    expect(action).toBe(4);
  });

  it("gives nothing when most of the probability is not on a level", () => {
    expect(
      weightedLevels(reply(token("3", { "3": 0.4, null: 0.6 })), ["action"]),
    ).toEqual({});
  });

  it("gives nothing for a part marked null or left out", () => {
    expect(weightedLevels(reply(token("null")), ["action"])).toEqual({});
    expect(weightedLevels(reply(token("3", { "3": 1 })), ["result"])).toEqual(
      {},
    );
  });

  it("does not mistake the same word before the marks for a mark", () => {
    const { action } = weightedLevels(
      [
        token('{"action":'),
        token("1", { "1": 1 }),
        token(","),
        ...reply(token("5", { "5": 1 })),
      ],
      ["action"],
    );
    expect(action).toBe(5);
  });

  it("survives anything that is not a list of tokens", () => {
    for (const value of [undefined, null, "no", {}, [null, 3]]) {
      expect(weightedLevels(value, ["action"])).toEqual({});
    }
  });
});
