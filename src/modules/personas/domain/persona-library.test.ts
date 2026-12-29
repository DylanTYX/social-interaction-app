import { describe, expect, it } from "vitest";

import { type PersonaConfig, PRESET_PERSONAS } from "./persona-engine";
import {
  createBlankPersonaConfig,
  findEntryMatchingConfig,
  personaConfigEquals,
  type PersonaLibraryEntry,
  sortPersonaLibrary,
} from "./persona-library";

const aisyah = PRESET_PERSONAS["aisyah rahman"];

function entry(
  id: string,
  kind: PersonaLibraryEntry["kind"],
  config: PersonaConfig,
  updatedAt: number,
): PersonaLibraryEntry {
  return { id, kind, config, updatedAt };
}

describe("personaConfigEquals", () => {
  it("is reflexive, and blind to omitted-vs-default optional fields", () => {
    expect(personaConfigEquals(aisyah, { ...aisyah })).toBe(true);
    expect(
      personaConfigEquals(
        { ...aisyah, speakingSpeed: undefined },
        { ...aisyah, speakingSpeed: "medium" },
      ),
    ).toBe(true);
  });

  it("notices a change to a dial, years, traits or voice gender", () => {
    expect(personaConfigEquals(aisyah, { ...aisyah, warmth: "high" })).toBe(
      false,
    );
    expect(
      personaConfigEquals(aisyah, {
        ...aisyah,
        yearsExperience: aisyah.yearsExperience + 1,
      }),
    ).toBe(false);
    expect(
      personaConfigEquals(aisyah, {
        ...aisyah,
        personalityTraits: [...aisyah.personalityTraits, "curious"],
      }),
    ).toBe(false);
    expect(
      personaConfigEquals(aisyah, { ...aisyah, voiceGender: "male" }),
    ).toBe(false);
  });
});

describe("findEntryMatchingConfig", () => {
  it("returns the entry for an untouched config and null after a years edit", () => {
    const library = [entry("a", "preset", aisyah, 1)];
    expect(findEntryMatchingConfig({ ...aisyah }, library)?.id).toBe("a");
    expect(
      findEntryMatchingConfig({ ...aisyah, yearsExperience: 1 }, library),
    ).toBeNull();
  });
});

describe("sortPersonaLibrary", () => {
  it("puts custom personas first (newest first), then presets in seeded order", () => {
    const blank = { ...createBlankPersonaConfig(), name: "x" };
    const sorted = sortPersonaLibrary([
      entry("p2", "preset", aisyah, 2),
      entry("u-old", "user", blank, 10),
      entry("p1", "preset", aisyah, 1),
      entry("u-new", "user", blank, 20),
    ]);
    expect(sorted.map((e) => e.id)).toEqual(["u-new", "u-old", "p1", "p2"]);
  });
});
