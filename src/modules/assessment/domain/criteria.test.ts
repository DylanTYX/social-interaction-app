import { describe, expect, it } from "vitest";

import { ROUND_TYPES } from "@/modules/rounds/domain/interview-rounds";

import {
  averageCriteria,
  overallScore,
  readCriteria,
  weakestCriterion,
} from "./criteria";
import { findCriterion, rubricFor } from "./rubrics";

describe("rubricFor", () => {
  it.each(ROUND_TYPES)("describes all five levels of every %s part", (type) => {
    const rubric = rubricFor(type);
    expect(rubric.length).toBeGreaterThanOrEqual(4);
    expect(rubric.length).toBeLessThanOrEqual(7);
    expect(new Set(rubric.map(({ key }) => key)).size).toBe(rubric.length);
    for (const { anchors, probe, advice } of rubric) {
      expect(new Set(anchors).size).toBe(5);
      expect(probe).not.toBe("");
      // It finishes the sentence "Next time, ...".
      expect(advice).toMatch(/^[a-z]/);
      expect(advice).not.toMatch(/\.$/);
    }
  });

  it.each(ROUND_TYPES)(
    "never talks to or about the reader in the %s descriptions",
    (type) => {
      // The candidate and the model both read them.
      for (const { anchors } of rubricFor(type)) {
        expect(anchors.join(" ")).not.toMatch(/\b(you|your|they|their)\b/i);
      }
    },
  );

  it("falls back to the behavioural rubric", () => {
    expect(rubricFor(null)).toBe(rubricFor("behavioral"));
  });
});

describe("findCriterion", () => {
  it("finds a part only in the rounds marked on it", () => {
    expect(findCriterion("behavioral", "result")?.label).toBe("Result");
    expect(findCriterion("technical_swe", "result")).toBeNull();
    expect(findCriterion("behavioral", null)).toBeNull();
  });
});

describe("readCriteria", () => {
  it("leaves out a part the answer was not judged on", () => {
    expect(
      readCriteria("behavioral", { criteria: { relevance: 4, result: null } }),
    ).toEqual({ relevance: 4, situation: null, action: null, result: null });
  });

  it("turns an older 0-10 judgement into a level", () => {
    const older = {
      starAnalysis: {
        situation: { quality: 8 },
        task: { quality: 6 },
        action: { quality: 5 },
        result: { quality: 1 },
      },
    };
    expect(readCriteria("behavioral", older)).toEqual({
      relevance: null,
      situation: 3.5,
      action: 2.5,
      result: 1,
    });
  });

  it("does not read an older analysis that was never filled in as all ones", () => {
    const blank = {
      starAnalysis: {
        situation: { quality: 0 },
        task: { quality: 0 },
        action: { quality: 0 },
        result: { quality: 0 },
      },
    };
    expect(Object.values(readCriteria("behavioral", blank))).toEqual([
      null,
      null,
      null,
      null,
    ]);
  });
});

describe("overallScore", () => {
  it("is the mean of the parts that applied", () => {
    expect(overallScore({ a: 5, b: 3, c: null })).toBe(80);
    expect(overallScore({ a: null })).toBeNull();
  });

  it("runs from 20 to 100, so it converts to 1 to 5", () => {
    expect(overallScore({ a: 1, b: 1 })).toBe(20);
    expect(overallScore({ a: 5, b: 5 })).toBe(100);
  });
});

describe("averageCriteria", () => {
  it("averages each part over the answers judged on it, in rubric order", () => {
    const averages = averageCriteria("behavioral", [
      { result: 2, relevance: 4 },
      { result: 3, relevance: null },
    ]);
    expect(averages).toMatchObject([
      { key: "relevance", average: 4, answers: 1 },
      { key: "result", average: 2.5, answers: 2 },
    ]);
  });
});

describe("weakestCriterion", () => {
  it("names the lowest, unless two tie for it", () => {
    expect(weakestCriterion([{ average: 3 }, { average: 2 }])).toEqual({
      average: 2,
    });
    expect(weakestCriterion([{ average: 2 }, { average: 2 }])).toBeNull();
    expect(weakestCriterion([])).toBeNull();
  });
});
