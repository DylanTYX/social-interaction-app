import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

import {
  ACCENT_VOICES,
  DEFAULT_VOICE_URI,
  findVoiceByUri,
  ssmlLangForVoice,
} from "@/modules/speech/domain/speech-voices";

import { generatePersonaPrompt, PRESET_PERSONAS } from "./persona-engine";
import { NATIONALITY_POOL } from "./persona-pools";
import {
  describeResolvedVoice,
  describeVoiceBriefly,
  localeForNationality,
  normalizeNationality,
  pickVoiceFrom,
  type ResolvedVoice,
  resolveVoiceForPersona,
} from "./persona-voice";

const ALL_NATIONALITIES = [
  ...NATIONALITY_POOL,
  ...Object.values(PRESET_PERSONAS).map((persona) => persona.nationality),
];

/** Their Azure voices were rejected as unintelligible in English. */
const UNSUPPORTED_NATIONALITIES = ["Japanese", "Vietnamese"];

describe("normalizeNationality", () => {
  it.each([
    ["Chinese", "chinese"],
    ["  CHINESE  ", "chinese"],
    ["chinese", "chinese"],
    ["Français", "francais"],
    ["Chinese-American", "chinese american"],
    ["New   Zealander", "new zealander"],
    ["U.S.A.", "u s a"],
    ["", ""],
  ])("folds %j to %j", (input, expected) => {
    expect(normalizeNationality(input)).toBe(expected);
  });

  it("survives the junk a free-text field actually receives", () => {
    expect(normalizeNationality(null)).toBe("");
    expect(normalizeNationality(undefined)).toBe("");
    expect(normalizeNationality("🇸🇬")).toBe("");
    expect(normalizeNationality("x".repeat(200))).toHaveLength(200);
  });
});

describe("every nationality the app can produce resolves", () => {
  it.each(ALL_NATIONALITIES)("%s resolves to a known voice", (nationality) => {
    const resolved = resolveVoiceForPersona({ nationality });
    expect(findVoiceByUri(resolved.uri)).not.toBeNull();
  });

  it.each(ALL_NATIONALITIES)("%s maps to a locale", (nationality) => {
    expect(localeForNationality(nationality)).not.toBeNull();
  });
});

describe("fallback reasons", () => {
  it("says why an accent is missing, and tells the cases apart", () => {
    for (const nationality of UNSUPPORTED_NATIONALITIES) {
      const resolved = resolveVoiceForPersona({ nationality });
      expect(resolved.reason, nationality).toBe("no-accent-for-nationality");
      expect(resolved.uri).toBe(DEFAULT_VOICE_URI);
    }
    expect(resolveVoiceForPersona({ nationality: "Martian" }).reason).toBe(
      "no-accent-for-nationality",
    );
    expect(resolveVoiceForPersona({ nationality: "" }).reason).toBe(
      "no-nationality",
    );
    expect(
      resolveVoiceForPersona({ nationality: "Indian", accentsEnabled: false })
        .reason,
    ).toBe("accents-off");
  });
});

describe("Brazilian voices", () => {
  it.each([
    ["Brazilian", "female", "pt-BR-LeilaNeural"],
    ["Brazilian", "male", "pt-BR-MacerioMultilingualNeural"],
  ] as const)("%s %s speaks as %s", (nationality, voiceGender, uri) => {
    expect(resolveVoiceForPersona({ nationality, voiceGender }).uri).toBe(uri);
  });
});

