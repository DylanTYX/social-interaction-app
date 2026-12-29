import {
  type SpeechVoiceOption,
  ssmlLangForVoice,
} from "@/modules/speech/domain/speech-voices";

export interface ProsodyOptions {
  /** Change in speaking rate, e.g. 15 for 15% faster. */
  ratePercent?: number;
  pitchPercent?: number;
  /** An Azure speaking style (`mstts:express-as`), from `voiceStyleFor`. */
  style?: string;
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

function signedPercent(value: number): string {
  const rounded = Math.round(value);
  return rounded >= 0 ? `+${rounded}%` : `${rounded}%`;
}

export function buildProsodySsml(
  text: string,
  voice: SpeechVoiceOption,
  prosody: ProsodyOptions,
): string {
  const rate = signedPercent(prosody.ratePercent ?? 0);
  const pitch = signedPercent(prosody.pitchPercent ?? 0);
  const lang = escapeXml(ssmlLangForVoice(voice.locale));
  const spoken = `<prosody rate="${rate}" pitch="${pitch}">${escapeXml(text)}</prosody>`;
  const body = prosody.style
    ? `<mstts:express-as style="${escapeXml(prosody.style)}">${spoken}</mstts:express-as>`
    : spoken;
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${lang}"><voice name="${escapeXml(
    voice.uri,
  )}">${body}</voice></speak>`;
}
