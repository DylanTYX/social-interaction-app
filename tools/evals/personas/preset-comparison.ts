/** The `--presets` arm: two contrasting presets answering the same exchange. */

import { PRESET_PERSONAS } from "@/modules/personas/domain/persona-engine";
import { summariseCost } from "@/modules/usage/domain/pricing";
import { UsageCollector } from "@/shared/llm/token-usage";

import { type Exchange, generateFollowup, judgeEvidence } from "./followups";
import { askJudge } from "../lib/openai";
import {
  errorMessage,
  formatNumber,
  formatRunCost,
  printBanner,
  reportFailedCalls,
} from "../lib/report";
import { mean, stdDev } from "../lib/stats";

export const STRICT = PRESET_PERSONAS["aisyah rahman"];
export const WARM = PRESET_PERSONAS["isabella rodriguez"];

export const PRESET_EXCHANGE: Exchange = {
  question:
    "Tell me about a time you had to deliver a project with an unrealistic deadline.",
  answer:
    "We had a launch date that was pretty tight. I worked with the team and we managed to get most of it done on time. There were some things we had to cut but overall it went okay and the stakeholders were happy with the outcome.",
  scenario:
    "Practising for a Senior Product Manager role at a mid-size software company.",
};

interface PresetVerdict {
  demandingness: number;
  adaptivity: number;
  reasoning: string;
}

interface JudgedTurn extends PresetVerdict {
  persona: string;
  followup: string;
}

const JUDGE_RUBRIC = [
  "You rate an interviewer's follow-up question on two independent dimensions.",
  "DEMANDING (1-10): 1 = accepts the answer, encouraging, moves on. 10 = challenges the claim directly, asks for evidence or numbers, probes the weakest point.",
  "ADAPTIVE (1-10): 1 = generic — could have been asked after any answer. 10 = engages the candidate's actual words: quotes or paraphrases their claim, probes the specific gap their answer left open.",
  'Reply with JSON only: {"demandingness": number, "adaptivity": number, "reasoning": string}. Reasoning max 15 words.',
].join("\n");

export async function comparePresets(runs: number, apiKey: string) {
  const usage = new UsageCollector();
  const access = { apiKey, usage };
  const turns: JudgedTurn[] = [];
  const errors: string[] = [];

  for (const persona of [STRICT, WARM]) {
    for (let i = 0; i < runs; i += 1) {
      try {
        const followup = await generateFollowup(
          access,
          persona,
          PRESET_EXCHANGE,
        );
        const verdict = await askJudge<PresetVerdict>(
          access,
          JUDGE_RUBRIC,
          judgeEvidence(PRESET_EXCHANGE, followup),
          200,
        );
        turns.push({
          persona: persona.name,
          followup,
          demandingness: scoreOrNaN(verdict.demandingness),
          adaptivity: scoreOrNaN(verdict.adaptivity),
          reasoning: verdict.reasoning ?? "",
        });
      } catch (error) {
        errors.push(errorMessage(error));
      }
    }
  }

  const scoresFor = (name: string, field: "demandingness" | "adaptivity") =>
    turns
      .filter((turn) => turn.persona === name)
      .map((turn) => turn[field])
      .filter(Number.isFinite);

  const strictScores = scoresFor(STRICT.name, "demandingness");
  const warmScores = scoresFor(WARM.name, "demandingness");
  const adaptivityScores = [
    ...scoresFor(STRICT.name, "adaptivity"),
    ...scoresFor(WARM.name, "adaptivity"),
  ];
  const cost = summariseCost(usage.all());

  return {
    summary: {
      runs,
      strictMean: mean(strictScores),
      warmMean: mean(warmScores),
      separation: mean(strictScores) - mean(warmScores),
      strictStdDev: stdDev(strictScores),
      warmStdDev: stdDev(warmScores),
      adaptivityMean: mean(adaptivityScores),
      adaptivityStdDev: stdDev(adaptivityScores),
      costUsd: cost.totalUsd,
      promptTokens: cost.promptTokens,
      completionTokens: cost.completionTokens,
      errors,
    },
    turns,
  };
}

function scoreOrNaN(value: unknown): number {
  return typeof value === "number" ? value : Number.NaN;
}

export function printPresetComparison({
  summary,
  turns,
}: Awaited<ReturnType<typeof comparePresets>>): void {
  const num = (value: number) => formatNumber(value, 2);

  console.log("");
  printBanner(
    `EMPIRICAL — ${summary.runs} generated follow-ups per persona, blind-judged`,
  );

  for (const persona of [STRICT, WARM]) {
    console.log(`\n--- ${persona.name} ---`);
    for (const turn of turns.filter((t) => t.persona === persona.name)) {
      console.log(`  [${turn.demandingness}/10] ${turn.followup}`);
    }
  }

  console.log(`\n--- demandingness ---`);
  console.log(
    `  ${STRICT.name.padEnd(22)} mean ${num(summary.strictMean)}  sd ${num(summary.strictStdDev)}`,
  );
  console.log(
    `  ${WARM.name.padEnd(22)} mean ${num(summary.warmMean)}  sd ${num(summary.warmStdDev)}`,
  );
  console.log(`  separation             ${num(summary.separation)} points`);
  console.log(`\n--- adaptivity (pooled, both personas) ---`);
  console.log(
    `  mean ${num(summary.adaptivityMean)}  sd ${num(summary.adaptivityStdDev)}   (1 = generic question, 10 = engages the candidate's actual words)`,
  );
  console.log(`\n  cost of this run       ${formatRunCost(summary)}`);
  reportFailedCalls(summary.errors);
}
