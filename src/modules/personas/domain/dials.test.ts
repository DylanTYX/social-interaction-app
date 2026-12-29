import { describe, expect, it } from "vitest";

import {
  DIAL_KEYS,
  DIAL_LEVELS,
  DIALS,
  difficultyBand,
  readDials,
  readSpeakingSpeed,
} from "./dials";
import { sampleReply } from "./sample-reply";

describe("readDials", () => {
  it("keeps levels as they are", () => {
    const dials = {
      warmth: "high",
      challenge: "low",
      followUps: "medium",
      surprises: "high",
    };
    expect(readDials(dials)).toEqual(dials);
  });

  it("converts the older 1-10 settings", () => {
    expect(
      readDials({
        strictness: 9,
        pushback: 9,
        warmth: 2,
        probingDepth: 5,
        unpredictability: 8,
      }),
    ).toEqual({
      warmth: "low",
      challenge: "high",
      followUps: "medium",
      surprises: "high",
    });
  });

  it("averages the two older settings that challenge replaced", () => {
    expect(readDials({ strictness: 9, pushback: 5 }).challenge).toBe("medium");
    expect(readDials({ strictness: 2, pushback: 2 }).challenge).toBe("low");
  });

  it.each([undefined, null, "loud", Number.NaN, {}])(
    "falls back to medium for %s",
    (value) => {
      expect(
        readDials({ warmth: value, challenge: value, followUps: value }),
      ).toEqual({
        warmth: "medium",
        challenge: "medium",
        followUps: "medium",
        surprises: "medium",
      });
    },
  );

  it("reads the speaking speed from the older pace", () => {
    expect(readSpeakingSpeed({ pace: 9 })).toBe("high");
    expect(readSpeakingSpeed({ speakingSpeed: "low", pace: 9 })).toBe("low");
    expect(readSpeakingSpeed({})).toBe("medium");
  });
});

it("describes every level of every dial differently", () => {
  for (const key of DIAL_KEYS) {
    expect(new Set(Object.values(DIALS[key].levels)).size).toBe(3);
  }
});

it("bases difficulty on challenge", () => {
  expect(DIAL_LEVELS.map((challenge) => difficultyBand({ challenge }))).toEqual(
    ["gentle", "balanced", "demanding"],
  );
});

it("gives each warmth and challenge pair its own sample reply", () => {
  const replies = DIAL_LEVELS.flatMap((warmth) =>
    DIAL_LEVELS.map((challenge) => sampleReply({ warmth, challenge })),
  );
  expect(new Set(replies).size).toBe(9);
});
