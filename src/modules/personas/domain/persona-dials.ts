export type PersonaDialKey =
  | "strictness"
  | "warmth"
  | "pace"
  | "pushback"
  | "probingDepth"
  | "unpredictability";

interface DialBand {
  label: string;
  /** The lowest value in this band. */
  from: number;
}

/** Highest band first. Thresholds must match the code named beside each dial. */
const BANDS: Record<PersonaDialKey, DialBand[]> = {
  // persona-prompt-sections.ts buildCommunicationProfile
  strictness: [
    { label: "Demanding", from: 8 },
    { label: "Moderate", from: 5 },
    { label: "Flexible", from: 1 },
  ],
  // persona-prompt-sections.ts buildCommunicationProfile
  warmth: [
    { label: "Warm", from: 8 },
    { label: "Neutral", from: 5 },
    { label: "Reserved", from: 1 },
  ],
  // persona-prompt-sections.ts buildPaceProfile
  pace: [
    { label: "Fast", from: 8 },
    { label: "Brisk", from: 6 },
    { label: "Balanced", from: 4 },
    { label: "Deliberate", from: 1 },
  ],
  // persona-prompt-sections.ts buildPushbackProfile
  pushback: [
    { label: "High", from: 8 },
    { label: "Moderate", from: 6 },
    { label: "Light", from: 4 },
    { label: "Minimal", from: 1 },
  ],
  // evidence-probes.ts probeTierLimit
  probingDepth: [
    { label: "Every claim", from: 9 },
    { label: "Most claims", from: 6 },
    { label: "Clear gaps", from: 3 },
    { label: "Rarely", from: 1 },
  ],
  // curveballs.ts maybeCurveball
  unpredictability: [
    { label: "Frequent", from: 8 },
    { label: "Occasional", from: 5 },
    { label: "Rare", from: 2 },
    { label: "Never", from: 1 },
  ],
};

export function describeDial(dial: PersonaDialKey, value: number): DialBand {
  const bands = BANDS[dial];
  return bands.find((band) => value >= band.from) ?? bands[bands.length - 1];
}
