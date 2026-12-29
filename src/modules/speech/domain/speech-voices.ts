type VoiceGender = "female" | "male";

export interface SpeechVoiceOption {
  /** Human-readable label, shown in the UI. */
  name: string;
  /** Azure `speechSynthesisVoiceName`. */
  uri: string;
  /** BCP-47 locale of the voice itself. */
  locale: string;
  gender: VoiceGender;
  /** Added to the persona's own speaking rate, in percent. */
  ratePercent?: number;
}

/** The pace dial as an SSML rate change: -20% at 1, 0% at 5, +25% at 10. */
export function paceToRatePercent(pace: number | undefined): number {
  const safe = Number.isFinite(pace) ? (pace as number) : 5;
  return Math.round((safe - 5) * 5);
}

/** Azure speaking styles for a warm interviewer; most voices have none. */
const WARM_VOICE_STYLES: Readonly<Record<string, string>> = {
  "en-US-AriaNeural": "friendly",
  "en-US-GuyNeural": "friendly",
  "en-IN-NeerjaNeural": "empathetic",
  "zh-CN-XiaoxiaoNeural": "gentle",
};

/** Where the warmth dial's "Warm" label starts. */
const WARM_FROM = 8;

export function voiceStyleFor(
  voiceUri: string | null | undefined,
  warmth: number | undefined,
): string | null {
  if (!voiceUri || !Number.isFinite(warmth) || (warmth as number) < WARM_FROM) {
    return null;
  }
  return WARM_VOICE_STYLES[voiceUri] ?? null;
}

/** Used when no accent applies, or an old session names a voice since removed. */
export const DEFAULT_VOICE_URI = "en-US-AriaNeural";

function voice(
  name: string,
  uri: string,
  gender: VoiceGender,
  ratePercent?: number,
): SpeechVoiceOption {
  // Azure voice URIs start with their locale: "en-SG-LunaNeural".
  const locale = uri.split("-", 2).join("-");
  return { name, uri, locale, gender, ...(ratePercent ? { ratePercent } : {}) };
}

/**
 * One female and one male voice per locale. The non-English voices read English
 * text with their own accent; each was chosen by listening to it.
 */
export const ACCENT_VOICES: readonly SpeechVoiceOption[] = [
  voice("Aria — American", "en-US-AriaNeural", "female"),
  voice("Guy — American", "en-US-GuyNeural", "male"),
  voice("Sonia — British", "en-GB-SoniaNeural", "female"),
  voice("Ryan — British", "en-GB-RyanNeural", "male"),
  voice("Neerja — Indian", "en-IN-NeerjaNeural", "female"),
  voice("Prabhat — Indian", "en-IN-PrabhatNeural", "male"),
  // Sped up: these two read noticeably slower than the rest.
  voice("Luna — Singaporean", "en-SG-LunaNeural", "female", 15),
  voice("Wayne — Singaporean", "en-SG-WayneNeural", "male", 15),
  voice("Natasha — Australian", "en-AU-NatashaNeural", "female"),
  voice("William — Australian", "en-AU-WilliamNeural", "male"),
  voice("Clara — Canadian", "en-CA-ClaraNeural", "female"),
  voice("Liam — Canadian", "en-CA-LiamNeural", "male"),
  voice("Emily — Irish", "en-IE-EmilyNeural", "female"),
  voice("Connor — Irish", "en-IE-ConnorNeural", "male"),
  voice("Molly — New Zealander", "en-NZ-MollyNeural", "female"),
  voice("Mitchell — New Zealander", "en-NZ-MitchellNeural", "male"),
  voice("Leah — South African", "en-ZA-LeahNeural", "female"),
  voice("Luke — South African", "en-ZA-LukeNeural", "male"),
  voice("Ezinne — Nigerian", "en-NG-EzinneNeural", "female"),
  voice("Abeo — Nigerian", "en-NG-AbeoNeural", "male"),
  voice("Asilia — Kenyan", "en-KE-AsiliaNeural", "female"),
  voice("Chilemba — Kenyan", "en-KE-ChilembaNeural", "male"),
  voice("Imani — Tanzanian", "en-TZ-ImaniNeural", "female"),
  voice("Elimu — Tanzanian", "en-TZ-ElimuNeural", "male"),
  voice("Rosa — Filipino", "en-PH-RosaNeural", "female"),
  voice("James — Filipino", "en-PH-JamesNeural", "male"),
  voice("Yan — Hong Konger", "en-HK-YanNeural", "female"),
  voice("Sam — Hong Konger", "en-HK-SamNeural", "male"),

  voice("Xiaoxiao — Chinese", "zh-CN-XiaoxiaoNeural", "female"),
  voice("Yunxi — Chinese", "zh-CN-YunxiNeural", "male"),
  voice("Sun-Hi — Korean", "ko-KR-SunHiNeural", "female"),
  voice("In-Joon — Korean", "ko-KR-InJoonNeural", "male"),
  voice("Sofie — Swedish", "sv-SE-SofieNeural", "female"),
  voice("Mattias — Swedish", "sv-SE-MattiasNeural", "male"),
  voice("Elvira — Spanish", "es-ES-ElviraNeural", "female"),
  voice("Álvaro — Spanish", "es-ES-AlvaroNeural", "male"),
  voice("Dalia — Mexican", "es-MX-DaliaNeural", "female"),
  voice("Jorge — Mexican", "es-MX-JorgeNeural", "male"),
  voice("Denise — French", "fr-FR-DeniseNeural", "female"),
  voice("Henri — French", "fr-FR-HenriNeural", "male"),
  voice("Katja — German", "de-DE-KatjaNeural", "female"),
  voice("Conrad — German", "de-DE-ConradNeural", "male"),
  voice("Elsa — Italian", "it-IT-ElsaNeural", "female"),
  voice("Diego — Italian", "it-IT-DiegoNeural", "male"),
  voice("Leila — Brazilian", "pt-BR-LeilaNeural", "female"),
  voice("Macerio — Brazilian", "pt-BR-MacerioMultilingualNeural", "male"),
  voice("Christel — Danish", "da-DK-ChristelNeural", "female"),
  voice("Jeppe — Danish", "da-DK-JeppeNeural", "male"),
  voice("Gadis — Indonesian", "id-ID-GadisNeural", "female"),
  voice("Ardi — Indonesian", "id-ID-ArdiNeural", "male"),
];

const BY_URI: ReadonlyMap<string, SpeechVoiceOption> = new Map(
  ACCENT_VOICES.map((voice) => [voice.uri, voice]),
);

export function findVoiceByUri(
  uri: string | null | undefined,
): SpeechVoiceOption | null {
  return (uri && BY_URI.get(uri)) || null;
}

export function resolveKnownVoice(
  uri: string | null | undefined,
): SpeechVoiceOption {
  return findVoiceByUri(uri) ?? findVoiceByUri(DEFAULT_VOICE_URI)!;
}

/** The interviewer always speaks English, whatever the voice's own locale. */
export function ssmlLangForVoice(voiceLocale: string): string {
  return voiceLocale.startsWith("en-") ? voiceLocale : "en-US";
}
