import { parseCodeAnswer } from "@/modules/rounds/domain/code-answer";
import {
  type InterviewRoundType,
  ROUND_RUBRIC_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import { isTechnicalRound } from "@/modules/rounds/domain/round-types";

import { formatSignalLines } from "./text-metrics";

/**
 * `staticScaffold` depends only on the round type, so OpenAI can reuse it from
 * its prompt cache; `variable` holds what changes each turn.
 */
export function buildAnalysisPrompt(
  candidateResponse: string,
  question: string,
  jobContextBlock: string,
  roundType: InterviewRoundType,
): { staticScaffold: string; variable: string } {
  const rubric = ROUND_RUBRIC_LABELS[roundType];
  const isTechnical = isTechnicalRound(roundType);

  const technicalBlock = isTechnical
    ? `,
  "technicalScores": {
    "problemFraming": number (0-10),
    "approach": number (0-10),
    "correctness": number (0-10),
    "complexity": number (0-10),
    "communication": number (0-10),
    "edgeCases": number (0-10),
    "codeQuality": number (0-10)
  }`
    : "";

  const starBlock = isTechnical
    ? `"starAnalysis": {
    "situation": { "present": false, "quality": 0, "context": "not primary rubric" },
    "task": { "present": false, "quality": 0, "clarity": "not primary rubric" },
    "action": { "present": false, "quality": 0, "specificity": 0, "ownership": 0, "summary": "not primary rubric" },
    "result": { "present": false, "quality": 0, "quantified": false, "impact": "not primary rubric" }
  },`
    : `"starAnalysis": {
    "situation": { "present": boolean, "quality": number (0-10), "context": "brief description" },
    "task": { "present": boolean, "quality": number (0-10), "clarity": "brief description" },
    "action": {
      "present": boolean,
      "quality": number (0-10),
      "specificity": number (0-10),
      "ownership": number (0-10),
      "summary": "brief description"
    },
    "result": {
      "present": boolean,
      "quality": number (0-10),
      "quantified": boolean,
      "impact": "brief description"
    }
  },`;

  const parsedCode = parseCodeAnswer(candidateResponse);
  const codeBlock = parsedCode
    ? `\n\nThe response contains ${parsedCode.language ?? "code"} source. Judge it as code: correctness against the stated problem, time and space complexity, edge-case handling, naming and structure. Do not penalise it for lacking narrative structure.${
        parsedCode.note ? "" : " No accompanying explanation was given."
      }`
    : "";

  const staticScaffold = `You are an expert interview analyst. Score the candidate response for a ${roundType} interview round.
Primary rubric: ${rubric}.
Use the STAR fields below only if they are filled in for this round; otherwise judge against the primary rubric above.

overallScore bands — anchor on these, they are not advisory:
  0-25   Does not engage the question, or shows no relevant capability.
  26-45  A real attempt that fails on fundamentals: incorrect, unstructured, or
         missing the core of what was asked. Effort alone does not lift an
         answer out of this band.
  46-65  Partially meets the rubric. The substance is present but shallow,
         vague, or with significant gaps.
  66-80  Solid. Meets the rubric with specifics, without being exceptional.
  81-100 Strong. Specific, well structured, and showing depth beyond the
         minimum.
Judge against the rubric, not against fluency or length. A confident,
well-presented answer that is wrong belongs in the lower bands, and a working
but flawed attempt is not automatically a middling one — say what is wrong and
score it accordingly.

Return ONLY valid JSON with this structure:
{
  ${starBlock}
  ${technicalBlock}
  "specificityMetrics": {
    "hasStakeholders": boolean,
    "vaguenessScore": number (0-10, 10=vague),
    "concreteExamples": number
  },
  "confidenceIndicators": {
    "assertivenessScore": number (0-10),
    "clarity": number (0-10)
  },
  "responseQuality": {
    "isRelevant": boolean,
    "addressesExplicitly": boolean,
    "depthLevel": "surface" | "moderate" | "deep",
    "thinkingVisible": boolean
  },
  "strengths": ["strength1", "strength2"],
  "gaps": ["gap1", "gap2"],
  "followupTopics": ["topic1", "topic2"],
  "overallScore": number (0-100)
}

Include at least one genuine strength when present. Keep strengths and gaps balanced.`;

  const signalLines = formatSignalLines(candidateResponse);
  const signalBlock = signalLines
    ? `\nDETECTED LANGUAGE SIGNALS (deterministic, from the response text):\n${signalLines}\nScore evidence, not claims: wording like "involved in" or "we decided" with no personal decision or action in evidence should cap the ownership score, and leadership verbs alone are claims rather than evidence. Do not penalise the words themselves — penalise the missing evidence.\n`
    : "";

  const variable = `${jobContextBlock}${codeBlock}${signalBlock}

QUESTION ASKED:
${question}

CANDIDATE RESPONSE:
${candidateResponse}`;

  return { staticScaffold, variable };
}
