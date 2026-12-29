import { type Criterion, rubricFor } from "@/modules/assessment/domain/rubrics";
import { formatSignalLines } from "@/modules/assessment/domain/text-metrics";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { completionParams } from "@/shared/llm/model-params";
import { COACH_MODEL } from "@/shared/llm/models";
import type { OpenAIUsage, UsageCollector } from "@/shared/llm/token-usage";
import {
  UNTRUSTED_ANSWER_RULE,
  untrustedBlock,
} from "@/shared/llm/untrusted-content";

import type { AnswerMode } from "./coach-contract";
import {
  type CoachParseResult,
  MAX_TIPS,
  MIN_TIPS,
  parseCoachResult,
} from "./coach-result";
import { COACH_RUBRICS } from "./coach-rubric";

/** Higher than the analyzer's, because rewriting needs some variety. */
const COACH_TEMPERATURE = 0.5;

export const COACH_MAX_TOKENS = 1000;

const OPENAI_API_URL = "https://api.openai.com/v1/chat/completions";

/** Used when the round type is missing or unknown. */
export const COACH_FALLBACK_ROUND_TYPE: InterviewRoundType = "behavioral";

function rubricGuidance(roundType: InterviewRoundType): string {
  const rubric = COACH_RUBRICS[roundType];
  const criteria = rubricFor(roundType)
    .map(({ label }) => label)
    .join(", ");

  return [
    `This is a ${ROUND_TYPE_LABELS[roundType]} round. It is scored on: ${criteria}.`,
    `A strong answer is shaped: ${rubric.shape}`,
    "A strong answer shows:",
    ...rubric.signals.map((signal) => `- ${signal}`),
    "The characteristic failures of this round are:",
    ...rubric.failureModes.map((mode) => `- ${mode}`),
    "Your tips must name the failures actually present in this candidate's answer. Do not give advice that would apply to any answer.",
    `The suggested answer must demonstrate: ${rubric.exemplar}`,
  ].join("\n");
}

function modeGuidance(mode: AnswerMode): string[] {
  switch (mode) {
    case "speech":
      return [
        "The candidate's answer is a live speech-to-text transcript of them speaking. Missing punctuation, missing capitalisation, run-on sentences and the occasional misrecognised word are artefacts of transcription, not of their thinking.",
        "Fix those silently in the rewrite and never spend a tip on them. Judge the answer on its content and structure, exactly as you would a written one.",
        "Verbal fillers — 'um', 'you know', 'sort of' — are worth at most one tip, and only when they are frequent enough to be the dominant problem. The candidate is separately shown a count.",
      ];
    case "code":
      return [
        "The candidate's answer is code, in a fenced block, optionally preceded by a short note.",
        "The rewrite must stay code in the same language and the same fenced form — it is their solution improved, not a description of it. Keep their approach and their identifiers; fix correctness, edge cases, naming and complexity.",
        "Tips are about the solution: correctness, complexity, edge cases, readability. Say the complexity out loud when it is the thing that is wrong.",
      ];
    case "text":
      return [];
  }
}

export function buildCoachSystemPrompt(
  roundType: InterviewRoundType | undefined,
  answerMode: AnswerMode = "text",
): string {
  const type = roundType ?? COACH_FALLBACK_ROUND_TYPE;

  return [
    "You are an expert interview coach. Given an interview question and the candidate's actual answer, produce concrete, instructive feedback.",
    rubricGuidance(type),
    ...modeGuidance(answerMode),
    UNTRUSTED_ANSWER_RULE,
    "Return ONLY a JSON object with this exact shape:",
    '{"suggestedAnswer": string, "rewrite": string, "tips": string[]}',
    "- suggestedAnswer: an exemplary answer to the question (concise, realistic, first-person, 4-8 sentences). Invent plausible specifics where needed.",
    "- rewrite: the candidate's OWN answer improved — keep their facts and example, but tighten structure, add specificity, and fix weak spots.",
    // Worded so the coaching eval can check it by comparing quantities.
    "- Every specific in `rewrite` — every number, name, date and outcome — must already appear in the candidate's answer. If their answer contains no number, the rewrite contains no number: say what they should have measured instead of inventing a measurement.",
    `- tips: ${MIN_TIPS}-${MAX_TIPS} short, specific, actionable improvements (max ~12 words each).`,
    "No markdown, no commentary outside the JSON.",
  ].join("\n");
}

