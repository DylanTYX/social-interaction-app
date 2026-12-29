import { describe, expect, it } from "vitest";

import {
  DRILL_CATEGORIES,
  drillCategoryForRoundType,
  DRILL_QUESTIONS,
  getCategoryMeta,
  isDrillCategory,
} from "@/modules/question-bank";
import { TILE_COLOR_NAMES, tileColorForKey } from "@/shared/lib/tile-colors";

import {
  changeRoundType,
  type InterviewRoundConfig,
  ROUND_TYPES,
  roundTypeInText,
} from "./interview-rounds";
import {
  isTechnicalRound,
  ROUND_TYPE_SPECS,
  supportsCodeEditor,
} from "./round-types";

describe("the round-type registry", () => {
  it("describes every round type completely", () => {
    for (const type of ROUND_TYPES) {
      const spec = ROUND_TYPE_SPECS[type];
      expect(spec, type).toBeDefined();
      expect(spec.label.length, type).toBeGreaterThan(0);
      expect(spec.hint.length, type).toBeGreaterThan(0);
      expect(spec.defaults.focus.length, type).toBeGreaterThan(0);
    }
  });

  it("gives a code-capable type a default language, and others none", () => {
    for (const type of ROUND_TYPES) {
      const spec = ROUND_TYPE_SPECS[type];
      if (spec.supports.codeEditor) {
        expect(spec.defaults.language, type).toBeDefined();
      } else {
        expect(spec.defaults.language, type).toBeUndefined();
      }
    }
  });

  it("splits technical from behavioural exactly as the old predicates did", () => {
    expect(isTechnicalRound("technical_swe")).toBe(true);
    expect(isTechnicalRound("system_design")).toBe(true);
    expect(isTechnicalRound("cs_fundamentals")).toBe(true);
    expect(isTechnicalRound("behavioral")).toBe(false);
    expect(isTechnicalRound("screening")).toBe(false);
    expect(isTechnicalRound("hr")).toBe(false);
    expect(isTechnicalRound(undefined)).toBe(false);
  });

  it("offers a code editor to exactly one round type", () => {
    const codeTypes = ROUND_TYPES.filter((type) => supportsCodeEditor(type));
    expect(codeTypes).toEqual(["technical_swe"]);
  });
});

describe("changeRoundType", () => {
  const base: InterviewRoundConfig = {
    id: "r1",
    title: "Behavioural",
    type: "behavioral",
    durationMinutes: 12,
    practiceMode: "text",
    focus: ROUND_TYPE_SPECS.behavioral.defaults.focus,
  };

  it("takes on the new type's title and focus", () => {
    expect(changeRoundType(base, "system_design")).toMatchObject({
      id: "r1",
      type: "system_design",
      title: "System design",
      focus: ROUND_TYPE_SPECS.system_design.defaults.focus,
    });
  });
});

describe("roundTypeInText", () => {
  it("lower-cases a label inside a sentence, except an abbreviation", () => {
    expect(ROUND_TYPES.map(roundTypeInText)).toEqual([
      "behavioural",
      "coding",
      "system design",
      "CS fundamentals",
      "screening call",
      "HR",
    ]);
  });
});

describe("drill coverage", () => {
  it("has questions for every round type", () => {
    for (const type of ROUND_TYPES) {
      const categories = DRILL_CATEGORIES.filter((c) => c.roundType === type);
      expect(
        categories.length,
        `no drill category for ${type}`,
      ).toBeGreaterThan(0);

      const questions = DRILL_QUESTIONS.filter((q) =>
        categories.some((c) => c.id === q.category),
      );
      expect(
        questions.length,
        `no drill questions for ${type}`,
      ).toBeGreaterThan(0);
    }
  });
});

describe("drill topics", () => {
  it.each(ROUND_TYPES)("a %s report links to a drill of that type", (type) => {
    const topic = drillCategoryForRoundType(type);
    expect(getCategoryMeta(topic).roundType).toBe(type);
  });

  it("rejects a made-up topic in the address", () => {
    expect(isDrillCategory(DRILL_CATEGORIES[0].id)).toBe(true);
    expect(isDrillCategory("nonsense")).toBe(false);
    expect(isDrillCategory(null)).toBe(false);
  });
});

describe("round type identity", () => {
  it("gives every round type an icon and an accent", () => {
    // The setup page crashes if either lookup is missing.
    for (const type of ROUND_TYPES) {
      const spec = ROUND_TYPE_SPECS[type];
      expect(spec.icon, `no icon for ${type}`).toBeTruthy();
      expect(TILE_COLOR_NAMES, `bad accent for ${type}`).toContain(spec.accent);
    }
  });
});

describe("tileColorForKey", () => {
  it("is stable for a name, so a persona keeps its colour when the library re-sorts", () => {
    expect(tileColorForKey("Sarah Chen")).toBe(tileColorForKey("Sarah Chen"));
    expect(TILE_COLOR_NAMES).toContain(tileColorForKey("Sarah Chen"));
  });

  it("handles an empty name rather than indexing out of range", () => {
    expect(TILE_COLOR_NAMES).toContain(tileColorForKey(""));
  });
});
