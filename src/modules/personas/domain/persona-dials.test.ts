import { describe, expect, it } from "vitest";

import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideInterviewAction } from "@/modules/interview/domain/decision-engine";

import { describeDial, type PersonaDialKey } from "./persona-dials";
import { generatePersonaPrompt, type PersonaConfig } from "./persona-engine";
import {
  DIAL_VALUES,
  neutralPersona,
} from "../../../../tools/evals/personas/dial-consumers";
import { probeRate } from "../../../../tools/evals/personas/dial-readings";

/** Values 1-10 grouped by the label they are given, as "1,2,3" keys. */
function partitionByLabel(dial: PersonaDialKey): string[] {
  const groups = new Map<string, number[]>();
  for (const value of DIAL_VALUES) {
    const { label } = describeDial(dial, value);
    groups.set(label, [...(groups.get(label) ?? []), value]);
  }
  return [...groups.values()].map((values) => values.join(","));
}

/** Values 1-10 grouped by the sentence the interviewer is actually given. */
function partitionByPrompt(dial: PersonaDialKey, extract: RegExp): string[] {
  const groups = new Map<string, number[]>();
  for (const value of DIAL_VALUES) {
    const persona = { ...neutralPersona(), [dial]: value } as PersonaConfig;
    const match = generatePersonaPrompt(persona).match(extract);
    const key = match?.[1] ?? match?.[0] ?? "none";
    groups.set(key, [...(groups.get(key) ?? []), value]);
  }
  return [...groups.values()].map((values) => values.join(","));
}

/** The lowest value of each label, in ascending order. */
function bandStarts(dial: PersonaDialKey) {
  return DIAL_VALUES.filter((v) => describeDial(dial, v).from === v);
}

describe("labels match the interviewer's own instructions", () => {
  const cases: [PersonaDialKey, RegExp][] = [
    [
      "strictness",
      /you (?:have high expectations and won't tolerate mediocrity|have moderate standards|are flexible and understanding)/,
    ],
    [
      "warmth",
      /(warm and encouraging|professional and neutral|reserved and formal)\./,
    ],
    ["pace", /Pace: ([a-z]+(?: and [a-z]+)?) \(/],
    ["pushback", /Pushback: ([a-z]+) \(/],
  ];

  for (const [dial, pattern] of cases) {
    it(`${dial}: every label covers exactly one prompt band`, () => {
      expect(partitionByLabel(dial)).toEqual(partitionByPrompt(dial, pattern));
    });
  }
});

describe("labels the prompt does not carry are still tied to behaviour", () => {
  it("probing depth labels rise with the share of claims probed", () => {
    const rates = bandStarts("probingDepth").map(probeRate);
    for (let i = 1; i < rates.length; i += 1) {
      expect(rates[i]).toBeGreaterThan(rates[i - 1]);
    }
    // The top band is labelled "Every claim".
    expect(rates[rates.length - 1]).toBe(1);
  });

  it("unpredictability labels rise with the share of turns that curveball", () => {
    const measure = (value: number) => {
      let fired = 0;
      for (let turn = 0; turn < 200; turn += 1) {
        const outcome = decideInterviewAction(makeAnalysis(), {
          personaName: "label-check",
          questioningStyle: "conversational",
          unpredictability: value,
          seed: { sessionId: "label-check", turnIndex: turn },
          uncoveredCompetency: "how they handle production incidents",
        });
        if (
          outcome.strategy === "PIVOT_TOPIC" ||
          outcome.strategy === "HYPOTHETICAL_TWIST"
        ) {
          fired += 1;
        }
      }
      return fired / 200;
    };

    const rates = bandStarts("unpredictability").map(measure);
    for (let i = 1; i < rates.length; i += 1) {
      expect(rates[i]).toBeGreaterThan(rates[i - 1]);
    }
    // The bottom band is labelled "Never".
    expect(rates[0]).toBe(0);
  });
});