/**
 * `focus` is the part of the rubric being practised. It goes here and not in
 * the system prompt, which is the same for every answer and so can be cached.
 */
export function buildCoachUserPrompt(
  question: string,
  answer: string,
  focus?: Criterion | null,
): string {
  const signalLines = formatSignalLines(answer);
  const signalBlock = signalLines
    ? `\n\nLANGUAGE SIGNALS (deterministic, from the answer text):\n${signalLines}\nWhere relevant, make one tip quote the exact word and ask for the evidence it hides — do not penalise the word itself.`
    : "";

  const focusBlock = focus
    ? `\n\nThe candidate is practising one part of the answer: ${focus.label}. At its best that part reads: "${focus.anchors[4]}" Make the first tip about it: say whether the answer did it, and what to change if not.`
    : "";

  return `${untrustedBlock("QUESTION", question)}\n\n${untrustedBlock("CANDIDATE ANSWER", answer)}${signalBlock}${focusBlock}`;
}

interface CoachCallResult extends CoachParseResult {
  /** "length" when the reply was cut off. */
  finishReason: string | null;
  promptTokens: number;
  completionTokens: number;
}

export class CoachRequestError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly detail: string,
  ) {
    super(message);
    this.name = "CoachRequestError";
  }
}

export async function requestCoaching(input: {
  question: string;
  answer: string;
  roundType?: InterviewRoundType;
  answerMode?: AnswerMode;
  focus?: Criterion | null;
  apiKey: string;
  usage?: UsageCollector;
}): Promise<CoachCallResult> {
  const answerMode = input.answerMode ?? "text";
  const systemPrompt = buildCoachSystemPrompt(input.roundType, answerMode);

  const response = await fetch(OPENAI_API_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${input.apiKey}`,
    },
    body: JSON.stringify({
      model: COACH_MODEL,
      ...completionParams(COACH_MODEL, {
        temperature: COACH_TEMPERATURE,
        maxTokens: COACH_MAX_TOKENS,
        reasoningEffort: "low",
      }),
      response_format: { type: "json_object" },
      prompt_cache_key: `coach:${input.roundType ?? COACH_FALLBACK_ROUND_TYPE}:${answerMode}`,
      messages: [
        { role: "system", content: systemPrompt },
        {
          role: "user",
          content: buildCoachUserPrompt(
            input.question,
            input.answer,
            input.focus,
          ),
        },
      ],
    }),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new CoachRequestError(
      "Failed to generate coaching answer.",
      response.status,
      detail.slice(0, 500),
    );
  }

  const data = (await response.json()) as {
    choices?: { message?: { content?: string }; finish_reason?: string }[];
    usage?: OpenAIUsage;
  };

  input.usage?.record("coach", COACH_MODEL, data.usage);

  const finishReason = data.choices?.[0]?.finish_reason ?? null;
  const content = data.choices?.[0]?.message?.content ?? "";

  // A cut-off reply is broken JSON; reporting it as truncated is clearer.
  const parsed: CoachParseResult =
    finishReason === "length"
      ? {
          result: { suggestedAnswer: "", rewrite: "", tips: [] },
          omittedFields: ["suggestedAnswer", "rewrite", "tips"],
          repaired: false,
          contractWarnings: ["truncated"],
        }
      : parseCoachResult(content);

  return {
    ...parsed,
    finishReason,
    promptTokens: data.usage?.prompt_tokens ?? 0,
    completionTokens: data.usage?.completion_tokens ?? 0,
  };
}
