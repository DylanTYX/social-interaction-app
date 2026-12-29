import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type PersonaConfig,
  PRESET_PERSONAS,
} from "@/modules/personas/domain/persona-engine";
import { readStoredPersona } from "@/modules/personas/domain/persona-schema";
import { withCurrentBackground } from "@/modules/personas/domain/preset-history";

type PersonaKind = "preset" | "user";

export interface PersonaRecord {
  id: string;
  kind: PersonaKind;
  name: string;
  config: PersonaConfig;
  updatedAt: string;
}

export interface PersonaRow {
  id: string;
  kind: PersonaKind;
  name: string;
  config: PersonaConfig;
  updated_at: string;
}

const PERSONA_COLUMNS = "id, kind, name, config, updated_at";

function rowToRecord(row: PersonaRow): PersonaRecord {
  return {
    id: row.id,
    kind: row.kind,
    name: row.name,
    config: readStoredPersona(row.config),
    updatedAt: row.updated_at,
  };
}

function buildSeedRows(userId: string): {
  user_id: string;
  kind: PersonaKind;
  name: string;
  config: PersonaConfig;
}[] {
  return Object.values(PRESET_PERSONAS).map((config) => ({
    user_id: userId,
    kind: "preset" as const,
    name: config.name,
    config,
  }));
}

/** Postgres error code. */
const UNIQUE_VIOLATION = "23505";

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: string }).code === UNIQUE_VIOLATION
  );
}

async function selectPersonaRows(
  supabase: SupabaseClient,
): Promise<PersonaRow[]> {
  const { data, error } = await supabase
    .from("personas")
    .select(PERSONA_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []) as PersonaRow[];
}

/** Old preset names, mapped to the preset that replaces each. */
export const RETIRED_PRESETS: Readonly<Record<string, string>> = {
  "Yuki Tanaka": "aisyah rahman",
};

/**
 * The 1-10 settings presets shipped with before the dials had levels. A stored
 * preset that still matches was never edited, so it can take the new levels.
 */
export const LEGACY_PRESET_DIALS: Readonly<
  Record<string, ReadonlyArray<readonly number[]>>
> = {
  // strictness, warmth, pace, pushback, probingDepth, unpredictability
  "Sarah Chen": [
    [8, 6, 8, 8, 8, 6],
    [5, 5, 2, 5, 9, 2],
  ],
  "Marcus Johnson": [
    [7, 7, 5, 6, 6, 5],
    [2, 5, 9, 2, 2, 5],
  ],
  "Aisyah Rahman": [
    [9, 4, 4, 9, 9, 6],
    [9, 2, 5, 9, 9, 5],
  ],
  "Priya Sharma": [
    [7, 8, 4, 5, 7, 4],
    [9, 9, 5, 5, 5, 2],
  ],
  "Lars Petersen": [
    [8, 5, 7, 8, 7, 8],
    [5, 2, 9, 9, 2, 9],
  ],
  "Isabella Rodriguez": [
    [6, 9, 6, 4, 4, 3],
    [2, 9, 2, 2, 5, 2],
  ],
};

const LEGACY_DIAL_ORDER = [
  "strictness",
  "warmth",
  "pace",
  "pushback",
  "probingDepth",
  "unpredictability",
];

function isUneditedLegacyPreset({ name, config }: PersonaRow): boolean {
  const stored = config as unknown as Record<string, unknown>;
  return (LEGACY_PRESET_DIALS[name] ?? []).some((dials) =>
    LEGACY_DIAL_ORDER.every((key, i) => stored[key] === dials[i]),
  );
}

export interface PresetMaintenance {
  /** Rows to rewrite; the id is kept because sessions refer to it. */
  update: Array<{ id: string; name: string; config: PersonaConfig }>;
  /** Retired presets whose replacement is already in the library. */
  remove: string[];
}

