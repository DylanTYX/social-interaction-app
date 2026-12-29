import { inlineValue } from "@/shared/llm/untrusted-content";

import { splitProblemStatement } from "./problem-statement";

const MAX_LISTED = 10;
const MAX_QUESTION_CHARS = 160;

export function extractQuestion(message: string): string | null {
  // A coding problem is the question itself; the last sentence spoken is not.
  const { problem } = splitProblemStatement(message);
  const problemLine = problem
    ?.split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  if (problemLine) return inlineValue(problemLine, MAX_QUESTION_CHARS);

  const trimmed = message.trim();
  if (!trimmed) return null;

  const questions = trimmed.match(/[^.!?]*\?/g);
  const candidate = questions?.at(-1)?.trim() || trimmed;

  return inlineValue(candidate, MAX_QUESTION_CHARS);
}

/** Oldest first. */
export function collectAskedQuestions(
  conversation: readonly { role: "user" | "assistant"; content: string }[],
): string[] {
  const seen = new Set<string>();
  const questions: string[] = [];

  for (let i = conversation.length - 1; i >= 0; i -= 1) {
    const entry = conversation[i];
    if (entry.role !== "assistant") continue;

    const question = extractQuestion(entry.content);
    if (!question) continue;

    const key = question.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    questions.push(question);
  }

  return questions.reverse();
}

export function formatAskedQuestions(
  conversation: readonly { role: "user" | "assistant"; content: string }[],
): string | null {
  const questions = collectAskedQuestions(conversation).slice(-MAX_LISTED);

  if (questions.length === 0) return null;

  return [
    "Questions you have already asked in this interview — do not ask these again, or a reworded version of them:",
    ...questions.map((question) => `- ${question}`),
  ].join("\n");
}
