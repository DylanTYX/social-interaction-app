import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { parseModelJson } from "@/shared/lib/model-json";
import { completionParams } from "@/shared/llm/model-params";
import { ANALYZER_MODEL } from "@/shared/llm/models";
import type { UsageCollector } from "@/shared/llm/token-usage";

import { buildAnalysisPrompt } from "./analysis-prompt";
import {
  analyzeText,
  detectBehavioralSignals,
  type LanguageSignals,
} from "./text-metrics";

/** Low, so the same answer gets nearly the same score each time. */
const ANALYZER_TEMPERATURE = 0.1;
const ANALYZER_MAX_TOKENS = 900;
/** For the retry when the first reply is cut off. */
const ANALYZER_RETRY_MAX_TOKENS = 1600;

/** Every `quality`, `specificity` and `ownership` is 0-10. */
export interface STARAnalysis {
  situation: { present: boolean; quality: number; context: string };
  task: { present: boolean; quality: number; clarity: string };
  action: {
    present: boolean;
    quality: number;
    specificity: number;
    ownership: number;
    summary: string;
  };
  result: {
    present: boolean;
    quality: number;
    /** Whether the result was backed by a number. */
    quantified: boolean;
    impact: string;
  };
}

interface SpecificityMetrics {
  hasMetrics: boolean;
  metricCount: number;
  hasTimeframes: boolean;
  hasStakeholders: boolean;
  /** 0-10, where 10 is very vague. */
  vaguenessScore: number;
  concreteExamples: number;
}

interface ConfidenceIndicators {
  /** Count of phrases such as "I think" and "maybe". */
  hesitationMarkers: number;
  /** 0-10. */
  assertivenessScore: number;
  /** Count of words such as "but" and "however". */
  qualificationCount: number;
  /** Count of self-corrections such as "actually" and "sorry, I mean". */
  revisionsCount: number;
  /** 0-10. */
  clarity: number;
}

interface ResponseQuality {
  /** In words. */
  length: number;
  isRelevant: boolean;
  addressesExplicitly: boolean;
  depthLevel: "surface" | "moderate" | "deep";
  thinkingVisible: boolean;
}

/** Each score is 0-10. */
export interface TechnicalScores {
  problemFraming: number;
  approach: number;
  correctness: number;
  complexity: number;
  communication: number;
  edgeCases: number;
  codeQuality: number;
}

/** Fields only the model can judge; the rest are counted in `text-metrics.ts`. */
const MODEL_OWNED_FIELDS = [
  ["specificityMetrics", "hasStakeholders"],
  ["specificityMetrics", "vaguenessScore"],
  ["specificityMetrics", "concreteExamples"],
  ["confidenceIndicators", "assertivenessScore"],
  ["confidenceIndicators", "clarity"],
  ["responseQuality", "isRelevant"],
  ["responseQuality", "addressesExplicitly"],
  ["responseQuality", "depthLevel"],
  ["responseQuality", "thinkingVisible"],
] as const satisfies ReadonlyArray<
  readonly [keyof DeepPartialAnalysis, string]
>;

type DeepPartialAnalysis = {
  specificityMetrics?: Partial<SpecificityMetrics>;
  confidenceIndicators?: Partial<ConfidenceIndicators>;
  responseQuality?: Partial<ResponseQuality>;
};

