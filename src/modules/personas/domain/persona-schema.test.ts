import { describe, expect, it } from "vitest";

import { parsePersonaConfig, readStoredPersona } from "./persona-schema";

const MINIMAL = {
  name: "Alex Chen",
  nationality: "Singaporean",
  industry: "Technology",
  seniority: "Senior Engineering Manager",
};

describe("parsePersonaConfig", () => {
  it("rejects anything that is not an object", () => {
    expect(parsePersonaConfig(null)).toBeNull();
    expect(parsePersonaConfig(undefined)).toBeNull();
    expect(parsePersonaConfig("persona")).toBeNull();
    expect(parsePersonaConfig(42)).toBeNull();
  });

  it("requires the four fields that have no sensible default", () => {
    for (const key of Object.keys(MINIMAL)) {
      const partial = { ...MINIMAL, [key]: "" };
      expect(parsePersonaConfig(partial)).toBeNull();
    }
  });

  it("fills every remaining field with a default", () => {
    const config = parsePersonaConfig(MINIMAL);

    expect(config).not.toBeNull();
    expect(config!.warmth).toBe("medium");
    expect(config!.challenge).toBe("medium");
    expect(config!.yearsExperience).toBe(0);
    expect(config!.personalityTraits).toEqual([]);
    expect(config!.boundaries).toEqual([]);
    expect(config!.interestAreas).toEqual([]);
  });

  it("replaces a level it does not know instead of trusting it", () => {
    const config = parsePersonaConfig({ ...MINIMAL, warmth: "scorching" });
    expect(config!.warmth).toBe("medium");
  });

  it("drops non-string entries from list fields", () => {
    const config = parsePersonaConfig({
      ...MINIMAL,
      personalityTraits: ["analytical", 7, null, "impatient"],
      boundaries: "not an array",
    });

    expect(config!.personalityTraits).toEqual(["analytical", "impatient"]);
    expect(config!.boundaries).toEqual([]);
  });

  it("trims whitespace on the required fields", () => {
    const config = parsePersonaConfig({ ...MINIMAL, name: "  Alex Chen  " });
    expect(config!.name).toBe("Alex Chen");
  });
});

describe("blank persona round trip", () => {
  it("survives parsePersonaConfig with every field intact once identity is filled", async () => {
    const { createBlankPersonaConfig, personaIdentityComplete } =
      await import("./persona-library");
    const blank = createBlankPersonaConfig();
    expect(personaIdentityComplete(blank)).toBe(false);
    expect(parsePersonaConfig(blank)).toBeNull();

    const filled = {
      ...blank,
      name: "Ada Lovelace",
      nationality: "British",
      industry: "Computing",
      seniority: "Principal Engineer",
      voiceGender: "female" as const,
      followUps: "high" as const,
      surprises: "medium" as const,
    };
    expect(personaIdentityComplete(filled)).toBe(true);
    expect(parsePersonaConfig(filled)).toEqual(filled);
  });
});

it("brings an interviewer stored with 1-10 dials up to date", () => {
  const stored = {
    ...MINIMAL,
    communicationStyle: "direct",
    questioningStyle: "stress",
    strictness: 9,
    warmth: 2,
    pace: 9,
    pushback: 9,
    probingDepth: 2,
    unpredictability: 9,
    yearsExperience: 14,
    personalityTraits: ["candid"],
    boundaries: [],
    interestAreas: [],
  };
  expect(readStoredPersona(stored as never)).toEqual({
    ...MINIMAL,
    warmth: "low",
    challenge: "high",
    followUps: "low",
    surprises: "high",
    speakingSpeed: "high",
    voiceGender: undefined,
    yearsExperience: 14,
    personalityTraits: ["candid"],
    boundaries: [],
    interestAreas: [],
  });
});