describe("coverage", () => {
  it("gives every nationality the randomiser produces an accent", () => {
    for (const nationality of NATIONALITY_POOL) {
      expect(resolveVoiceForPersona({ nationality }).source, nationality).toBe(
        "nationality",
      );
    }
  });

  it("gives every preset an accent", () => {
    for (const preset of Object.values(PRESET_PERSONAS)) {
      expect(
        resolveVoiceForPersona({ nationality: preset.nationality }).source,
        preset.name,
      ).toBe("nationality");
    }
  });

  it("gives every preset the voice gender it was written with", () => {
    for (const preset of Object.values(PRESET_PERSONAS)) {
      expect(preset.voiceGender, preset.name).toMatch(/^(female|male)$/);
      const resolved = resolveVoiceForPersona({
        nationality: preset.nationality,
        voiceGender: preset.voiceGender,
      });
      const voice = ACCENT_VOICES.find((v) => v.uri === resolved.uri);
      expect(voice?.gender, preset.name).toBe(preset.voiceGender);
    }
  });
});

describe("a stated voice gender that cannot be honoured", () => {
  const female = {
    name: "F",
    uri: "xx-XX-FNeural",
    locale: "xx-XX",
    gender: "female" as const,
  };
  const male = {
    name: "M",
    uri: "xx-XX-MNeural",
    locale: "xx-XX",
    gender: "male" as const,
  };

  it("falls back to neutral English rather than the other gender", () => {
    expect(pickVoiceFrom([female], "male")).toEqual({
      fail: "no-voice-for-gender",
    });
    expect(pickVoiceFrom([male], "female")).toEqual({
      fail: "no-voice-for-gender",
    });
  });

  it("still honours a preference the locale can satisfy", () => {
    expect(pickVoiceFrom([female, male], "male")).toEqual({ voice: male });
    expect(pickVoiceFrom([female, male], "female")).toEqual({ voice: female });
  });

  it("takes the first voice when no preference is stated", () => {
    expect(pickVoiceFrom([female, male], "unspecified")).toEqual({
      voice: female,
    });
    expect(pickVoiceFrom([female, male], undefined)).toEqual({ voice: female });
  });

  it("reports an empty locale as having no voice, not as a gender miss", () => {
    expect(pickVoiceFrom([], "male")).toEqual({ fail: "no-voice-for-locale" });
  });

  it("says so in the copy rather than silently swapping", () => {
    expect(
      describeResolvedVoice(
        {
          uri: DEFAULT_VOICE_URI,
          locale: "en-US",
          label: "Aria — American",
          source: "default",
          reason: "no-voice-for-gender",
        },
        "Lars",
        "Swedish",
      ),
    ).toContain("neutral English");
  });
});

describe("the accent table is internally consistent", () => {
  it("declares a locale that matches its own URI", () => {
    for (const voice of ACCENT_VOICES) {
      expect(voice.uri.startsWith(`${voice.locale}-`)).toBe(true);
      expect(voice.locale).toMatch(/^[a-z]{2}-[A-Z]{2}$/);
    }
  });

  it("names only voices listed in the saved Azure catalogue", () => {
    const catalogue = JSON.parse(
      readFileSync(
        "src/modules/speech/testing/azure-voice-catalogue.json",
        "utf8",
      ),
    ) as { voices: Array<{ ShortName: string; Status: string }> };
    const known = new Map(catalogue.voices.map((v) => [v.ShortName, v]));
    for (const voice of ACCENT_VOICES) {
      expect(
        known.get(voice.uri)?.Status,
        `${voice.uri} not in catalogue`,
      ).toBe("GA");
    }
  });
});

