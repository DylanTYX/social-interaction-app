import {
  MAX_PERSONA_FIELD_CHARS,
  MAX_PERSONA_LIST_ITEMS,
} from "@/shared/lib/input-limits";

import { readDials, readSpeakingSpeed } from "./dials";
import type { PersonaConfig, PersonaVoiceGender } from "./persona-engine";

/** Validates a `PersonaConfig` from a request body or localStorage. */

function isVoiceGender(value: unknown): value is PersonaVoiceGender {
  return value === "female" || value === "male" || value === "unspecified";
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
    ...readDials(input),
    speakingSpeed: readSpeakingSpeed(input),
    voiceGender: isVoiceGender(input.voiceGender)
      ? input.voiceGender
      : "unspecified",
    yearsExperience,
    personalityTraits: stringList(input.personalityTraits),
    boundaries: stringList(input.boundaries),
    interestAreas: stringList(input.interestAreas),
  };
}

/** The name and config in a request to save an interviewer; null if incomplete. */
export function parseNamedPersona(
  body: unknown,
): { name: string; config: PersonaConfig } | null {
  if (!body || typeof body !== "object") return null;
  const input = body as { name?: unknown; config?: unknown };
  const config = parsePersonaConfig(input.config);
  if (!config) return null;
  const name = nonEmptyString(input.name) ?? config.name;
  return { name, config: { ...config, name } };
}

/** A stored interviewer, brought up to the current shape. */
export function readStoredPersona(stored: PersonaConfig): PersonaConfig {
  const input: Record<string, unknown> = { ...stored };
  return {
    name: stored.name,
    nationality: stored.nationality,
    industry: stored.industry,
    seniority: stored.seniority,
    ...readDials(input),
    speakingSpeed: readSpeakingSpeed(input),
    voiceGender: stored.voiceGender,
    yearsExperience: stored.yearsExperience,
    personalityTraits: stored.personalityTraits ?? [],
    boundaries: stored.boundaries ?? [],
    interestAreas: stored.interestAreas ?? [],
  };
}
