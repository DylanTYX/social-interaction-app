/** The six numeric dials, and everything in the app that reads each one. */

import type { DialValue } from "@/modules/personas/domain/dial-rules";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";

export const DIAL_KEYS = [
  "strictness",
  "warmth",
  "pace",
  "pushback",
  "probingDepth",
  "unpredictability",
] as const;

export type DialKey = (typeof DIAL_KEYS)[number];

export const DIAL_VALUES: readonly DialValue[] = [
  1, 2, 3, 4, 5, 6, 7, 8, 9, 10,
];

/** The interviewer every sweep starts from, with every dial at the middle. */
export function neutralPersona(): PersonaConfig {
  return {
    name: "Sweep Control",
    nationality: "Singaporean",
    voiceGender: "unspecified",
    industry: "Software",
    seniority: "Engineering Manager",
    communicationStyle: "direct",
    strictness: 5,
    warmth: 5,
    pace: 5,
    pushback: 5,
    probingDepth: 5,
    unpredictability: 5,
    questioningStyle: "conversational",
    yearsExperience: 10,
    personalityTraits: [],
    boundaries: [],
    interestAreas: [],
  };
}

/** What a reading changes. The counts mean different things for each kind. */
export type ConsumerKind =
  /** What the interviewer asks, or the wording it is told to use. */
  | "questioning"
  /** Text the model receives, which alone does not prove the interview changes. */
  | "instruction"
  /** How the question is spoken. */
  | "delivery"
  /** A number on screen and nothing else. */
  | "readout"
  /** Listed to show that the dial is not consulted here. */
  | "unused";

export interface Consumer {
  name: string;
  kind: ConsumerKind;
  /** The function or prompt line the value comes from. */
  source: string;
}

export const DIAL_CONSUMERS: Record<DialKey, Consumer[]> = {
  strictness: [
    {
      name: "prompt",
      kind: "questioning",
      source: "generatePersonaPrompt (band phrase)",
    },
    { name: "bar", kind: "questioning", source: "acceptanceBar" },
    { name: "specifics", kind: "questioning", source: "specificsRequired" },
    { name: "reAsks", kind: "questioning", source: "reAskAllowance" },
    {
      name: "promptDelta",
      kind: "instruction",
      source: "whole-prompt diff vs neutral",
    },
    {
      name: "difficulty",
      kind: "questioning",
      source: "estimateFollowupDifficulty",
    },
    { name: "scoreBand", kind: "readout", source: "describeDifficulty" },
    {
      name: "confidence",
      kind: "readout",
      source: "decideInterviewAction().confidence",
    },
  ],
  warmth: [
    {
      name: "prompt",
      kind: "questioning",
      source: "generatePersonaPrompt (band phrase)",
    },
    { name: "ackWords", kind: "questioning", source: "acknowledgementWords" },
    {
      name: "promptDelta",
      kind: "instruction",
      source: "whole-prompt diff vs neutral",
    },
    {
      name: "difficulty",
      kind: "questioning",
      source: "estimateFollowupDifficulty",
    },
    {
      name: "slowsDown",
      kind: "questioning",
      source: "decideInterviewAction().shouldSlowDown",
    },
    { name: "scoreBand", kind: "readout", source: "describeDifficulty" },
    {
      name: "confidence",
      kind: "readout",
      source: "decideInterviewAction().confidence",
    },
  ],
  pace: [
    {
      name: "prompt",
      kind: "questioning",
      source: "generatePersonaPrompt (band phrase)",
    },
    { name: "wordBudget", kind: "questioning", source: "paceWordBudget" },
    { name: "speechRate", kind: "delivery", source: "paceToRatePercent" },
    {
      name: "decisionEngine",
      kind: "unused",
      source: "decisionContextFor omits pace",
    },
  ],
  pushback: [
    {
      name: "prompt",
      kind: "questioning",
      source: "generatePersonaPrompt (band phrase)",
    },
    { name: "contests", kind: "questioning", source: "contestCount" },
    {
      name: "unchallenged",
      kind: "questioning",
      source: "unchallengedAllowed",
    },
    {
      name: "promptDelta",
      kind: "instruction",
      source: "whole-prompt diff vs neutral",
    },
    {
      name: "twistShare",
      kind: "questioning",
      source: "decideInterviewAction over 200 seeded turns",
    },
  ],
  probingDepth: [
    { name: "followups", kind: "questioning", source: "followupsBeforeMoving" },
    {
      name: "promptDelta",
      kind: "instruction",
      source: "whole-prompt diff vs neutral",
    },
    {
      name: "probeRate",
      kind: "questioning",
      source: "decideInterviewAction over 7 hedged answers",
    },
  ],
  unpredictability: [
    {
      name: "prompt",
      kind: "unused",
      source: "generatePersonaPrompt omits unpredictability",
    },
    {
      name: "curveballRate",
      kind: "questioning",
      source: "decideInterviewAction over 200 seeded turns",
    },
  ],
};