describe("resolution", () => {
  it("gives the same voice however the nationality was typed", () => {
    const forms = ["British", "british", "  BRITISH ", "Britain", "UK"];
    const uris = new Set(
      forms.map((f) => resolveVoiceForPersona({ nationality: f }).uri),
    );
    expect(uris.size).toBe(1);
  });

  it("gives different nationalities different voices", () => {
    const british = resolveVoiceForPersona({ nationality: "British" });
    const indian = resolveVoiceForPersona({ nationality: "Indian" });
    const singaporean = resolveVoiceForPersona({ nationality: "Singaporean" });
    expect(new Set([british.uri, indian.uri, singaporean.uri]).size).toBe(3);
    expect(british.source).toBe("nationality");
  });

  it("honours the stated voice gender, and is stable without one", () => {
    expect(
      resolveVoiceForPersona({ nationality: "Indian", voiceGender: "male" })
        .uri,
    ).toBe("en-IN-PrabhatNeural");
    expect(
      resolveVoiceForPersona({ nationality: "Indian", voiceGender: "female" })
        .uri,
    ).toBe("en-IN-NeerjaNeural");
    const a = resolveVoiceForPersona({ nationality: "Indian" }).uri;
    const b = resolveVoiceForPersona({
      nationality: "Indian",
      voiceGender: "unspecified",
    }).uri;
    expect(a).toBe(b);
  });

  it("does not match on substrings", () => {
    expect(resolveVoiceForPersona({ nationality: "Niger" }).source).toBe(
      "default",
    );
    expect(resolveVoiceForPersona({ nationality: "Ind" }).source).toBe(
      "default",
    );
    expect(resolveVoiceForPersona({ nationality: "Irish" }).uri).not.toBe(
      resolveVoiceForPersona({ nationality: "Indian" }).uri,
    );
  });
});

describe("ssmlLangForVoice", () => {
  it("declares the content language, not the voice's locale", () => {
    expect(ssmlLangForVoice("en-GB")).toBe("en-GB");
    expect(ssmlLangForVoice("en-IN")).toBe("en-IN");
    expect(ssmlLangForVoice("zh-CN")).toBe("en-US");
    expect(ssmlLangForVoice("sv-SE")).toBe("en-US");
  });
});

describe("the accent is acoustic only", () => {
  it("keeps nationality out of the interviewer's prompt", () => {
    const prompt = generatePersonaPrompt({
      ...PRESET_PERSONAS["sarah chen"],
      voiceGender: "female",
    });
    expect(prompt).not.toMatch(/accent/i);
    expect(prompt).not.toMatch(/\bvoice\b/i);
    expect(prompt).not.toMatch(/pronunc/i);
  });

  it("is unaffected by voice gender", () => {
    const base = PRESET_PERSONAS["sarah chen"];
    expect(generatePersonaPrompt({ ...base, voiceGender: "male" })).toBe(
      generatePersonaPrompt({ ...base, voiceGender: "female" }),
    );
  });
});

describe("describeResolvedVoice", () => {
  it("names the voice when there is an accent", () => {
    const text = describeResolvedVoice(
      resolveVoiceForPersona({ nationality: "Indian", voiceGender: "female" }),
      "Priya Sharma",
      "Indian",
    );
    expect(text).toContain("Priya Sharma");
    expect(text).toContain("Neerja");
  });

  it("says why there is none, rather than going quiet", () => {
    const text = describeResolvedVoice(
      resolveVoiceForPersona({ nationality: "Martian" }),
      "Zog",
      "Martian",
    );
    expect(text).toContain("Martian");
    expect(text).toContain("neutral English");
  });
});

describe("describeVoiceBriefly", () => {
  const accented: ResolvedVoice = {
    uri: "en-SG-LunaNeural",
    locale: "en-SG",
    label: "Luna — en-SG",
    source: "nationality",
    reason: null,
  };
  const neutral: ResolvedVoice = {
    uri: "en-US-AriaNeural",
    locale: "en-US",
    label: "Aria — en-US",
    source: "default",
    reason: "no-accent-for-nationality",
  };

  it("names the accent and the voice when both resolved", () => {
    expect(describeVoiceBriefly(accented, "Singaporean", "female")).toBe(
      "Singaporean accent · Female",
    );
    expect(describeVoiceBriefly(accented, "Singaporean", "unspecified")).toBe(
      "Singaporean accent",
    );
  });

  it("claims only neutral English on any fallback", () => {
    expect(describeVoiceBriefly(neutral, "Swedish", "female")).toBe(
      "Neutral English",
    );
    expect(
      describeVoiceBriefly(
        { ...neutral, reason: "accents-off" },
        "Swedish",
        undefined,
      ),
    ).toBe("Neutral English");
  });
});
