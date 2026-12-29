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
      "The microphone lost its connection. Check your internet, then try again.",
  },
  {
    matches: (raw) =>
      raw.includes("authentication") ||
      raw.includes("401") ||
      raw.includes("403") ||
      raw.includes("forbidden"),
    message: "The microphone could not connect. Reload the page and try again.",
  },
  {
    matches: (raw) => raw.includes("notallowederror") || raw.includes("denied"),
    message:
      "Your browser is blocking the microphone. Allow access in the address bar, then try again.",
  },
  {
    matches: (raw) => raw.includes("notfounderror"),
    message: "No microphone was found. Connect one, then try again.",
  },
  {
    matches: (raw) =>
      raw.includes("notreadableerror") || raw.includes("in use"),
    message: "Another app is using your microphone. Close it, then try again.",
  },
];

const UNKNOWN =
  "Something went wrong with the microphone. Try again, or reload the page.";

/**
 * Turns the speech SDK's error text into a plain sentence. Text no rule knows is
 * never shown, because it can name the provider, its address or a request id.
 */
export function describeSpeechError(raw: string | null): string | null {
  if (!raw) return null;
  const lowered = raw.toLowerCase();
  return RULES.find((rule) => rule.matches(lowered))?.message ?? UNKNOWN;
}
