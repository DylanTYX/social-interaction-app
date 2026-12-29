import { describe, expect, it } from "vitest";

import {
  changeRoundType,
  createDefaultInterviewLoop,
  createFullDay,
  createSingleRound,
  ROUND_TYPES,
} from "./interview-rounds";
import {
  DEFAULT_QUESTIONS,
  QUESTION_COUNTS,
  questionsForRound,
  withQuestions,
} from "./round-length";

const [round] = createDefaultInterviewLoop("text").rounds;

describe("round length", () => {
  it.each(ROUND_TYPES)("keeps every length offered for a %s round", (type) => {
    for (const questions of QUESTION_COUNTS) {
      expect(
        questionsForRound(withQuestions({ ...round, type }, questions)),
      ).toBe(questions);
    }
  });

  it("keeps the number of questions when the type changes", () => {
    const six = withQuestions(round, 6);
    const coding = changeRoundType(six, "technical_swe");
    expect(questionsForRound(coding)).toBe(6);
    // A coding question takes longer than a spoken one.
    expect(coding.durationMinutes).toBeGreaterThan(six.durationMinutes);
  });

  it("falls back for an older session with no length", () => {
    expect(questionsForRound(undefined)).toBe(DEFAULT_QUESTIONS);
    expect(questionsForRound({ durationMinutes: 0 })).toBe(DEFAULT_QUESTIONS);
  });
});

describe("createFullDay", () => {
  const types = (role: string) =>
    createFullDay(round, role).rounds.map(({ type }) => type);

  it("includes technical rounds only for a software role", () => {
    expect(types("Graduate backend engineer")).toContain("technical_swe");
    expect(types("Marketing manager")).not.toContain("technical_swe");
  });

  it("goes back to a single round of the same length", () => {
    const day = createFullDay(withQuestions(round, 6), "Nurse");
    const single = createSingleRound(day, "behavioral");
    expect(single).toMatchObject({ enabled: false, currentRoundIndex: 0 });
    expect(single.rounds).toHaveLength(1);
    expect(questionsForRound(single.rounds[0])).toBe(6);
  });
});
