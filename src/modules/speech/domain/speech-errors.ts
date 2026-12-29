interface SpeechErrorRule {
  /** Receives the lowercased raw text. */
  matches: (raw: string) => boolean;
  message: string;
}

const RULES: SpeechErrorRule[] = [
  {
    // 1006 is an abnormal WebSocket close.
    matches: (raw) => raw.includes("1006") || raw.includes("websocket error"),
    message:
      "The connection to the speech service dropped. Check your internet, then tap the microphone to carry on.",
  },
  {
    matches: (raw) =>
      raw.includes("authentication") ||
      raw.includes("401") ||
      raw.includes("403") ||
      raw.includes("forbidden"),
    message:
      "Your microphone session was refused by the speech service. Reload the page to get a new one.",
  },
  {
    matches: (raw) => raw.includes("notallowederror") || raw.includes("denied"),
    message:
      "Your browser is blocking the microphone. Allow access in the address bar, then tap to answer.",
  },
  {
    matches: (raw) => raw.includes("notfounderror"),
    message:
      "No microphone was found. Connect one, then tap the microphone to try again.",
  },
  {
    matches: (raw) =>
      raw.includes("notreadableerror") || raw.includes("in use"),
    message:
      "Another app is using your microphone. Close it, then tap the microphone to try again.",
  },
];

/** Turns the speech SDK's error text into a plain sentence. */
export function describeSpeechError(raw: string | null): string | null {
  if (!raw) return null;
  const lowered = raw.toLowerCase();
  return RULES.find((rule) => rule.matches(lowered))?.message ?? raw;
}
