import { describe, expect, it } from "vitest";

import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { estimateFollowupDifficulty } from "@/modules/interview/domain/decision-engine";

import {
  generatePersonaPrompt,
  NATIONALITY_IS_BACKGROUND,
  type PersonaConfig,
  PRESET_PERSONAS,
} from "./persona-engine";

function persona(partial: Partial<PersonaConfig> = {}): PersonaConfig {
  return {
    name: "Test Interviewer",
    nationality: "British",
    industry: "Technology",
    seniority: "Engineering Manager",
    communicationStyle: "direct",
    strictness: 5,
    warmth: 5,
    pace: 5,
    pushback: 5,
    yearsExperience: 10,
    personalityTraits: [],
    boundaries: [],
    interestAreas: [],
    ...partial,
  };
}

describe("two personas produce different instructions", () => {
  const aisyah = PRESET_PERSONAS["aisyah rahman"];
  const isabella = PRESET_PERSONAS["isabella rodriguez"];

  it("differs on every one of the four behavioural dials", () => {
    expect(aisyah.strictness).not.toBe(isabella.strictness);
    expect(aisyah.warmth).not.toBe(isabella.warmth);
    expect(aisyah.pace).not.toBe(isabella.pace);
    expect(aisyah.pushback).not.toBe(isabella.pushback);
    expect(aisyah.communicationStyle).not.toBe(isabella.communicationStyle);
  });

  it("produces materially different prompts, not just a different name", () => {
    const a = generatePersonaPrompt(aisyah);
    const b = generatePersonaPrompt(isabella);
    expect(a).not.toBe(b);

    expect(a).toContain("high expectations");
    expect(b).not.toContain("high expectations");
    expect(a).toContain("Pushback: high");
    expect(b).toContain("Pushback: minimal");
  });
});

describe("the dial thresholds", () => {
  it.each([
    [9, "high expectations and won't tolerate mediocrity"],
    [8, "high expectations and won't tolerate mediocrity"],
    [7, "moderate standards"],
    [5, "moderate standards"],
    [4, "flexible and understanding"],
    [1, "flexible and understanding"],
  ])("strictness %i reads as %s", (strictness, expected) => {
    const prompt = generatePersonaPrompt(
      persona({ strictness: strictness as PersonaConfig["strictness"] }),
    );
    expect(prompt).toContain(expected);
  });

  it("separates strictness 5 from 7 within one descriptive band", () => {
    const five = generatePersonaPrompt(persona({ strictness: 5 }));
    const seven = generatePersonaPrompt(persona({ strictness: 7 }));

    expect(five).not.toBe(seven);
    expect(five).toContain("at least 3 concrete specifics");
    expect(seven).toContain("at least 4 concrete specifics");
    expect(five).toContain("moderate standards");
    expect(seven).toContain("moderate standards");
  });

  it("gives each pace setting its own word budget", () => {
    const budgets = Array.from(
      { length: 10 },
      (_, i) =>
        generatePersonaPrompt(persona({ pace: (i + 1) as never })).match(
          /question to at most (\d+) words/,
        )?.[1],
    );
    expect(new Set(budgets).size).toBe(10);
    expect(budgets[0]).toBe("61");
    expect(budgets[9]).toBe("16");
  });

  it("scales how many claims pushback contests", () => {
    const contested = (pushback: number) =>
      generatePersonaPrompt(persona({ pushback: pushback as never }));
    expect(contested(2)).toContain("do not contest a claim");
    expect(contested(5)).toContain("one claim of theirs");
    expect(contested(9)).toContain("Name two claims");
  });

  it.each([
    [9, "Pushback: high"],
    [6, "Pushback: moderate"],
    [4, "Pushback: light"],
    [1, "Pushback: minimal"],
  ])("pushback %i reads as %s", (pushback, expected) => {
    const prompt = generatePersonaPrompt(
      persona({ pushback: pushback as PersonaConfig["pushback"] }),
    );
    expect(prompt).toContain(expected);
  });

  it.each([
    [9, "Pace: fast and assertive"],
    [6, "Pace: brisk"],
    [4, "Pace: balanced"],
    [1, "Pace: deliberate and patient"],
  ])("pace %i reads as %s", (pace, expected) => {
    const prompt = generatePersonaPrompt(
      persona({ pace: pace as PersonaConfig["pace"] }),
    );
    expect(prompt).toContain(expected);
  });

  it("defaults a missing pace or pushback to the neutral middle", () => {
    const prompt = generatePersonaPrompt(
      persona({ pace: undefined, pushback: undefined }),
    );
    expect(prompt).toContain("Pace: balanced");
    expect(prompt).toContain("Pushback: light");
  });
});

describe("nationality is background, not behaviour", () => {
  it("carries the guard in every generated prompt", () => {
    expect(generatePersonaPrompt(persona())).toContain(
      NATIONALITY_IS_BACKGROUND,
    );
  });

  it("changes nothing behavioural when only the nationality changes", () => {
    const a = generatePersonaPrompt(persona({ nationality: "Korean" }));
    const b = generatePersonaPrompt(persona({ nationality: "Brazilian" }));

    expect(a).not.toBe(b);
    expect(a.replace("Korean", "Brazilian")).toBe(b);
  });
});

describe("strictness and warmth reach the decision engine, not just the prompt", () => {
  const analysis = makeAnalysis({ overallScore: 70 });

  it("is monotonic in strictness", () => {
    const low = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 1,
      warmth: 5,
    });
    const high = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 10,
      warmth: 5,
    });
    expect(high).toBeGreaterThan(low);
  });

  it("is inversely monotonic in warmth", () => {
    const cold = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 5,
      warmth: 1,
    });
    const warm = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 5,
      warmth: 10,
    });
    expect(cold).toBeGreaterThan(warm);
  });

  it("separates two presets on the same answer", () => {
    const aisyah = PRESET_PERSONAS["aisyah rahman"];
    const isabella = PRESET_PERSONAS["isabella rodriguez"];

    const strict = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: aisyah.strictness,
      warmth: aisyah.warmth,
    });
    const warm = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: isabella.strictness,
      warmth: isabella.warmth,
    });
    expect(strict).toBeGreaterThan(warm);
  });

  it("stays inside the 1-10 band at both extremes", () => {
    const max = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 10,
      warmth: 1,
    });
    const min = estimateFollowupDifficulty(analysis, {
      personaName: "Test Interviewer",
      strictness: 1,
      warmth: 10,
    });
    expect(max).toBeLessThanOrEqual(10);
    expect(min).toBeGreaterThanOrEqual(1);
  });
});
