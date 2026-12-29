import type { BehavioralSignalType } from "./text-metrics";

/** What each kind of wording leaves open, in plain words. */
export const SIGNAL_READINGS: Record<BehavioralSignalType, string> = {
  OWNERSHIP_AMBIGUOUS: "your personal role is unclear",
  DECISION_OWNER_UNCLEAR: "who made the decision is unclear",
  LEADERSHIP_CLAIM_UNVERIFIED: "a leadership claim without specifics",
  EXTERNAL_ATTRIBUTION: "places the outcome outside your control",
  IMPACT_UNQUANTIFIED: "impact claimed without a number",
  TECHNICAL_CLAIM_UNVERIFIED: "a technical claim without the how",
  LEARNING_UNVERIFIED: "a lesson without what changed",
};

export interface LanguageNote {
  marker: string;
  reading: string;
}

const MAX_LANGUAGE_NOTES = 3;

/** The unclear wording recorded in a stored analysis. Older ones have none. */
export function readLanguageNotes(analysis: unknown): LanguageNote[] {
  const signals = (
    analysis as
      | {
          languageSignals?: {
            signals?: { type?: string; markers?: unknown }[];
          };
        }
      | null
      | undefined
  )?.languageSignals?.signals;
  if (!Array.isArray(signals)) return [];
  return signals
    .flatMap(({ type, markers }) => {
      const reading = SIGNAL_READINGS[type as BehavioralSignalType];
      const marker = Array.isArray(markers)
        ? markers.find((item): item is string => typeof item === "string")
        : undefined;
      return reading && marker ? [{ marker, reading }] : [];
    })
    .slice(0, MAX_LANGUAGE_NOTES);
}
