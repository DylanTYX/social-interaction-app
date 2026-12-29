import { modelFamily } from "./model-params";

export const INTERVIEWER_MODEL =
  process.env.INTERVIEWER_MODEL ?? "gpt-5.6-luna";

export const COACH_MODEL = process.env.COACH_MODEL ?? "gpt-5.6-luna";

export const ANALYZER_MODEL = process.env.ANALYZER_MODEL ?? "gpt-6-luna";

export const SUMMARY_MODEL = process.env.SUMMARY_MODEL ?? "gpt-6-luna";
export const JD_CLEAN_MODEL = process.env.JD_CLEAN_MODEL ?? "gpt-6-luna";

export const EMBEDDING_MODEL = "text-embedding-3-small";

/** For the evaluation tools only; the app never calls it. */
export const JUDGE_MODEL = process.env.JUDGE_MODEL ?? "gpt-6-luna";

/**
 * A warning when the judge shares a generation with the model it rates, else
 * null.
 */
export function judgeWarning(judged: string, role: string): string | null {
  if (modelFamily(JUDGE_MODEL) !== modelFamily(judged)) return null;
  return `warning: the judge (${JUDGE_MODEL}) is the same generation as the ${role} (${judged}); set JUDGE_MODEL to another family before quoting this run.`;
}

interface ModelRetirement {
  /** The day the model stops answering (ISO date). */
  shutdown: string;
  /** The model OpenAI names as the replacement. */
  replacement: string;
  /** The model this project would move to, which may be a cheaper one. */
  candidate: string;
}

/** Announced shutdowns, keyed by undated model alias. */
export const MODEL_RETIREMENTS: Record<string, ModelRetirement> = {
  "gpt-5-mini": {
    shutdown: "2026-12-11",
    replacement: "gpt-5.6-terra",
    candidate: "gpt-5.6-luna",
  },
  "gpt-4o-mini": {
    shutdown: "2027-01-14",
    replacement: "gpt-6-luna",
    candidate: "gpt-6-luna",
  },
};

export function retirementNotice(model: string): string | null {
  const retirement = MODEL_RETIREMENTS[model];
  if (!retirement) return null;
  return `${model} retires on ${retirement.shutdown}; the candidate replacement is ${retirement.candidate}`;
}
