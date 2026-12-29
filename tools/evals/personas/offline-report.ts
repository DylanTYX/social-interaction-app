/** The free part of the eval: prompts and dials, identical on every run. */

import { estimateFollowupDifficulty } from "@/modules/interview/domain/decision-engine";
import {
  generatePersonaPrompt,
  type PersonaConfig,
} from "@/modules/personas/domain/persona-engine";

import { DIAL_CONSUMERS } from "./dial-consumers";
import { MIDDLING, SWEEP_TURNS } from "./dial-readings";
import { PRESET_EXCHANGE, STRICT, WARM } from "./preset-comparison";
import { strategyCoverage } from "./strategy-coverage";
import {
  type DialSweep,
  pushbackThresholds,
  sweepAllDials,
  sweepStyles,
} from "./sweeps";
import { provenanceLine } from "../lib/provenance";
import { printBanner } from "../lib/report";

/** The only published figure found for how often an LLM interviewer probes. */
const PROBE_BASELINE = "4.9% (arXiv 2608.10412)";

/** Lines present in one persona's prompt and absent from the other's. */
function promptDiff(
  a: string,
  b: string,
): { onlyA: string[]; onlyB: string[] } {
  const linesA = a.split("\n").filter(Boolean);
  const linesB = b.split("\n").filter(Boolean);
  return {
    onlyA: linesA.filter((line) => !linesB.includes(line)),
    onlyB: linesB.filter((line) => !linesA.includes(line)),
  };
}

function difficultyFor(persona: PersonaConfig): number {
  return estimateFollowupDifficulty(MIDDLING, {
    personaName: persona.name,
    strictness: persona.strictness,
    warmth: persona.warmth,
  });
}

export function measureOffline() {
  return {
    diff: promptDiff(
      generatePersonaPrompt(STRICT),
      generatePersonaPrompt(WARM),
    ),
    difficulty: { strict: difficultyFor(STRICT), warm: difficultyFor(WARM) },
    dials: sweepAllDials(),
    styles: sweepStyles(),
    pushbackSwitch: pushbackThresholds(),
    coverage: strategyCoverage(),
    probeBaseline: PROBE_BASELINE,
  };
}

export type OfflineResult = ReturnType<typeof measureOffline>;

const printSection = (label: string) => console.log(`\n--- ${label} ---`);

/** One dial's sweep as an aligned table, then how many steps it resolves. */
function printDialSweep(sweep: DialSweep) {
  const consumers = DIAL_CONSUMERS[sweep.dial];
  const widths = consumers.map((consumer) =>
    Math.max(
      consumer.name.length,
      consumer.kind.length + 2,
      ...sweep.points.map((point) => point.readings[consumer.name].length),
    ),
  );

  printSection(sweep.dial);
  console.log(
    `      ${consumers.map((c, i) => c.name.padEnd(widths[i])).join("  ")}`.trimEnd(),
  );
  console.log(
    `      ${consumers.map((c, i) => `(${c.kind})`.padEnd(widths[i])).join("  ")}`.trimEnd(),
  );
  for (const point of sweep.points) {
    const cells = consumers.map((c, i) =>
      point.readings[c.name].padEnd(widths[i]),
    );
    console.log(
      `  ${String(point.value).padStart(2)}  ${cells.join("  ")}`.trimEnd(),
    );
  }

  const plateaus = sweep.plateaus.length
    ? sweep.plateaus.join(", ")
    : "none — every step differs";
  const perConsumer = consumers
    .map((consumer) => `${consumer.name} ${sweep.perConsumer[consumer.name]}`)
    .join(", ");
  console.log(
    `      distinct behaviour: ${sweep.distinctQuestioning} of 10` +
      `   spoken: ${sweep.distinctExperienced} of 10` +
      `   with readouts: ${sweep.distinctOutcomes} of 10`,
  );
  console.log(`      per consumer: ${perConsumer}`);
  console.log(`      identical runs: ${plateaus}`);
  for (const consumer of consumers) {
    if (consumer.kind !== "unused") continue;
    console.log(`      note: ${consumer.name} — ${consumer.source}`);
  }
}