export interface AnalysisResult {
  /** 0-100. */
  overallScore: number;
  roundType?: InterviewRoundType;
  starAnalysis: STARAnalysis;
  technicalScores?: TechnicalScores;
  specificityMetrics: SpecificityMetrics;
  confidenceIndicators: ConfidenceIndicators;
  responseQuality: ResponseQuality;
  languageSignals?: LanguageSignals;
  strengths: string[];
  gaps: string[];
  followupTopics: string[];
  /** Fields the model left out, which now hold neutral defaults. */
  omittedFields?: string[];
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

function withStarDefaults(
  star: Partial<STARAnalysis> | undefined,
): STARAnalysis {
  return {
    situation: {
      present: star?.situation?.present ?? false,
      quality: star?.situation?.quality ?? 0,
      context: star?.situation?.context ?? "",
    },
    task: {
      present: star?.task?.present ?? false,
      quality: star?.task?.quality ?? 0,
      clarity: star?.task?.clarity ?? "",
    },
    action: {
      present: star?.action?.present ?? false,
      quality: star?.action?.quality ?? 0,
      specificity: star?.action?.specificity ?? 0,
      ownership: star?.action?.ownership ?? 0,
      summary: star?.action?.summary ?? "",
    },
    result: {
      present: star?.result?.present ?? false,
      quality: star?.result?.quality ?? 0,
      quantified: star?.result?.quantified ?? false,
      impact: star?.result?.impact ?? "",
    },
  };
}

export async function analyzeResponse(
  candidateResponse: string,
  question: string,
  openaiApiKey: string,
  options: AnalyzeResponseOptions = {},
): Promise<AnalysisResult> {
  const jobContextBlock =
    options.jobContext && options.jobContext.trim().length > 0
      ? `\n\nROLE CONTEXT (use this to judge how the response maps to required competencies, but do NOT invent details that are not in the response):\n${options.jobContext.trim()}`
      : "";

  const roundType = options.roundType ?? "behavioral";
  const { staticScaffold, variable } = buildAnalysisPrompt(
    candidateResponse,
    question,
    jobContextBlock,
    roundType,
  );

  const callAnalyzer = async (maxTokens: number) => {
    const response = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${openaiApiKey}`,
      },
      body: JSON.stringify({
        model: ANALYZER_MODEL,
        prompt_cache_key: `analyzer:${roundType}`,
        messages: [
          {
            role: "system",
            content:
              "You are an expert interview analyst. You score candidate responses precisely and consistently, and you always reply with a single valid JSON object and nothing else.\n\n" +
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
      }),
    });

    if (!response.ok) {
      throw new Error(`OpenAI API error: ${response.status}`);
    }

    return response.json();
  };

  try {
    let result = await callAnalyzer(ANALYZER_MAX_TOKENS);
    options.usage?.record("analyzer", ANALYZER_MODEL, result?.usage);

    const choice = result.choices?.[0];
    if (!choice) {
      throw new Error("Analyzer returned no choices.");
    }

    if (choice.finish_reason === "length") {
      console.warn(
        `Analyzer truncated at ${ANALYZER_MAX_TOKENS} tokens; retrying at ${ANALYZER_RETRY_MAX_TOKENS}.`,
      );
      result = await callAnalyzer(ANALYZER_RETRY_MAX_TOKENS);
      options.usage?.record("analyzer", ANALYZER_MODEL, result?.usage);

      if (result.choices?.[0]?.finish_reason === "length") {
        throw new Error(
          `Analyzer response was truncated even at ${ANALYZER_RETRY_MAX_TOKENS} tokens (finish_reason=length).`,
        );
      }
    }

    const rawAnalysis = result.choices?.[0]?.message?.content;

    let analysisData;
    try {
      analysisData = parseModelJson(rawAnalysis).value as AnalysisResult;
    } catch {
      // Quotes only the start, because the reply may repeat the answer.
      throw new Error(
        `Failed to parse analyzer response as JSON (${rawAnalysis.length} chars, starts with ${JSON.stringify(rawAnalysis.slice(0, 40))}).`,
      );
    }

    if (
      typeof analysisData !== "object" ||
      analysisData === null ||
      Array.isArray(analysisData) ||
      typeof analysisData.overallScore !== "number" ||
      !Number.isFinite(analysisData.overallScore)
    ) {
      throw new Error(
        `Analyzer response has no numeric overallScore (${rawAnalysis.length} chars); treating the answer as unscored.`,
      );
    }

    const counted = analyzeText(candidateResponse);
    // The model may omit any field, whatever `AnalysisResult` says.
    const judged = analysisData as DeepPartialAnalysis;

    const omittedFields = MODEL_OWNED_FIELDS.filter(
      ([parent, leaf]) => judged[parent]?.[leaf as never] === undefined,
    ).map(([parent, leaf]) => `${parent}.${leaf}`);

    return {
      overallScore: analysisData.overallScore,
      roundType,
      starAnalysis: withStarDefaults(analysisData.starAnalysis),
      technicalScores: analysisData.technicalScores,
      specificityMetrics: {
        hasStakeholders: judged.specificityMetrics?.hasStakeholders ?? false,
        vaguenessScore: judged.specificityMetrics?.vaguenessScore ?? 5,
        concreteExamples: judged.specificityMetrics?.concreteExamples ?? 0,
        hasMetrics: counted.hasMetrics,
        metricCount: counted.metricCount,
        hasTimeframes: counted.hasTimeframes,
      },
      confidenceIndicators: {
        assertivenessScore:
          judged.confidenceIndicators?.assertivenessScore ?? 5,
        clarity: judged.confidenceIndicators?.clarity ?? 5,
        hesitationMarkers: counted.hesitationMarkers,
        qualificationCount: counted.qualificationCount,
        revisionsCount: counted.revisionsCount,
      },
      responseQuality: {
        isRelevant: judged.responseQuality?.isRelevant ?? true,
        addressesExplicitly:
          judged.responseQuality?.addressesExplicitly ?? true,
        depthLevel: judged.responseQuality?.depthLevel ?? "moderate",
        thinkingVisible: judged.responseQuality?.thinkingVisible ?? false,
        length: counted.wordCount,
      },
      strengths: sanitizeNotes(analysisData.strengths),
      gaps: sanitizeNotes(analysisData.gaps),
      followupTopics: sanitizeNotes(analysisData.followupTopics),
      languageSignals: detectBehavioralSignals(candidateResponse),
      omittedFields,
    };
  } catch (error) {
    const errorMessage =
      error instanceof Error ? error.message : "Unknown error during analysis";
    throw new Error(`Response analysis failed: ${errorMessage}`);
  }
}

/** The follow-up moves the interviewer can make. */
const INTERVIEW_STRATEGIES = [
  "CLARIFY_SITUATION",
  "PROBE_ACTION",
  "CHALLENGE_OWNERSHIP",
  "EXPLORE_RESULT",
  "ACKNOWLEDGE_STRENGTH",
  "DRILL_SPECIFICITY",
  "ASSESS_THINKING",
  "PIVOT_TOPIC",
  "HYPOTHETICAL_TWIST",
] as const;

export type InterviewStrategy = (typeof INTERVIEW_STRATEGIES)[number];

export function isInterviewStrategy(
  value: unknown,
): value is InterviewStrategy {
  return (
    typeof value === "string" &&
    (INTERVIEW_STRATEGIES as readonly string[]).includes(value)
  );
}
