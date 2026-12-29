import { describe, expect, it } from "vitest";

import { difficultyBand } from "@/modules/personas/domain/dials";
import {
  changeRoundType,
  createDefaultInterviewLoop,
} from "@/modules/rounds/domain/interview-rounds";
import {
  QUESTION_COUNTS,
  questionsForRound,
} from "@/modules/rounds/domain/round-length";

import {
  levelDefaults,
  matchesLevel,
  PRACTICE_LEVEL_SPECS,
  PRACTICE_LEVELS,
  setLoopQuestions,
} from "./practice-level";
import { createDefaultInterviewSetup, normalizeSetup } from "./setup-config";

describe("practice levels", () => {
  it("get harder from guided to tough", () => {
    expect(
      PRACTICE_LEVELS.map((level) =>
        difficultyBand(PRACTICE_LEVEL_SPECS[level].interviewer),
      ),
    ).toEqual(["gentle", "balanced", "demanding"]);
  });

  it("give tips during the interview to beginners only", () => {
    expect(
      PRACTICE_LEVELS.map((level) => PRACTICE_LEVEL_SPECS[level].tips),
    ).toEqual([true, false, false]);
  });

  it.each(PRACTICE_LEVELS)(
    "%s sets a length the setup page offers",
    (level) => {
      const { interviewLoop } = levelDefaults(
        level,
        createDefaultInterviewLoop("text"),
      );
      expect(QUESTION_COUNTS).toContain(
        questionsForRound(interviewLoop.rounds[0]),
      );
    },
  );
});

describe("matchesLevel", () => {
  const defaults = levelDefaults("guided", createDefaultInterviewLoop("text"));

  it.each(PRACTICE_LEVELS)("holds for %s as it is first filled in", (level) => {
    const filledIn = levelDefaults(level, createDefaultInterviewLoop("text"));
    expect(matchesLevel(level, filledIn)).toBe(true);
  });

  it("notices a change to the interviewer, the length or the tips", () => {
    const { personaConfig, interviewLoop } = defaults;
    const changes = [
      { personaConfig: { ...personaConfig, challenge: "high" as const } },
      { interviewLoop: setLoopQuestions(interviewLoop, 12) },
      { liveCoachingEnabled: false },
    ];
    for (const change of changes) {
      expect(matchesLevel("guided", { ...defaults, ...change })).toBe(false);
    }
  });

  it("ignores the kind of interview, which a level does not set", () => {
    const { interviewLoop } = defaults;
    const coding = {
      ...interviewLoop,
      rounds: [changeRoundType(interviewLoop.rounds[0], "technical_swe")],
    };
    expect(matchesLevel("guided", { ...defaults, interviewLoop: coding })).toBe(
      true,
    );
  });
});

describe("the default setup", () => {
  it("starts at guided", () => {
    const setup = createDefaultInterviewSetup();
    expect(setup.level).toBe("guided");
    expect(matchesLevel("guided", setup)).toBe(true);
  });

  it("shows no level for a draft saved before levels existed", () => {
    const older = { ...createDefaultInterviewSetup(), level: undefined };
    expect(normalizeSetup(older).level).toBeUndefined();
  });
});
