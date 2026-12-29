import { describe, expect, it } from "vitest";

import { findCriterion, rubricFor } from "@/modules/assessment/domain/rubrics";
import {
  type InterviewRoundType,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import { UNTRUSTED_ANSWER_RULE } from "@/shared/llm/untrusted-content";

import {
  buildCoachSystemPrompt,
  buildCoachUserPrompt,
  COACH_FALLBACK_ROUND_TYPE,
} from "./coach-prompt";
import { MAX_TIPS, parseCoachResult } from "./coach-result";
import { COACH_RUBRICS } from "./coach-rubric";

describe("buildCoachSystemPrompt", () => {
  it("produces a distinct prompt for every round type", () => {
    const prompts = ROUND_TYPES.map((type) => buildCoachSystemPrompt(type));

    expect(new Set(prompts).size).toBe(ROUND_TYPES.length);
  });

  it.each(ROUND_TYPES)(
    "tells the model the exact criteria the %s round is scored on",
    (type: InterviewRoundType) => {
      const prompt = buildCoachSystemPrompt(type).toLowerCase();

      for (const { label } of rubricFor(type)) {
        expect(prompt).toContain(label.toLowerCase());
      }
    },
  );

  it.each(ROUND_TYPES)(
    "carries the %s round's own shape and failure modes",
    (type: InterviewRoundType) => {
      const prompt = buildCoachSystemPrompt(type);
      const rubric = COACH_RUBRICS[type];

      expect(prompt).toContain(rubric.shape);
      expect(prompt).toContain(rubric.exemplar);
      for (const signal of rubric.signals) {
        expect(prompt).toContain(signal);
      }
      for (const mode of rubric.failureModes) {
        expect(prompt).toContain(mode);
      }
    },
  );

  it("falls back to the behavioural rubric for an unknown round type", () => {
    const prompt = buildCoachSystemPrompt(undefined);

    expect(prompt).toContain("Situation, Task, Action, Result");
    expect(prompt).toBe(buildCoachSystemPrompt(COACH_FALLBACK_ROUND_TYPE));
  });

  describe("answer mode", () => {
    it("says nothing extra for a typed answer, which is the default", () => {
      expect(buildCoachSystemPrompt("behavioral")).toBe(
        buildCoachSystemPrompt("behavioral", "text"),
      );
    });

    it("tells the model a spoken answer is a transcript, not sloppy writing", () => {
      const prompt = buildCoachSystemPrompt("behavioral", "speech");

      expect(prompt).toMatch(/transcript/i);
      expect(prompt).toMatch(/punctuation/i);
      expect(prompt).toMatch(/never spend a tip on them/i);
    });

    it("keeps a code rewrite as code", () => {
      const prompt = buildCoachSystemPrompt("technical_swe", "code");

      expect(prompt).toMatch(/rewrite must stay code/i);
      expect(prompt).toMatch(/fenced/i);
    });

    it("keeps the round rubric in every mode", () => {
      for (const mode of ["text", "speech", "code"] as const) {
        const prompt = buildCoachSystemPrompt("system_design", mode);
        expect(prompt).toContain(COACH_RUBRICS.system_design.shape);
      }
    });
  });

  it("forbids inventing specifics in the rewrite in checkable terms", () => {
    const prompt = buildCoachSystemPrompt("behavioral");

    expect(prompt).toMatch(/every number, name, date and outcome/i);
    expect(prompt).toMatch(/no number/i);
  });
});

describe("COACH_RUBRICS", () => {
  it.each(ROUND_TYPES)("gives %s substantive guidance", (type) => {
    const rubric = COACH_RUBRICS[type];

    expect(rubric.shape.length).toBeGreaterThan(40);
    expect(rubric.exemplar.length).toBeGreaterThan(40);

    // At least one signal and one failure mode per scored criterion.
    const criteria = rubricFor(type).length;
    expect(rubric.signals.length).toBeGreaterThanOrEqual(Math.min(criteria, 4));
    expect(rubric.failureModes.length).toBeGreaterThanOrEqual(
      Math.min(criteria, 4),
    );

    for (const line of [...rubric.signals, ...rubric.failureModes]) {
      expect(line.trim().length).toBeGreaterThan(20);
    }
  });

  it("does not reuse the same guidance for two round types", () => {
    const shapes = ROUND_TYPES.map((type) => COACH_RUBRICS[type].shape);

    expect(new Set(shapes).size).toBe(ROUND_TYPES.length);
  });
});

describe("buildCoachUserPrompt", () => {
  it("keeps the question and the answer in labelled sections", () => {
    const prompt = buildCoachUserPrompt("Why this role?", "Because I like it.");

    expect(prompt).toContain("<<<BEGIN QUESTION>>>\nWhy this role?");
    expect(prompt).toContain(
      "<<<BEGIN CANDIDATE ANSWER>>>\nBecause I like it.\n<<<END",
    );
    expect(buildCoachSystemPrompt("screening")).toContain(
      UNTRUSTED_ANSWER_RULE,
    );
  });

  it("asks for a tip on the part being practised, and only then", () => {
    const result = findCriterion("behavioral", "result");
    const practising = buildCoachUserPrompt("Q", "A", result);

    expect(practising).toContain("practising one part of the answer: Result");
    expect(practising).toContain(result?.anchors[4]);
    expect(buildCoachUserPrompt("Q", "A")).not.toContain("practising");
  });
});

describe("parseCoachResult", () => {
  const full = {
    suggestedAnswer: "A strong answer.",
    rewrite: "Your answer, tightened.",
    tips: ["Add a number", "Name the result"],
  };

  it("passes a well-formed payload through untouched", () => {
    const parsed = parseCoachResult(JSON.stringify(full));

    expect(parsed.result).toEqual(full);
    expect(parsed.omittedFields).toEqual([]);
    expect(parsed.repaired).toBe(false);
    expect(parsed.contractWarnings).toEqual([]);
  });

  it("records what the model omitted before the defaults hide it", () => {
    const parsed = parseCoachResult(JSON.stringify({ rewrite: "Tightened." }));

    expect(parsed.omittedFields).toContain("suggestedAnswer");
    expect(parsed.omittedFields).toContain("tips");
    expect(parsed.omittedFields).not.toContain("rewrite");
    expect(parsed.result.suggestedAnswer).toBe("");
  });

  it("treats a whitespace-only field as omitted, not as present", () => {
    const parsed = parseCoachResult(
      JSON.stringify({ ...full, suggestedAnswer: "   " }),
    );

    expect(parsed.omittedFields).toContain("suggestedAnswer");
  });

  it("drops non-string tips and caps the rest", () => {
    const parsed = parseCoachResult(
      JSON.stringify({
        ...full,
        tips: ["one", 2, "three", null, "four", "five", "six"],
      }),
    );

    expect(parsed.result.tips).toEqual(["one", "three", "four", "five"]);
    expect(parsed.result.tips).toHaveLength(MAX_TIPS);
  });

  it("flags a tip count outside the range the prompt asked for", () => {
    const parsed = parseCoachResult(
      JSON.stringify({ ...full, tips: ["only one"] }),
    );

    expect(parsed.contractWarnings.join(" ")).toMatch(/tips count 1/);
  });

  it("flags tips that run past the length the prompt asked for", () => {
    const parsed = parseCoachResult(
      JSON.stringify({
        ...full,
        tips: [
          "this tip runs on well past the twelve word ceiling the prompt asked it to respect",
          "short one",
        ],
      }),
    );

    expect(parsed.contractWarnings.join(" ")).toMatch(/1 tip\(s\) over/);
  });

  it("recovers a repaired payload and says that it repaired it", () => {
    const parsed = parseCoachResult(
      '{"suggestedAnswer": "A.", "rewrite": "B.", "tips": ["one", "two",]}',
    );

    expect(parsed.repaired).toBe(true);
    expect(parsed.result.rewrite).toBe("B.");
  });

  it("unwraps a fenced code block", () => {
    const parsed = parseCoachResult(
      "```json\n" + JSON.stringify(full) + "\n```",
    );

    expect(parsed.result).toEqual(full);
  });
});
