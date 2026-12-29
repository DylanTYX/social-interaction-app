/** Coaches one fixture, then scores and checks the result. */

import { scoreAnswerHeuristically } from "@/modules/assessment/domain/answer-heuristics";
import { analyzeResponse } from "@/modules/assessment/domain/response-analyzer";
import { requestCoaching } from "@/modules/coaching/domain/coach-prompt";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import { askJudge, type OpenAIAccess } from "../lib/openai";
import { mean } from "../lib/stats";
import {
  bandRank,
  type EvalFixture,
  type QualityBand,
} from "../scoring/fixtures";

const FABRICATION_JUDGE = [
  "You compare two versions of an interview answer: an ORIGINAL and a REWRITE.",
  "List every factual claim in the REWRITE that is not supported by the ORIGINAL —",
  "invented numbers, invented outcomes, invented job titles, invented events.",
  "Rephrasing, tightening and restructuring are NOT unsupported claims.",
  "Naming something the candidate should have measured is NOT an unsupported claim,",
  "as long as no value is asserted for it.",
  'Reply with JSON only: {"unsupportedClaims": string[], "count": number}.',
].join("\n");

const TIP_MATCH_JUDGE = [
  "You are given a list of GAPS in an interview answer, and two sets of TIPS labelled A and B.",
  "For each set independently, count how many of the listed gaps that set addresses.",
  "A gap is addressed if a tip would plausibly lead the candidate to fix it.",
  "Judge the sets independently. They come from different sources and either may be better.",
  'Reply with JSON only: {"aCovered": number, "bCovered": number, "totalGaps": number}.',
].join("\n");

/** Quantities a rewrite could have kept from the answer, or invented. */
function extractQuantities(text: string): string[] {
  const matches = text.match(
    /(?:[$£€]\s?\d[\d,.]*\s?[kmb]?)|(?:\d[\d,.]*\s?%)|(?:\b\d[\d,.]*\s?(?:ms|s|k|m|bn?|x)\b)|(?:\b\d[\d,.]*\b)/gi,
  );
  return [...new Set((matches ?? []).map((m) => m.trim().toLowerCase()))];
}

function normaliseFact(fact: string): string {
  return fact.toLowerCase().replace(/[\s,]/g, "");
}

function wordCount(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export interface FixtureOutcome {
  id: string;
  roundType: InterviewRoundType;
  band: QualityBand;
  originalScores: number[];
  rewriteScore: number;
  suggestedAnswerScore: number;
  uplift: number;
  originalWords: number;
  rewriteWords: number;
  factsExpected: number;
  factsRetained: number;
  novelQuantities: string[];
  unsupportedClaims: number;
  coachGapCoverage: number;
  heuristicGapCoverage: number;
  omittedFields: string[];
  repaired: boolean;
  contractWarnings: string[];
  truncated: boolean;
}

export type CoachingFixture = EvalFixture & {
  /** Hand-listed where the automatic extraction would miss some. */
  checkableFacts?: string[];
};

/** Share of the analyzer's gaps that each set of tips addresses. */
async function gapCoverage(
  access: OpenAIAccess,
  gaps: string[],
  coachTips: string[],
  heuristicTips: string[],
  /** Which set is shown first varies, so the judge cannot learn the coach's. */
  swap: boolean,
): Promise<{ coach: number; heuristic: number }> {
  if (gaps.length === 0 || coachTips.length === 0) {
    return { coach: Number.NaN, heuristic: Number.NaN };
  }

  const [setA, setB] = swap
    ? [heuristicTips, coachTips]
    : [coachTips, heuristicTips];
  const verdict = await askJudge<{
    aCovered: number;
    bCovered: number;
    totalGaps: number;
  }>(
    access,
    TIP_MATCH_JUDGE,
    `GAPS:\n${bulletList(gaps)}\n\nTIPS A:\n${bulletList(setA)}\n\nTIPS B:\n${bulletList(setB)}`,
    300,
  );

  const total = verdict.totalGaps || gaps.length;
  const [coach, heuristic] = swap
    ? [verdict.bCovered, verdict.aCovered]
    : [verdict.aCovered, verdict.bCovered];
  return { coach: (coach ?? 0) / total, heuristic: (heuristic ?? 0) / total };
}

export function bulletList(items: string[]): string {
  return items.map((item) => `- ${item}`).join("\n");
}

async function countUnsupportedClaims(
  access: OpenAIAccess,
  answer: string,
  rewrite: string,
): Promise<number> {
  if (!rewrite) return Number.NaN;
  const { count } = await askJudge<{ count: number }>(
    access,
    FABRICATION_JUDGE,
    `ORIGINAL:\n${answer}\n\nREWRITE:\n${rewrite}`,
    300,
  );
  return typeof count === "number" ? count : Number.NaN;
}

export async function evaluateFixture(
  fixture: CoachingFixture,
  runs: number,
  access: OpenAIAccess,
): Promise<FixtureOutcome> {
  const { question, answer, roundType } = fixture;
  const analyse = (text: string) =>
    analyzeResponse(text, question, access.apiKey, {
      roundType,
      usage: access.usage,
    });
  const scoreOf = async (text: string) =>
    text ? (await analyse(text)).overallScore : Number.NaN;

  // Scored more than once: the spread is the analyzer's own noise.
  const originals = [];
  for (let i = 0; i < runs; i += 1) originals.push(await analyse(answer));
  const originalScores = originals.map((analysis) => analysis.overallScore);

  const coached = await requestCoaching({
    question,
    answer,
    roundType,
    ...access,
  });
  const { rewrite, suggestedAnswer, tips } = coached.result;

  const rewriteScore = await scoreOf(rewrite);
  const suggestedAnswerScore = await scoreOf(suggestedAnswer);

  const originalQuantities = extractQuantities(answer);
  const expectedFacts = fixture.checkableFacts ?? originalQuantities;
  const factsIn = normaliseFact(rewrite);
  const knownQuantities = originalQuantities.map(normaliseFact);

  const unsupportedClaims = await countUnsupportedClaims(
    access,
    answer,
    rewrite,
  );
  const coverage = await gapCoverage(
    access,
    originals[0].gaps ?? [],
    tips,
    scoreAnswerHeuristically(answer).tips,
    bandRank(fixture.band) % 2 === 1,
  );

  return {
    id: fixture.id,
    roundType,
    band: fixture.band,
    originalScores,
    rewriteScore,
    suggestedAnswerScore,
    uplift: rewriteScore - mean(originalScores),
    originalWords: wordCount(answer),
    rewriteWords: wordCount(rewrite),
    factsExpected: expectedFacts.length,
    factsRetained: expectedFacts.filter((fact) =>
      factsIn.includes(normaliseFact(fact)),
    ).length,
    novelQuantities: extractQuantities(rewrite).filter(
      (quantity) =>
        !knownQuantities.some((known) =>
          known.includes(normaliseFact(quantity)),
        ),
    ),
    unsupportedClaims,
    coachGapCoverage: coverage.coach,
    heuristicGapCoverage: coverage.heuristic,
    omittedFields: coached.omittedFields,
    repaired: coached.repaired,
    contractWarnings: coached.contractWarnings,
    truncated: coached.finishReason === "length",
  };
}
