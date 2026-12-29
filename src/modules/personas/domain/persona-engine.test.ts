import { describe, expect, it } from "vitest";

import { DIAL_KEYS } from "./dials";
import {
  generatePersonaPrompt,
  NATIONALITY_IS_BACKGROUND,
  PRESET_PERSONAS,
} from "./persona-engine";

const persona = {
  ...PRESET_PERSONAS["sarah chen"],
  name: "Test Interviewer",
};

describe("generatePersonaPrompt", () => {
  it("carries the nationality guard for every preset", () => {
    for (const preset of Object.values(PRESET_PERSONAS)) {
      expect(generatePersonaPrompt(preset)).toContain(
        NATIONALITY_IS_BACKGROUND,
      );
    }
  });

  it("changes nothing else when only the nationality changes", () => {
    const a = generatePersonaPrompt({ ...persona, nationality: "Korean" });
    const b = generatePersonaPrompt({ ...persona, nationality: "Brazilian" });
    expect(a).not.toBe(b);
    expect(a.replace("Korean", "Brazilian")).toBe(b);
  });

  it("leaves the dials out, because the private note carries them", () => {
    const [a, b] = (["low", "high"] as const).map((level) =>
      generatePersonaPrompt({
        ...persona,
        warmth: level,
        challenge: level,
        followUps: level,
        surprises: level,
      }),
    );
    expect(a).toBe(b);
  });

  it("omits empty lists", () => {
    const prompt = generatePersonaPrompt({
      ...persona,
      personalityTraits: [],
      boundaries: [],
      interestAreas: [],
    });
    expect(prompt.split("\n")).toHaveLength(2);
  });
});

describe("the presets", () => {
  it("differ from each other in how they interview", () => {
    const presets = Object.values(PRESET_PERSONAS);
    const dials = presets.map((p) => DIAL_KEYS.map((key) => p[key]).join());
    expect(new Set(dials).size).toBe(presets.length);
  });
});