function printPresetDifferences({ diff, difficulty }: OfflineResult) {
  console.log(`\nHeld constant across both arms:`);
  console.log(`  question  ${PRESET_EXCHANGE.question}`);
  console.log(`  answer    ${PRESET_EXCHANGE.answer.slice(0, 68)}...`);

  for (const [persona, lines] of [
    [STRICT, diff.onlyA],
    [WARM, diff.onlyB],
  ] as const) {
    printSection(`${persona.name} (${persona.communicationStyle})`);
    console.log(
      `  strictness ${persona.strictness} · warmth ${persona.warmth} · pace ${persona.pace} · pushback ${persona.pushback}`,
    );
    for (const line of lines) console.log(`  + ${line}`);
  }

  printSection("follow-up difficulty on the SAME answer");
  console.log(`  ${STRICT.name.padEnd(22)} ${difficulty.strict}/10`);
  console.log(`  ${WARM.name.padEnd(22)} ${difficulty.warm}/10`);
  console.log(
    `  difference             ${difficulty.strict - difficulty.warm} points`,
  );
}

function printDials({ dials }: OfflineResult) {
  console.log("");
  printBanner("ONE DIAL AT A TIME — others held at 5, swept 1 to 10");
  console.log(
    "  Two presets differ on every dial, so a difference between them cannot",
  );
  console.log(
    "  be attributed. These sweeps move one number and read every consumer of",
  );
  console.log(
    "  it. 'questioning' changes what is asked, 'delivery' how it is spoken,",
  );
  console.log(
    "  'readout' only a number on screen, and 'instruction' the text the model",
  );
  console.log(
    "  is handed — which states the dial's value, so it differs at all ten steps",
  );
  console.log("  by construction and is shown but never counted.");

  for (const sweep of dials) printDialSweep(sweep);

  console.log(
    `\n      probe-rate baseline: default LLM interviewers deepen on ${PROBE_BASELINE}`,
  );
}

function printStyles({ styles, pushbackSwitch }: OfflineResult) {
  printSection(
    `questioning style over ${SWEEP_TURNS} seeded fine-answer turns`,
  );
  for (const row of styles) {
    const mix = Object.entries(row.moveMix)
      .sort((a, b) => b[1] - a[1])
      .map(([move, count]) => `${move} ${count}`)
      .join("  ");
    console.log(
      `  ${row.style.padEnd(15)} curveballs ${(row.curveballRate * 100).toFixed(0).padStart(3)}%   ${mix}`,
    );
  }

  printSection("where pushback's twist switch sits, per style");
  console.log(
    "  twistScore = pushback - 5 + styleBias, so the same dial value means a",
  );
  console.log("  different interview under a different style.");
  for (const row of pushbackSwitch) {
    console.log(
      `  ${row.style.padEnd(15)} all pivots up to ${String(row.allPivotUntil ?? "—").padStart(2)}` +
        `   all twists from ${String(row.allTwistFrom ?? "—").padStart(2)}`,
    );
  }
}

function printCoverage({ coverage }: OfflineResult) {
  printSection(`which moves get used, over ${coverage.decisions} decisions`);
  console.log("  Eight answer qualities x six styles x three depths x three");
  console.log(
    "  unpredictability settings. The question is whether the interviewer has",
  );
  console.log("  more than one move, and whether a dial can reach it.");
  for (const [strategy, share] of Object.entries(coverage.shares)) {
    console.log(
      `  ${strategy.padEnd(22)} ${(share * 100).toFixed(1).padStart(5)}%  ${"█".repeat(Math.round(share * 60))}`,
    );
  }
  console.log(
    `\n  ${coverage.distinctStrategies} of 9 strategies used. But within one answer quality the move is`,
  );
  console.log(
    "  near-fixed: a weakness outranks a dial, by design. Variety across an",
  );
  console.log(
    "  interview comes from the answers changing, not from the dials.",
  );
  for (const row of coverage.byQuality) {
    console.log(`  ${row.label.padEnd(24)} ${row.strategies.join(", ")}`);
  }
}

export function printOffline(result: OfflineResult): void {
  printBanner("DETERMINISTIC — no API calls, identical on every run");
  console.log(provenanceLine("npm run eval:personas"));
  printPresetDifferences(result);
  printDials(result);
  printStyles(result);
  printCoverage(result);
}