export function planPresetMaintenance(
  existing: readonly PersonaRow[],
): PresetMaintenance {
  const plan: PresetMaintenance = { update: [], remove: [] };
  const presets = existing.filter((row) => row.kind === "preset");
  const names = new Set(presets.map((row) => row.name));
  const shippedByName = new Map(
    Object.values(PRESET_PERSONAS).map((config) => [config.name, config]),
  );

  for (const row of presets) {
    const { id, name } = row;
    const replacement = PRESET_PERSONAS[RETIRED_PRESETS[name] ?? ""];
    if (replacement) {
      if (names.has(replacement.name)) {
        plan.remove.push(id);
      } else {
        plan.update.push({
          id,
          name: replacement.name,
          config: replacement,
        });
        names.add(replacement.name);
      }
      continue;
    }

    const shipped = shippedByName.get(name);
    if (!shipped) continue;
    const unedited = isUneditedLegacyPreset(row);
    const stored = readStoredPersona(row.config);
    const config = withCurrentBackground(stored);
    if (
      !unedited &&
      config === stored &&
      row.config.voiceGender !== undefined
    ) {
      continue;
    }

    plan.update.push({
      id,
      name,
      config: {
        ...config,
        voiceGender: config.voiceGender ?? shipped.voiceGender,
        ...(unedited && {
          warmth: shipped.warmth,
          challenge: shipped.challenge,
          followUps: shipped.followUps,
          surprises: shipped.surprises,
          speakingSpeed: shipped.speakingSpeed,
        }),
      },
    });
  }

  return plan;
}

async function maintainPresets(
  supabase: SupabaseClient,
  existing: PersonaRow[],
): Promise<PersonaRow[]> {
  const plan = planPresetMaintenance(existing);
  if (plan.update.length === 0 && plan.remove.length === 0) return existing;

  try {
    for (const { id, name, config } of plan.update) {
      const { error } = await supabase
        .from("personas")
        .update({ name, config })
        .eq("id", id);
      if (error) throw error;
    }
    for (const id of plan.remove) {
      const { error } = await supabase.from("personas").delete().eq("id", id);
      if (error) throw error;
    }
  } catch (error) {
    // Housekeeping must never cost someone their library.
    console.error("[personas] preset maintenance failed", error);
    return existing;
  }

  return selectPersonaRows(supabase);
}

/** The user's persona library, seeded with the presets on first use. */
export async function listPersonas(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonaRecord[]> {
  const existing = await selectPersonaRows(supabase);
  if (existing.length > 0) {
    return (await maintainPresets(supabase, existing)).map(rowToRecord);
  }

  const { error: seedError } = await supabase
    .from("personas")
    .insert(buildSeedRows(userId));

  if (seedError && !isUniqueViolation(seedError)) throw seedError;

  // Re-read even on a conflict, which means another request seeded them.
  return (await selectPersonaRows(supabase)).map(rowToRecord);
}

export async function createPersona(
  supabase: SupabaseClient,
  userId: string,
  input: { name: string; config: PersonaConfig },
): Promise<PersonaRecord> {
  const { data, error } = await supabase
    .from("personas")
    .insert({
      user_id: userId,
      kind: "user",
      name: input.name,
      config: input.config,
    })
    .select(PERSONA_COLUMNS)
    .single();

  if (error) throw error;
  return rowToRecord(data as PersonaRow);
}

export async function updatePersona(
  supabase: SupabaseClient,
  id: string,
  input: { name: string; config: PersonaConfig },
): Promise<PersonaRecord> {
  const { data, error } = await supabase
    .from("personas")
    .update({ name: input.name, config: input.config })
    .eq("id", id)
    .select(PERSONA_COLUMNS)
    .single();

  if (error) throw error;
  return rowToRecord(data as PersonaRow);
}

export async function deletePersona(
  supabase: SupabaseClient,
  id: string,
): Promise<void> {
  const { error } = await supabase.from("personas").delete().eq("id", id);
  if (error) throw error;
}

/** Restore the built-in presets, leaving the user's own personas alone. */
export async function resetPersonaPresets(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonaRecord[]> {
  const seedRows = buildSeedRows(userId);

  const { error: seedError } = await supabase.from("personas").insert(seedRows);
  if (seedError && !isUniqueViolation(seedError)) throw seedError;

  for (const row of seedRows) {
    const { error: updateError } = await supabase
      .from("personas")
      .update({ config: row.config })
      .eq("user_id", userId)
      .eq("kind", "preset")
      .eq("name", row.name);
    if (updateError) throw updateError;
  }

  // Last, so a failure above cannot leave the library empty.
  const { error: pruneError } = await supabase
    .from("personas")
    .delete()
    .eq("user_id", userId)
    .eq("kind", "preset")
    .not("name", "in", `(${seedRows.map((row) => `"${row.name}"`).join(",")})`);
  if (pruneError) throw pruneError;

  return (await selectPersonaRows(supabase)).map(rowToRecord);
}
