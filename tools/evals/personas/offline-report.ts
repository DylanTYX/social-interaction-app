/** The free part of the eval: the rules and prompts, identical on every run. */

import {
  DELIVERY_INSTRUCTIONS,
  DIALS,
  FOLLOW_UP_LIMIT,
} from "@/modules/personas/domain/dials";
import { sampleReply } from "@/modules/personas/domain/sample-reply";

import {
  BASE_DIALS,
  measureAllDials,
  simulateInterviews,
} from "./dial-effects";
import { provenanceLine } from "../lib/provenance";
import { formatNumber, printBanner } from "../lib/report";

export function measureOffline() {
  return {
    base: { dials: BASE_DIALS, effect: simulateInterviews(BASE_DIALS) },
    dials: measureAllDials(),
  };
}

export type OfflineResult = ReturnType<typeof measureOffline>;

const printSection = (label: string) => console.log(`\n--- ${label} ---`);

export function printOffline({ base, dials }: OfflineResult): void {
  printBanner("RULES ONLY — no API calls, identical on every run");
  console.log(provenanceLine("npm run eval:personas"));

  printSection("one dial at a time, per simulated interview of 8 answers");
  console.log(
    `  others at: ${Object.entries(base.dials)
      .map(([dial, level]) => `${dial} ${level}`)
      .join(", ")}`,
  );
  console.log(
    `\n  ${"".padEnd(18)}new topics   surprises   claims quoted back`,
  );
  for (const { dial, levels } of dials) {
    for (const { level, effect } of levels) {
      console.log(
        `  ${`${DIALS[dial].label} ${level}`.padEnd(18)}` +
          `${formatNumber(effect.newTopics).padStart(10)}` +
          `${formatNumber(effect.surprises).padStart(12)}` +
          `${formatNumber(effect.quotedClaims).padStart(21)}`,
      );
    }
  }

  printSection("which moves get used, with every dial at its base level");
  for (const [strategy, share] of base.effect.moves) {
    console.log(
      `  ${strategy.padEnd(22)} ${(share * 100).toFixed(1).padStart(5)}%`,
    );
  }

  printSection("what the interviewer is told");
  for (const dial of ["warmth", "challenge"] as const) {
    for (const [level, instruction] of Object.entries(
      DELIVERY_INSTRUCTIONS[dial],
    )) {
      console.log(`  ${`${dial} ${level}`.padEnd(18)} ${instruction}`);
    }
  }
  for (const [level, limit] of Object.entries(FOLLOW_UP_LIMIT)) {
    console.log(
      `  ${`followUps ${level}`.padEnd(18)} not told: the app changes the topic after ${limit}`,
    );
  }

  printSection("the same reply at each level, as the app previews it");
  for (const { dial, levels } of dials) {
    for (const { level } of levels) {
      console.log(
        `  ${`${dial} ${level}`.padEnd(18)} ${sampleReply({ ...base.dials, [dial]: level })}`,
      );
    }
  }
}
