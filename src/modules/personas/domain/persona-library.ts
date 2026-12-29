import { readJson } from "@/shared/lib/fetch-json";

import type { DialValue } from "./dial-rules";
import {
  COMMUNICATION_STYLES,
  type PersonaConfig,
  QUESTIONING_STYLES,
} from "./persona-engine";
import {
  BOUNDARIES_POOL,
  FIRST_NAME_POOL,
  INDUSTRY_POOL,
  INTERESTS_POOL,
  LAST_NAME_POOL,
  NATIONALITY_POOL,
  pickMany,
  pickOne,
  SENIORITY_POOL,
  TRAITS_POOL,
} from "./persona-pools";

export type PersonaKind = "preset" | "user";

export interface PersonaLibraryEntry {
  id: string;
  kind: PersonaKind;
  config: PersonaConfig;
  updatedAt: number;
}

interface ApiPersona {
  id: string;
  kind: PersonaKind;
  name: string;
  config: PersonaConfig;
  updatedAt: string;
}

function fromApi(persona: ApiPersona): PersonaLibraryEntry {
  return {
    id: persona.id,
    kind: persona.kind,
    config: persona.config,
    updatedAt: Date.parse(persona.updatedAt) || Date.now(),
  };
}

export async function fetchPersonaLibrary(): Promise<PersonaLibraryEntry[]> {
  const response = await fetch("/api/personas", { cache: "no-store" });
  const { personas } = await readJson<{ personas: ApiPersona[] }>(response);
  return personas.map(fromApi);
}

export async function createPersonaEntry(input: {
  config: PersonaConfig;
  kind?: PersonaKind;
}): Promise<PersonaLibraryEntry> {
  const response = await fetch("/api/personas", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: input.config.name,
      config: input.config,
      kind: input.kind ?? "user",
    }),
  });
  const { persona } = await readJson<{ persona: ApiPersona }>(response);
  return fromApi(persona);
}

export async function updatePersonaEntry(
  id: string,
  config: PersonaConfig,
): Promise<PersonaLibraryEntry> {
  const response = await fetch(`/api/personas/${id}`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name: config.name, config }),
  });
  const { persona } = await readJson<{ persona: ApiPersona }>(response);
  return fromApi(persona);
}

export async function deletePersonaEntry(id: string): Promise<void> {
  const response = await fetch(`/api/personas/${id}`, { method: "DELETE" });
  await readJson<{ ok: boolean }>(response);
}

export async function duplicatePersonaEntry(
  entry: PersonaLibraryEntry,
): Promise<PersonaLibraryEntry> {
  return createPersonaEntry({
    kind: "user",
    config: { ...entry.config, name: `${entry.config.name} (copy)` },
  });
}

export async function resetPersonaLibrary(): Promise<PersonaLibraryEntry[]> {
  const response = await fetch("/api/personas/reset", { method: "POST" });
  const { personas } = await readJson<{ personas: ApiPersona[] }>(response);
  return personas.map(fromApi);
}

export function createBlankPersonaConfig(): PersonaConfig {
  return {
    name: "",
    nationality: "",
    industry: "",
    seniority: "",
    communicationStyle: "direct",
    strictness: 5,
    warmth: 5,
    pace: 5,
    pushback: 5,
    probingDepth: 5,
    unpredictability: 5,
    questioningStyle: "conversational",
    voiceGender: "unspecified",
    yearsExperience: 5,
    personalityTraits: [],
    boundaries: [],
    interestAreas: [],
  };
}

/** The identity fields without which the server rejects a persona. */
export function personaIdentityComplete(config: PersonaConfig): boolean {
  return [
    config.name,
    config.nationality,
    config.industry,
    config.seniority,
  ].every((field) => field.trim().length > 0);
}

export function generateRandomPersonaConfig(): PersonaConfig {
  /** 2 to 10. */
  const randomDial = () => (Math.floor(Math.random() * 9) + 2) as DialValue;

  return {
    name: `${pickOne(FIRST_NAME_POOL)} ${pickOne(LAST_NAME_POOL)}`,
    nationality: pickOne(NATIONALITY_POOL),
    industry: pickOne(INDUSTRY_POOL),
    seniority: pickOne(SENIORITY_POOL),
    communicationStyle: pickOne(COMMUNICATION_STYLES),
    strictness: randomDial(),
    warmth: randomDial(),
    pace: randomDial(),
    pushback: randomDial(),
    probingDepth: randomDial(),
    unpredictability: randomDial(),
    questioningStyle: pickOne(QUESTIONING_STYLES),
    voiceGender: pickOne(["female", "male"] as const),
    yearsExperience: 4 + Math.floor(Math.random() * 22),
    personalityTraits: pickMany(TRAITS_POOL, 3),
    boundaries: pickMany(BOUNDARIES_POOL, 3),
    interestAreas: pickMany(INTERESTS_POOL, 3),
  };
}

function sameList(a: string[], b: string[]): boolean {
  return a.length === b.length && a.every((item, index) => item === b[index]);
}

/** Treats a missing optional field as the default `parsePersonaConfig` sets. */
export function personaConfigEquals(
  a: PersonaConfig,
  b: PersonaConfig,
): boolean {
  return (
    a.name === b.name &&
    a.nationality === b.nationality &&
    a.industry === b.industry &&
    a.seniority === b.seniority &&
    a.communicationStyle === b.communicationStyle &&
    a.strictness === b.strictness &&
    a.warmth === b.warmth &&
    (a.pace ?? 5) === (b.pace ?? 5) &&
    (a.pushback ?? 5) === (b.pushback ?? 5) &&
    (a.probingDepth ?? 5) === (b.probingDepth ?? 5) &&
    (a.unpredictability ?? 5) === (b.unpredictability ?? 5) &&
    (a.questioningStyle ?? "conversational") ===
      (b.questioningStyle ?? "conversational") &&
    (a.voiceGender ?? "unspecified") === (b.voiceGender ?? "unspecified") &&
    a.yearsExperience === b.yearsExperience &&
    sameList(a.personalityTraits, b.personalityTraits) &&
    sameList(a.boundaries, b.boundaries) &&
    sameList(a.interestAreas, b.interestAreas)
  );
}

export function findEntryMatchingConfig(
  config: PersonaConfig,
  library: PersonaLibraryEntry[],
): PersonaLibraryEntry | null {
  return (
    library.find((entry) => personaConfigEquals(entry.config, config)) ?? null
  );
}

/** The user's own personas, newest first, then presets in seeded order. */
export function sortPersonaLibrary(
  library: PersonaLibraryEntry[],
): PersonaLibraryEntry[] {
  return [...library].sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "user" ? -1 : 1;
    if (a.kind === "user") return b.updatedAt - a.updatedAt;
    return a.updatedAt - b.updatedAt;
  });
}
