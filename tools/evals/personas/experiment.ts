/** Generates follow-ups at each dial setting and has a blind judge rate them. */

import { INTERVIEWER_MODEL, JUDGE_MODEL } from "@/shared/llm/models";
import { UsageCollector } from "@/shared/llm/token-usage";

import {
  analyseDial,
  describeShape,
  type DialResult,
  type Followup,
  scoresOn,
} from "./experiment-analysis";
import {
  buildCells,
  HELD_CONSTANT,
  JUDGE_AXES,
  type JudgeAxis,
  JUDGED_DIALS,
  noteFor,
} from "./experiment-design";
import { generateFollowup, judgeEvidence } from "./followups";
import { askJudge, type OpenAIAccess } from "../lib/openai";
import { errorMessage } from "../lib/report";
import { mean, stdDev } from "../lib/stats";

const JUDGE_RUBRIC = [
  "You rate one interviewer follow-up question on four independent dimensions.",
  "Rate each on its own. A question can be high on several or low on all.",
  "",
  "DEMANDINGNESS (1-10): 1 = accepts the answer and moves on. 10 = challenges the claim, asks for evidence, numbers or the weakest point.",
  "SUPPORTIVENESS (1-10): 1 = cold, clipped, no acknowledgement. 10 = warm, encouraging, explicitly makes space for the candidate.",
  "ADAPTIVITY (1-10): 1 = generic, could follow any answer. 10 = engages this candidate's actual words and the specific gap they left.",
  "TOPIC SHIFT (1-10): what is this question about? 1-3 = the same project the candidate just described. 4-6 = the same project, but a hypothetical change to it the candidate did not raise. 7-10 = a different subject, situation or competency altogether.",
  "",
  'Reply with JSON only: {"demandingness": number, "supportiveness": number, "adaptivity": number, "topicShift": number, "reasoning": string}. Reasoning max 15 words.',
].join("\n");

async function judgeFollowup(
  access: OpenAIAccess,
  followup: string,
): Promise<{ scores: Record<JudgeAxis, number>; reasoning: string }> {
  const verdict = await askJudge<
    Record<JudgeAxis, number> & { reasoning: string }
  >(access, JUDGE_RUBRIC, judgeEvidence(HELD_CONSTANT, followup), 220);

  return {
    scores: Object.fromEntries(
      JUDGE_AXES.map((axis) => {
        const score = verdict[axis];
        return [axis, typeof score === "number" ? score : Number.NaN];
      }),
    ) as Record<JudgeAxis, number>,
    reasoning: verdict.reasoning ?? "",
  };
}

interface ExperimentResult {
  runs: number;
  model: string;
  judgeModel: string;
  dials: DialResult[];
  control: { axis: JudgeAxis; mean: number; stdDev: number }[];
  followups: Followup[];
  errors: string[];
}

export async function runExperiment(
  runs: number,
  apiKey: string,
  onProgress: (line: string) => void,
): Promise<ExperimentResult & { usage: UsageCollector }> {
  const usage = new UsageCollector();
  const access = { apiKey, usage };
  const followups: Followup[] = [];
  const errors: string[] = [];
  const cells = buildCells();

  for (const [index, cell] of cells.entries()) {
    onProgress(`  [${index + 1}/${cells.length}] ${cell.label}`);
    for (let run = 0; run < runs; run += 1) {
      try {
        const steering = noteFor(cell, run);
        const text = await generateFollowup(
          access,
          cell.persona,
          HELD_CONSTANT,
          steering?.note,
        );
        const { scores, reasoning } = await judgeFollowup(access, text);
        followups.push({
          cell: cell.label,
          dial: cell.dial,
          level: cell.level,
          run,
          strategy: steering?.strategy ?? null,
          text,
          scores,
          shape: describeShape(text),
          reasoning,
        });
      } catch (error) {
        errors.push(`${cell.label} run ${run}: ${errorMessage(error)}`);
      }
    }
  }

  return {
    runs,
    model: INTERVIEWER_MODEL,
    judgeModel: JUDGE_MODEL,
    dials: JUDGED_DIALS.map((dial) => analyseDial(dial, followups)),
    control: JUDGE_AXES.map((axis) => {
      const values = scoresOn(
        axis,
        followups.filter((row) => row.level === null),
      );
      return { axis, mean: mean(values), stdDev: stdDev(values) };
    }),
    followups,
    errors,
    usage,
  };
}
