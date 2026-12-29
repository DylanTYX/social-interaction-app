import {
  MAX_PERSONA_FIELD_CHARS,
  MAX_PERSONA_LIST_ITEMS,
} from "@/shared/lib/input-limits";

import { clampDial } from "./dial-rules";
import {
  COMMUNICATION_STYLES,
  type CommunicationStyle,
  isQuestioningStyle,
  type PersonaConfig,
  type PersonaVoiceGender,
} from "./persona-engine";

/** Validates a `PersonaConfig` from a request body or localStorage. */

function isVoiceGender(value: unknown): value is PersonaVoiceGender {
  return value === "female" || value === "male" || value === "unspecified";
}

function isCommunicationStyle(value: unknown): value is CommunicationStyle {
  return (
    typeof value === "string" &&
    (COMMUNICATION_STYLES as readonly string[]).includes(value)
  );
}

/** Bounded because these lists go into the prompt billed on every turn. */
function stringList(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, MAX_PERSONA_FIELD_CHARS))
    .filter(Boolean)
    .slice(0, MAX_PERSONA_LIST_ITEMS);
}

function nonEmptyString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed.slice(0, MAX_PERSONA_FIELD_CHARS) : null;
}

/** Null when a field with no sensible default is missing. */
export function parsePersonaConfig(value: unknown): PersonaConfig | null {
  if (!value || typeof value !== "object") return null;
  const input = value as Record<string, unknown>;

  const name = nonEmptyString(input.name);
  const nationality = nonEmptyString(input.nationality);
  const industry = nonEmptyString(input.industry);
  const seniority = nonEmptyString(input.seniority);

  if (!name || !nationality || !industry || !seniority) return null;

  const yearsExperience =
    typeof input.yearsExperience === "number" &&
    Number.isFinite(input.yearsExperience)
      ? Math.max(0, Math.round(input.yearsExperience))
      : 0;

  return {
    name,
    nationality,
    industry,
    seniority,
    communicationStyle: isCommunicationStyle(input.communicationStyle)
      ? input.communicationStyle
      : "direct",
    strictness: clampDial(input.strictness),
    warmth: clampDial(input.warmth),
    pace: clampDial(input.pace),
    pushback: clampDial(input.pushback),
    probingDepth: clampDial(input.probingDepth),
    unpredictability: clampDial(input.unpredictability),
    questioningStyle: isQuestioningStyle(input.questioningStyle)
      ? input.questioningStyle
      : "conversational",
    voiceGender: isVoiceGender(input.voiceGender)
      ? input.voiceGender
      : "unspecified",
    yearsExperience,
    personalityTraits: stringList(input.personalityTraits),
    boundaries: stringList(input.boundaries),
    interestAreas: stringList(input.interestAreas),
  };
}
