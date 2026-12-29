import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { parseModelJson } from "@/shared/lib/model-json";
import { completionParams } from "@/shared/llm/model-params";
import { ANALYZER_MODEL } from "@/shared/llm/models";
import type { UsageCollector } from "@/shared/llm/token-usage";

import { buildAnalysisPrompt } from "./analysis-prompt";
import { type CriterionLevels, overallScore, readCriteria } from "./criteria";
import { rubricFor } from "./rubrics";
import { detectBehavioralSignals, type LanguageSignals } from "./text-metrics";
import { weightedLevels } from "./weighted-levels";

/** Low, so the same answer gets nearly the same marks each time. */
const ANALYZER_TEMPERATURE = 0.1;
const ANALYZER_MAX_TOKENS = 600;
/** For the retry when the first reply is cut off. */
const ANALYZER_RETRY_MAX_TOKENS = 1200;

export interface AnalysisResult {
  /** 0-100: the mean of the criteria that applied, times 20. */
  overallScore: number;
  roundType: InterviewRoundType;
  criteria: CriterionLevels;
  strengths: string[];
  gaps: string[];
  /** The one change that would improve the answer most. */
  nextStep: string | null;
  followupTopics: string[];
  languageSignals: LanguageSignals;
}

interface AnalyzeResponseOptions {
  /** Formatted job description excerpts to score the answer against. */
  jobContext?: string | null;
  roundType?: InterviewRoundType;
  /** Records this call's token usage when supplied. */
  usage?: UsageCollector;
}

const MAX_NOTE_CHARS = 200;
const MAX_NOTES = 3;

/**
 * Notes go back into later prompts, so they are kept to short single lines in
 * case an answer tricked the analyzer into writing instructions.
 */
export function sanitizeNotes(value: unknown): string[] {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item): item is string => typeof item === "string")
    .map((item) => item.replace(/\s+/g, " ").trim().slice(0, MAX_NOTE_CHARS))
    .filter(Boolean)
    .slice(0, MAX_NOTES);
}

interface AnalyzerReply {
  usage?: Parameters<UsageCollector["record"]>[2];
  choices?: Array<{
    finish_reason?: string;
    message?: { content?: string };
    logprobs?: { content?: unknown } | null;
  }>;
}

/** Cleared if the model refuses to report how likely each token was. */
let modelReportsLikelihoods = true;

async function requestAnalysis(
  apiKey: string,
  request: Record<string, unknown>,
): Promise<AnalyzerReply> {
  const send = (extra: Record<string, unknown>) =>
    fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({ ...request, ...extra }),
    });

  let response = await send(
    modelReportsLikelihoods ? { logprobs: true, top_logprobs: 5 } : {},
  );
  if (response.status === 400 && modelReportsLikelihoods) {
    response = await send({});
    if (response.ok) {
      modelReportsLikelihoods = false;
      console.warn(
        `${ANALYZER_MODEL} does not report token likelihoods; marks will be whole levels.`,
      );
    }
  }
  if (!response.ok) throw new Error(`OpenAI API error: ${response.status}`);
  return response.json();
}

export async function analyzeResponse(
  candidateResponse: string,
  question: string,
  openaiApiKey: string,
  options: AnalyzeResponseOptions = {},
): Promise<AnalysisResult> {
  const jobContext = options.jobContext?.trim();
  const jobContextBlock = jobContext
    ? `\n\nROLE CONTEXT (use this to judge how the answer relates to the role, but do NOT invent details that are not in the answer):\n${jobContext}`
    : "";

  const roundType = options.roundType ?? "behavioral";
  const { staticScaffold, variable } = buildAnalysisPrompt(
    candidateResponse,
    question,
    jobContextBlock,
    roundType,
  );

  const callAnalyzer = async (maxTokens: number) => {
    const reply = await requestAnalysis(openaiApiKey, {
      model: ANALYZER_MODEL,
      prompt_cache_key: `analyzer:${roundType}`,
      messages: [
        {
          role: "system",
          content:
            "You are an experienced interview assessor. You mark precisely and consistently against written descriptions, and you always reply with a single valid JSON object and nothing else.\n\n" +
            staticScaffold,
        },
        { role: "user", content: variable },
      ],
      ...completionParams(ANALYZER_MODEL, {
        temperature: ANALYZER_TEMPERATURE,
        maxTokens,
        reasoningEffort: "minimal",
      }),
      response_format: { type: "json_object" },
    });
    options.usage?.record("analyzer", ANALYZER_MODEL, reply.usage);
    const choice = reply.choices?.[0];
    if (!choice) throw new Error("Analyzer returned no choices.");
    return choice;
  };

  try {
    let choice = await callAnalyzer(ANALYZER_MAX_TOKENS);
    if (choice.finish_reason === "length") {
      console.warn(
        `Analyzer truncated at ${ANALYZER_MAX_TOKENS} tokens; retrying at ${ANALYZER_RETRY_MAX_TOKENS}.`,
      );
      choice = await callAnalyzer(ANALYZER_RETRY_MAX_TOKENS);
      if (choice.finish_reason === "length") {
        throw new Error(
          `Analyzer response was truncated even at ${ANALYZER_RETRY_MAX_TOKENS} tokens (finish_reason=length).`,
        );
      }
    }

    const reply = parseReply(choice.message?.content ?? "");
    const criteria = markCriteria(roundType, reply, choice.logprobs?.content);
    const overall = overallScore(criteria);
    if (overall === null) {
      throw new Error(
        "Analyzer response has no criterion levels; treating the answer as unscored.",
      );
    }

    return {
      overallScore: overall,
      roundType,
      criteria,
      strengths: sanitizeNotes(reply.strengths),
      gaps: sanitizeNotes(reply.gaps),
      nextStep: sanitizeNotes([reply.nextStep])[0] ?? null,
      followupTopics: sanitizeNotes(reply.followupTopics),
      languageSignals: detectBehavioralSignals(candidateResponse),
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error during analysis";
    throw new Error(`Response analysis failed: ${errorMessage}`);
  }
}

function parseReply(content: string): Record<string, unknown> {
  let value: unknown;
  try {
    value = parseModelJson(content).value;
  } catch {
    // Quotes only the start, because the reply may repeat the answer.
    throw new Error(
      `Failed to parse analyzer response as JSON (${content.length} chars, starts with ${JSON.stringify(content.slice(0, 40))}).`,
    );
  }
  return value && typeof value === "object"
    ? (value as Record<string, unknown>)
    : {};
}

/** The levels in the reply, refined by the token likelihoods when present. */
function markCriteria(
  roundType: InterviewRoundType,
  reply: Record<string, unknown>,
  tokens: unknown,
): CriterionLevels {
  const whole = readCriteria(roundType, { criteria: reply.criteria ?? {} });
  const weighted = weightedLevels(
    tokens,
    rubricFor(roundType).map(({ key }) => key),
  );
  return Object.fromEntries(
    Object.entries(whole).map(([key, level]) => [
      key,
      level === null ? null : Math.round((weighted[key] ?? level) * 100) / 100,
    ]),
  );
}
