import { describe, expect, it } from "vitest";

import {
  type PersonaConfig,
  PRESET_PERSONAS,
} from "@/modules/personas/domain/persona-engine";
import { EARLIER_BACKGROUNDS } from "@/modules/personas/domain/preset-history";

import {
  LEGACY_PRESET_DIALS,
  type PersonaRow,
  planPresetMaintenance,
  RETIRED_PRESETS,
} from "./persona-repository";

function row(id: string, kind: PersonaRow["kind"], config: object): PersonaRow {
  const stored = config as PersonaConfig;
  return {
    id,
    kind,
    name: stored.name,
    config: stored,
    updated_at: "2026-09-01",
  };
}

const NOTHING = { update: [], remove: [] };

/** A preset as it was stored when the dials ran from 1 to 10. */
function asLegacy(key: string, version = 1): Record<string, unknown> {
  const { name, nationality, industry, seniority, voiceGender } =
    PRESET_PERSONAS[key];
  const [strictness, warmth, pace, pushback, probingDepth, unpredictability] =
    LEGACY_PRESET_DIALS[name][version];
  return {
    name,
    nationality,
    industry,
    seniority,
    voiceGender,
    yearsExperience: 10,
    personalityTraits: ["my own words"],
    boundaries: [],
    interestAreas: [],
    strictness,
    warmth,
    pace,
    pushback,
    probingDepth,
    unpredictability,
  };
}

describe("a retired preset", () => {
  const yuki = {
    ...PRESET_PERSONAS["aisyah rahman"],
    name: "Yuki Tanaka",
    nationality: "Japanese",
  };

  it("is rewritten as its replacement, keeping the row id a loop may reference", () => {
    const { update, remove } = planPresetMaintenance([
      row("p-yuki", "preset", yuki),
    ]);
    expect(update).toEqual([
      {
        id: "p-yuki",
        name: "Aisyah Rahman",
        config: PRESET_PERSONAS["aisyah rahman"],
      },
    ]);
    expect(remove).toEqual([]);
  });

  it("is removed when the replacement is already there, instead of colliding", () => {
    const plan = planPresetMaintenance([
      row("p-yuki", "preset", yuki),
      row("p-aisyah", "preset", PRESET_PERSONAS["aisyah rahman"]),
    ]);
    expect(plan).toEqual({ update: [], remove: ["p-yuki"] });
  });

  it("is left alone when the user saved it as their own persona", () => {
    expect(planPresetMaintenance([row("u-yuki", "user", yuki)])).toEqual(
      NOTHING,
    );
  });

  it("points at a preset that exists", () => {
    for (const key of Object.values(RETIRED_PRESETS)) {
      expect(PRESET_PERSONAS[key], key).toBeDefined();
    }
  });
});

describe("a preset stored with 1-10 dials", () => {
  it("covers every shipped preset", () => {
    expect(Object.keys(LEGACY_PRESET_DIALS).sort()).toEqual(
      Object.values(PRESET_PERSONAS)
        .map((config) => config.name)
        .sort(),
    );
  });

  it.each([0, 1])(
    "takes the shipped levels when it was never edited (version %i)",
    (version) => {
      const shipped = PRESET_PERSONAS["isabella rodriguez"];
      const { update } = planPresetMaintenance([
        row("p-isa", "preset", asLegacy("isabella rodriguez", version)),
      ]);
      expect(update[0].config).toMatchObject({
        warmth: shipped.warmth,
        challenge: shipped.challenge,
        followUps: shipped.followUps,
        surprises: shipped.surprises,
      });
      expect(update[0].config.personalityTraits).toEqual(["my own words"]);
      expect(update[0].config).not.toHaveProperty("strictness");
    },
  );

  it("is left for reading to convert when its owner changed even one dial", () => {
    const tuned = { ...asLegacy("isabella rodriguez"), warmth: 7 };
    expect(planPresetMaintenance([row("p-isa", "preset", tuned)])).toEqual(
      NOTHING,
    );
  });

  it("is never touched when it is the user's own persona of the same name", () => {
    expect(
      planPresetMaintenance([row("u-lars", "user", asLegacy("lars petersen"))]),
    ).toEqual(NOTHING);
  });
});

describe("a preset from before they all worked in software", () => {
  const isabella = PRESET_PERSONAS["isabella rodriguez"];
  const earlier = { ...isabella, ...EARLIER_BACKGROUNDS["Isabella Rodriguez"] };

  it("covers every shipped preset", () => {
    expect(Object.keys(EARLIER_BACKGROUNDS).sort()).toEqual(
      Object.values(PRESET_PERSONAS)
        .map((config) => config.name)
        .sort(),
    );
  });

  it("takes the new job and keeps the dials its owner changed", () => {
    const { update } = planPresetMaintenance([
      row("p-isa", "preset", { ...earlier, warmth: "low" }),
    ]);
    expect(update).toEqual([
      {
        id: "p-isa",
        name: "Isabella Rodriguez",
        config: { ...isabella, warmth: "low" },
      },
    ]);
  });

  it("is left alone when its owner changed the job", () => {
    const edited = { ...earlier, seniority: "Head of Growth" };
    expect(planPresetMaintenance([row("p-isa", "preset", edited)])).toEqual(
      NOTHING,
    );
  });
});

describe("a preset with no voice gender", () => {
  it("gains the shipped one and keeps the user's other edits", () => {
    const edited = {
      ...PRESET_PERSONAS["marcus johnson"],
      warmth: "low",
      voiceGender: undefined,
    };
    const { update } = planPresetMaintenance([
      row("p-marcus", "preset", edited),
    ]);
    expect(update[0].config.voiceGender).toBe("male");
    expect(update[0].config.warmth).toBe("low");
  });
});

it("needs nothing when the library is up to date", () => {
  const library = Object.values(PRESET_PERSONAS).map((config, i) =>
    row(`p-${i}`, "preset", config),
  );
  expect(planPresetMaintenance(library)).toEqual(NOTHING);
});
