import { describe, expect, it } from "vitest";

import {
  applyCoverage,
  COMPETENCIES,
  cosineSimilarity,
  COVERAGE_THRESHOLD,
  emptyCoverage,
  parseCoverage,
  uncoveredCompetencies,
} from "./competencies";

describe("taxonomy", () => {
  it("has unique ids", () => {
    const ids = COMPETENCIES.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it("phrases every probe as a question-like sentence", () => {
    // Probes are matched to questions by similarity, so they must read like
    // questions.
    for (const competency of COMPETENCIES) {
      expect(competency.probe.length).toBeGreaterThan(40);
      expect(competency.probe).toMatch(/[?.]$/);
    }
  });
});

describe("cosineSimilarity", () => {
  it("is 1 for identical vectors and 0 for orthogonal ones", () => {
    expect(cosineSimilarity([1, 0, 0], [1, 0, 0])).toBeCloseTo(1);
    expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
  });

  it("ignores magnitude", () => {
    expect(cosineSimilarity([1, 1], [10, 10])).toBeCloseTo(1);
  });

  it("returns 0 for mismatched or empty vectors", () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2])).toBe(0);
    expect(cosineSimilarity([], [])).toBe(0);
    expect(cosineSimilarity([0, 0], [0, 0])).toBe(0);
  });
});

describe("applyCoverage", () => {
  it("marks a competency covered above the threshold", () => {
    const next = applyCoverage(emptyCoverage(), [
      { id: "conflict", similarity: COVERAGE_THRESHOLD + 0.1 },
    ]);
    expect(next.covered.conflict).toBeCloseTo(COVERAGE_THRESHOLD + 0.1);
  });

  it("leaves a weak match uncovered", () => {
    const next = applyCoverage(emptyCoverage(), [
      { id: "conflict", similarity: COVERAGE_THRESHOLD - 0.01 },
    ]);
    expect(next.covered).toEqual({});
  });

  it("keeps the best score seen for a competency", () => {
    let coverage = applyCoverage(emptyCoverage(), [
      { id: "failure", similarity: 0.6 },
    ]);
    coverage = applyCoverage(coverage, [{ id: "failure", similarity: 0.5 }]);
    expect(coverage.covered.failure).toBeCloseTo(0.6);

    coverage = applyCoverage(coverage, [{ id: "failure", similarity: 0.8 }]);
    expect(coverage.covered.failure).toBeCloseTo(0.8);
  });

  it("ignores unknown competency ids", () => {
    const next = applyCoverage(emptyCoverage(), [
      { id: "not-a-competency", similarity: 0.99 },
    ]);
    expect(next.covered).toEqual({});
  });

  it("does not mutate the input", () => {
    const before = emptyCoverage();
    applyCoverage(before, [{ id: "ownership", similarity: 0.9 }]);
    expect(before.covered).toEqual({});
  });
});

describe("parseCoverage", () => {
  it("survives anything previously stored", () => {
    expect(parseCoverage(null).covered).toEqual({});
    expect(parseCoverage(undefined).covered).toEqual({});
    expect(parseCoverage("nonsense").covered).toEqual({});
    expect(parseCoverage({}).covered).toEqual({});
    expect(parseCoverage({ covered: "no" }).covered).toEqual({});
  });

  it("drops ids that are no longer in the taxonomy", () => {
    // A stored session can name a competency that was since removed.
    const parsed = parseCoverage({
      covered: { conflict: 0.7, retired_competency: 0.9 },
    });
    expect(parsed.covered).toEqual({ conflict: 0.7 });
  });

  it("drops non-numeric scores", () => {
    const parsed = parseCoverage({ covered: { conflict: "high" } });
    expect(parsed.covered).toEqual({});
  });
});

describe("uncoveredCompetencies", () => {
  it("reports everything uncovered initially", () => {
    expect(uncoveredCompetencies(emptyCoverage())).toHaveLength(
      COMPETENCIES.length,
    );
  });

  it("tracks partial coverage", () => {
    const coverage = applyCoverage(emptyCoverage(), [
      { id: COMPETENCIES[0].id, similarity: 0.9 },
      { id: COMPETENCIES[1].id, similarity: 0.9 },
    ]);

    expect(uncoveredCompetencies(coverage)).toHaveLength(
      COMPETENCIES.length - 2,
    );
  });
});
