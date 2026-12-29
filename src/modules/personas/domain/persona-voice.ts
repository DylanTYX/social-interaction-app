import {
  ACCENT_VOICES,
  DEFAULT_VOICE_URI,
  resolveKnownVoice,
  type SpeechVoiceOption,
  warmVoiceStyle,
} from "@/modules/speech/domain/speech-voices";

import type { DialLevel } from "./dials";
import type { PersonaConfig, PersonaVoiceGender } from "./persona-engine";

type VoiceResolutionSource = "nationality" | "default";

/** Why the neutral default voice is used; null when an accent resolved. */
type VoiceFallbackReason =
  | "accents-off"
  | "no-nationality"
  | "no-accent-for-nationality"
  | "no-voice-for-locale"
  | "no-voice-for-gender"
  | null;

export interface ResolvedVoice {
  /** Azure `speechSynthesisVoiceName`. */
  uri: string;
  locale: string;
  /** Human-readable voice label, for the setup screen. */
  label: string;
  source: VoiceResolutionSource;
  reason: VoiceFallbackReason;
}

/** Folds free-text nationality into a lookup key. */
export function normalizeNationality(raw: string | null | undefined): string {
  return (raw ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

const NATIONALITY_LOCALES: Readonly<Record<string, string>> = {
  american: "en-US",
  america: "en-US",
  usa: "en-US",
  us: "en-US",
  "united states": "en-US",
  "united states of america": "en-US",

  british: "en-GB",
  britain: "en-GB",
  "great britain": "en-GB",
  uk: "en-GB",
  "united kingdom": "en-GB",
  english: "en-GB",
  england: "en-GB",
  scottish: "en-GB",
  scotland: "en-GB",
  welsh: "en-GB",
  wales: "en-GB",

  irish: "en-IE",
  ireland: "en-IE",
  indian: "en-IN",
  india: "en-IN",
  singaporean: "en-SG",
  singapore: "en-SG",
  australian: "en-AU",
  australia: "en-AU",
  aussie: "en-AU",
  canadian: "en-CA",
  canada: "en-CA",
  "new zealander": "en-NZ",
  "new zealand": "en-NZ",
  kiwi: "en-NZ",
  "south african": "en-ZA",
  "south africa": "en-ZA",
  nigerian: "en-NG",
  nigeria: "en-NG",
  kenyan: "en-KE",
  kenya: "en-KE",
  tanzanian: "en-TZ",
  tanzania: "en-TZ",
  filipino: "en-PH",
  filipina: "en-PH",
  philippine: "en-PH",
  philippines: "en-PH",
  "the philippines": "en-PH",
  "hong konger": "en-HK",
  "hong kong": "en-HK",
  hongkonger: "en-HK",

  chinese: "zh-CN",
  china: "zh-CN",
  prc: "zh-CN",
  "peoples republic of china": "zh-CN",
  korean: "ko-KR",
  korea: "ko-KR",
  "south korean": "ko-KR",
  "south korea": "ko-KR",
  swedish: "sv-SE",
  sweden: "sv-SE",
  spanish: "es-ES",
  spain: "es-ES",
  mexican: "es-MX",
  mexico: "es-MX",
  french: "fr-FR",
  france: "fr-FR",
  german: "de-DE",
  germany: "de-DE",
  italian: "it-IT",
  italy: "it-IT",
  brazilian: "pt-BR",
  brazil: "pt-BR",
  brasil: "pt-BR",
  danish: "da-DK",
  denmark: "da-DK",
  indonesian: "id-ID",
  indonesia: "id-ID",
};

export function localeForNationality(
  nationality: string | null | undefined,
): string | null {
  return NATIONALITY_LOCALES[normalizeNationality(nationality)] ?? null;
}

export function pickVoiceFrom(
  candidates: readonly SpeechVoiceOption[],
  gender: PersonaVoiceGender | undefined,
): { voice: SpeechVoiceOption } | { fail: VoiceFallbackReason } {
  if (candidates.length === 0) return { fail: "no-voice-for-locale" };

  if (gender && gender !== "unspecified") {
    const match = candidates.find((voice) => voice.gender === gender);
    // Losing the accent is better than speaking in the wrong gender.
    return match ? { voice: match } : { fail: "no-voice-for-gender" };
  }

  return { voice: candidates[0] };
}

function fallback(reason: VoiceFallbackReason): ResolvedVoice {
  const voice = resolveKnownVoice(DEFAULT_VOICE_URI);
  return {
    uri: voice.uri,
    locale: voice.locale,
    label: voice.name,
    source: "default",
    reason,
  };
}

export function resolveVoiceForPersona(input: {
  nationality: string | null | undefined;
  voiceGender?: PersonaVoiceGender;
  /** Defaults to true. */
  accentsEnabled?: boolean;
}): ResolvedVoice {
  if (input.accentsEnabled === false) return fallback("accents-off");

  if (!normalizeNationality(input.nationality)) {
    return fallback("no-nationality");
  }

  const locale = localeForNationality(input.nationality);
  if (!locale) return fallback("no-accent-for-nationality");

  const picked = pickVoiceFrom(
    ACCENT_VOICES.filter((voice) => voice.locale === locale),
    input.voiceGender,
  );
  if ("fail" in picked) return fallback(picked.fail);

  return {
    uri: picked.voice.uri,
    locale: picked.voice.locale,
    label: picked.voice.name,
    source: "nationality",
    reason: null,
  };
}

/** Percent faster or slower than the voice's own rate. */
const SPEAKING_RATES: Record<DialLevel, number> = {
  low: -15,
  medium: 0,
  high: 15,
};

/** How an interviewer's words are spoken. */
export function voiceDelivery(
  { speakingSpeed, warmth }: Pick<PersonaConfig, "speakingSpeed" | "warmth">,
  voiceUri: string,
): { ratePercent: number; style: string | undefined } {
  return {
    ratePercent: SPEAKING_RATES[speakingSpeed ?? "medium"],
    style: warmth === "high" ? warmVoiceStyle(voiceUri) : undefined,
  };
}

/** One sentence for the setup screen saying what the candidate will hear. */
export function describeResolvedVoice(
  resolved: ResolvedVoice,
  personaName: string,
  nationality: string | null | undefined,
): string {
  const who = personaName.trim() || "The interviewer";
  const demonym = nationality?.trim() ?? "";
  const article = /^[aeiou]/i.test(demonym) ? "an" : "a";
  // "Aria — American" becomes "Aria".
  const shortLabel = resolved.label.split("—")[0].trim();

  switch (resolved.reason) {
    case null:
      return `${who} will speak English with ${article} ${demonym} accent (${resolved.label}).`;
    case "accents-off":
      return `Accents are off — every interviewer uses neutral English (${shortLabel}).`;
    case "no-nationality":
      return `No nationality set, so ${who} uses neutral English (${shortLabel}).`;
    case "no-accent-for-nationality":
      return `No accent voice for "${demonym}" — ${who} uses neutral English (${shortLabel}).`;
    case "no-voice-for-locale":
      return `No usable ${demonym} accent voice — ${who} uses neutral English (${shortLabel}).`;
    case "no-voice-for-gender":
      return `No ${demonym} accent voice matches the chosen voice — ${who} uses neutral English (${shortLabel}).`;
  }
}
