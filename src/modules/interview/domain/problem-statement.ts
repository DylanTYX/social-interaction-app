const PROBLEM_FENCE_TAG = "problem";

const OPENER = "```" + PROBLEM_FENCE_TAG;

interface ProblemSplit {
  /** The message without the problem. */
  spoken: string;
  /** Null when the message sets no problem. */
  problem: string | null;
}

/** Separates what the interviewer says from the coding problem it sets. */
export function splitProblemStatement(message: string): ProblemSplit {
  const start = message.indexOf(OPENER);
  if (start === -1) return { spoken: message, problem: null };

  const bodyStart = message.indexOf("\n", start);
  // Still streaming: the opening fence line is not complete yet.
  if (bodyStart === -1) {
    return { spoken: message.slice(0, start).trim(), problem: "" };
  }

  const end = message.indexOf("```", bodyStart + 1);
  const body =
    end === -1
      ? message.slice(bodyStart + 1)
      : message.slice(bodyStart + 1, end);
  const after = end === -1 ? "" : message.slice(end + 3);

  const spoken = [message.slice(0, start), after]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");

  return { spoken, problem: body.replace(/\s+$/, "") };
}

/** The latest problem set, for the panel above the editor. */
export function latestProblemStatement(
  messages: readonly { role: string; content: string }[],
): string | null {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const message = messages[i];
    if (message.role === "user") continue;
    const { problem } = splitProblemStatement(message.content);
    if (problem) return problem;
  }
  return null;
}
