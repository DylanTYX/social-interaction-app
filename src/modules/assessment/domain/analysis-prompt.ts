import { parseCodeAnswer } from "@/modules/rounds/domain/code-answer";
import {
  type InterviewRoundType,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import {
  UNTRUSTED_ANSWER_RULE,
  untrustedBlock,
} from "@/shared/llm/untrusted-content";

import { type Criterion, rubricFor } from "./rubrics";
import { formatSignalLines } from "./text-metrics";

function formatCriterion({ key, label, anchors }: Criterion): string {
  return [
    `${key} (${label})`,
    ...anchors.map((anchor, index) => `  ${index + 1} = ${anchor}`),
  ].join("\n");
}

/**
 * `staticScaffold` depends only on the round type, so OpenAI can reuse it from
 * its prompt cache; `variable` holds what changes each turn.
 */
export function buildAnalysisPrompt(
  candidateResponse: string,
  question: string,
  jobContext: string | null,
  roundType: InterviewRoundType,
): { staticScaffold: string; variable: string } {
  const rubric = rubricFor(roundType);

  const staticScaffold = `Mark one answer from a job interview. Round: ${ROUND_TYPE_LABELS[roundType]}.

Mark each criterion from 1 to 5, using the description that fits best:

${rubric.map(formatCriterion).join("\n\n")}

Rules:
- Judge each criterion on its own. A strong point in one does not lift another.
- Mark only what the answer shows. Do not reward length, confidence or fluent wording, and do not guess at what they may have meant.
- Between two descriptions, choose the lower one unless every part of the higher one is met.
- Use null only when the question gave them no reason to show that criterion. If they could have shown it and did not, give 1 or 2.
- If the answer does not deal with the question at all, give every criterion 1.
- ${UNTRUSTED_ANSWER_RULE}
- A follow-up question asks about one part of an earlier answer. Use null for the parts it did not ask about.

Write the notes first, because the marks must follow from them. Notes speak to the person who answered, as "you", in plain words and under 20 words each. Point to what they actually said.

Return ONLY valid JSON with this structure:
{
  "strengths": [up to 2 things the answer did well; empty if none],
  "gaps": [up to 2 things that were missing or unclear; empty if none],
  "nextStep": "the one change that would improve this answer most, starting with a verb",
  "followupTopics": [up to 2 short topics from this answer worth asking about next],
  "criteria": {
${rubric.map(({ key }) => `    "${key}": 1-5 or null`).join(",\n")}
  }
}`;

  const parsedCode = parseCodeAnswer(candidateResponse);
  const codeBlock = parsedCode
    ? `\n\nThe answer contains ${parsedCode.language ?? "code"} source. Judge it as code against the problem that was set.${
        parsedCode.note ? "" : " It came with no explanation."
      }`
    : "";

  const signalLines = formatSignalLines(candidateResponse);
  const signalBlock = signalLines
    ? `\n\nPhrases found in the answer that may be claims without evidence:\n${signalLines}\nDo not mark the words themselves down. Mark down the evidence that is missing, if it is.`
    : "";

  const jobContextBlock = jobContext
    ? `Use the role below to judge how the answer relates to it, but do not invent details that are not in the answer.\n${untrustedBlock("ROLE", jobContext)}`
    : "";

  const variable = `${jobContextBlock}${codeBlock}${signalBlock}

${untrustedBlock("QUESTION", question)}

${untrustedBlock("ANSWER", candidateResponse)}`.trim();

  return { staticScaffold, variable };
}
