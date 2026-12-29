/** A miniature of the request each call site sends. */

import { completionParams } from "@/shared/llm/model-params";
import {
  ANALYZER_MODEL,
  COACH_MODEL,
  EMBEDDING_MODEL,
  INTERVIEWER_MODEL,
  JD_CLEAN_MODEL,
  JUDGE_MODEL,
  MODEL_RETIREMENTS,
  SUMMARY_MODEL,
} from "@/shared/llm/models";

export interface SiteModels {
  interviewer: string;
  coach: string;
  analyzer: string;
  summary: string;
  jdClean: string;
  judge: string;
  embedding: string;
}

export interface CheckRequest {
  site: string;
  model: string;
  url: string;
  body: Record<string, unknown>;
  /** True when the reply is an event stream. */
  stream: boolean;
  /** True when the reply must parse as JSON. */
  expectsJson: boolean;
}

const CHAT_URL = "https://api.openai.com/v1/chat/completions";
const EMBEDDINGS_URL = "https://api.openai.com/v1/embeddings";

/** The models the app runs today, with any env override applied. */
export function currentModels(): SiteModels {
  return {
    interviewer: INTERVIEWER_MODEL,
    coach: COACH_MODEL,
    analyzer: ANALYZER_MODEL,
    summary: SUMMARY_MODEL,
    jdClean: JD_CLEAN_MODEL,
    judge: JUDGE_MODEL,
    embedding: EMBEDDING_MODEL,
  };
}

/** The models the defaults would move to, from `MODEL_RETIREMENTS`. */
export function candidateModels(current = currentModels()): SiteModels {
  const next = (model: string) => MODEL_RETIREMENTS[model]?.candidate ?? model;
  return {
    interviewer: next(current.interviewer),
    coach: next(current.coach),
    analyzer: next(current.analyzer),
    summary: next(current.summary),
    jdClean: next(current.jdClean),
    judge: next(current.judge),
    embedding: current.embedding,
  };
}

const SAY_OK_JSON = [
  {
    role: "system",
    content: 'Reply with one JSON object and nothing else: {"ok": true}.',
  },
  { role: "user", content: "Say ok." },
];
const SAY_OK = [
  { role: "system", content: "Reply with one short word." },
  { role: "user", content: "Say ok." },
];

/**
 * One request per call site, with the parameters of the file named beside it.
 */
export function buildChecks(models: SiteModels): CheckRequest[] {
  return [
    {
      // interview/server/interviewer-model.ts
      site: "interviewer",
      model: models.interviewer,
      url: CHAT_URL,
      stream: true,
      expectsJson: false,
      body: {
        model: models.interviewer,
        messages: SAY_OK,
        stream: true,
        stream_options: { include_usage: true },
        ...completionParams(models.interviewer, {
          temperature: 0.7,
          maxTokens: 24,
          reasoningEffort: "minimal",
        }),
        prompt_cache_key: "model-check:interviewer",
      },
    },
    {
      // coaching/domain/coach-prompt.ts
      site: "coach",
      model: models.coach,
      url: CHAT_URL,
      stream: false,
      expectsJson: true,
      body: {
        model: models.coach,
        ...completionParams(models.coach, {
          temperature: 0.5,
          maxTokens: 24,
          reasoningEffort: "low",
        }),
        response_format: { type: "json_object" },
        prompt_cache_key: "model-check:coach",
        messages: SAY_OK_JSON,
      },
    },
    {
      // assessment/domain/response-analyzer.ts
      site: "assessor",
      model: models.analyzer,
      url: CHAT_URL,
      stream: false,
      expectsJson: true,
      body: {
        model: models.analyzer,
        prompt_cache_key: "model-check:analyzer",
        messages: SAY_OK_JSON,
        ...completionParams(models.analyzer, {
          temperature: 0.1,
          maxTokens: 24,
          reasoningEffort: "minimal",
        }),
        response_format: { type: "json_object" },
      },
    },
    {
      // interview/server/rolling-summary.ts
      site: "summary",
      model: models.summary,
      url: CHAT_URL,
      stream: false,
      expectsJson: false,
      body: {
        model: models.summary,
        messages: SAY_OK,
        ...completionParams(models.summary, {
          temperature: 0.2,
          maxTokens: 24,
        }),
        prompt_cache_key: "model-check:summary",
      },
    },
    {
      // documents/server/job-description-cleanup.ts
      site: "jd tidy-up",
      model: models.jdClean,
      url: CHAT_URL,
      stream: false,
      expectsJson: true,
      body: {
        model: models.jdClean,
        ...completionParams(models.jdClean, { temperature: 0, maxTokens: 24 }),
        response_format: { type: "json_object" },
        messages: SAY_OK_JSON,
      },
    },
    {
      // tools/evals/lib/openai.ts
      site: "eval judge",
      model: models.judge,
      url: CHAT_URL,
      stream: false,
      expectsJson: true,
      body: {
        model: models.judge,
        ...completionParams(models.judge, { temperature: 0, maxTokens: 24 }),
        response_format: { type: "json_object" },
        messages: SAY_OK_JSON,
      },
    },
    {
      // shared/llm/embeddings.ts
      site: "embeddings",
      model: models.embedding,
      url: EMBEDDINGS_URL,
      stream: false,
      expectsJson: false,
      body: { model: models.embedding, input: "ok" },
    },
  ];
}
