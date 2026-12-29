import type { SupabaseClient } from "@supabase/supabase-js";

import {
  type PersonaConfig,
  PRESET_PERSONAS,
} from "@/modules/personas/domain/persona-engine";

type PersonaKind = "preset" | "user";

export interface PersonaRecord {
  id: string;
  kind: PersonaKind;
  name: string;
  config: PersonaConfig;
  updatedAt: string;
}

interface PersonaRow {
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
    config: row.config,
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

async function selectPersonas(
  supabase: SupabaseClient,
): Promise<PersonaRecord[]> {
  const { data, error } = await supabase
    .from("personas")
    .select(PERSONA_COLUMNS)
    .order("updated_at", { ascending: false })
    .limit(200);

  if (error) throw error;
  return (data ?? []).map((row) => rowToRecord(row as PersonaRow));
}

/** Old preset names, mapped to the preset that replaces each. */
export const RETIRED_PRESETS: Readonly<Record<string, string>> = {
  "Yuki Tanaka": "aisyah rahman",
};

/**
 * The dials and traits presets used to ship with. A stored preset that still
 * matches was never edited, so it can be moved to the current ones.
 */
export const PREVIOUS_PRESET_DIALS: Readonly<
  Record<
    string,
    {
      dials: readonly [number, number, number, number, number, number];
      traits?: readonly string[];
    }
  >
> = {
  // strictness, warmth, pace, pushback, probingDepth, unpredictability
  "Sarah Chen": {
    dials: [8, 6, 8, 8, 8, 6],
    traits: ["analytical", "ambitious", "impatient with vagueness"],
  },
  "Marcus Johnson": {
    dials: [7, 7, 5, 6, 6, 5],
    traits: ["strategic thinker", "relationship-focused", "pragmatic"],
  },
  "Aisyah Rahman": { dials: [9, 4, 4, 9, 9, 6] },
  "Priya Sharma": { dials: [7, 8, 4, 5, 7, 4] },
  "Lars Petersen": { dials: [8, 5, 7, 8, 7, 8] },
  "Isabella Rodriguez": { dials: [6, 9, 6, 4, 4, 3] },
};

const DIAL_ORDER = [
  "strictness",
  "warmth",
  "pace",
  "pushback",
  "probingDepth",
  "unpredictability",
] as const;

function sameList(a: readonly string[], b: readonly string[]): boolean {
  return a.length === b.length && a.every((value, i) => value === b[i]);
}

export interface PresetMaintenance {
  /** Retired preset rows rewritten as their replacement, keeping the row id. */
  replace: Array<{ id: string; name: string; config: PersonaConfig }>;
  /** Unedited preset rows, moved to the current dials. */
  refreshDials: Array<{ id: string; config: PersonaConfig }>;
  /** Retired preset rows whose replacement is already in the library. */
  remove: string[];
  /** Shipped preset rows saved before presets carried a voice gender. */
  backfillVoice: Array<{ id: string; config: PersonaConfig }>;
}

export function planPresetMaintenance(
  existing: readonly PersonaRecord[],
): PresetMaintenance {
  const plan: PresetMaintenance = {
    replace: [],
    refreshDials: [],
    remove: [],
    backfillVoice: [],
  };
  const presetNames = new Set(
    existing.filter((row) => row.kind === "preset").map((row) => row.name),
  );
  const shippedByName = new Map(
    Object.values(PRESET_PERSONAS).map((config) => [config.name, config]),
  );

  for (const row of existing) {
    if (row.kind !== "preset") continue;

    const replacementKey = RETIRED_PRESETS[row.name];
    if (replacementKey) {
      const replacement = PRESET_PERSONAS[replacementKey];
      if (!replacement) continue;
      if (presetNames.has(replacement.name)) {
        plan.remove.push(row.id);
      } else {
        plan.replace.push({
          id: row.id,
          name: replacement.name,
          config: replacement,
        });
        presetNames.add(replacement.name);
      }
      continue;
    }

    const shipped = shippedByName.get(row.name);
    let config = row.config;
    let refreshed = false;
    const previous = PREVIOUS_PRESET_DIALS[row.name];
    if (
      shipped &&
      previous &&
      DIAL_ORDER.every(
        (dial, i) => (row.config[dial] ?? 5) === previous.dials[i],
      )
    ) {
      config = {
        ...config,
        strictness: shipped.strictness,
        warmth: shipped.warmth,
        pace: shipped.pace,
        pushback: shipped.pushback,
        probingDepth: shipped.probingDepth,
        unpredictability: shipped.unpredictability,
      };
      if (
        previous.traits &&
        sameList(row.config.personalityTraits, previous.traits)
      ) {
        config.personalityTraits = [...shipped.personalityTraits];
      }
      refreshed = true;
    }
    if (shipped?.voiceGender && config.voiceGender === undefined) {
      config = { ...config, voiceGender: shipped.voiceGender };
      // A row that needs both fixes gets one write, with the dial refresh.
      if (!refreshed) {
        plan.backfillVoice.push({ id: row.id, config });
        continue;
      }
    }
    if (refreshed) plan.refreshDials.push({ id: row.id, config });
  }

  return plan;
}

async function maintainPresets(
  supabase: SupabaseClient,
  existing: PersonaRecord[],
): Promise<PersonaRecord[]> {
  const plan = planPresetMaintenance(existing);
  if (
    plan.replace.length === 0 &&
    plan.refreshDials.length === 0 &&
    plan.remove.length === 0 &&
    plan.backfillVoice.length === 0
  ) {
    return existing;
  }

  try {
    for (const row of plan.replace) {
      const { error } = await supabase
        .from("personas")
        .update({ name: row.name, config: row.config })
        .eq("id", row.id);
      if (error) throw error;
    }
    for (const id of plan.remove) {
      const { error } = await supabase.from("personas").delete().eq("id", id);
      if (error) throw error;
    }
    for (const row of [...plan.refreshDials, ...plan.backfillVoice]) {
      const { error } = await supabase
        .from("personas")
        .update({ config: row.config })
        .eq("id", row.id);
      if (error) throw error;
    }
  } catch (error) {
    // Housekeeping must never cost someone their library.
    console.error("[personas] preset maintenance failed", error);
    return existing;
  }

  return selectPersonas(supabase);
}

/** The user's persona library, seeded with the presets on first use. */
export async function listPersonas(
  supabase: SupabaseClient,
  userId: string,
): Promise<PersonaRecord[]> {
  const existing = await selectPersonas(supabase);
  if (existing.length > 0) {
    return maintainPresets(supabase, existing);
  }

  const { error: seedError } = await supabase
    .from("personas")
    .insert(buildSeedRows(userId));

  if (seedError && !isUniqueViolation(seedError)) throw seedError;

  // Re-read even on a conflict, which means another request seeded them.
  return selectPersonas(supabase);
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

  return selectPersonas(supabase);
}
