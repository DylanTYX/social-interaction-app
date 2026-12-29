/**
 * A code answer is sent as an ordinary message with the code in a fenced block.
 */

export const CODE_LANGUAGES = [
  { id: "python", label: "Python" },
  { id: "javascript", label: "JavaScript" },
  { id: "typescript", label: "TypeScript" },
  { id: "java", label: "Java" },
  { id: "sql", label: "SQL" },
] as const;

export type CodeLanguage = (typeof CODE_LANGUAGES)[number]["id"];

export const DEFAULT_CODE_LANGUAGE: CodeLanguage = "python";

export const CODE_ANSWER_TIME_LIMIT_SECONDS = 20 * 60;

export function isCodeLanguage(value: string): value is CodeLanguage {
  return CODE_LANGUAGES.some((l) => l.id === value);
}

export function formatCodeAnswer(
  code: string,
  language: CodeLanguage,
  note?: string,
): string {
  const body = `\`\`\`${language}\n${code.trimEnd()}\n\`\`\``;
  const trimmedNote = note?.trim();
  return trimmedNote ? `${trimmedNote}\n\n${body}` : body;
}

interface ParsedCodeAnswer {
  language: CodeLanguage | null;
  code: string;
  /** Any text outside the code block. */
  note: string;
}

/** Null when the message has no code block. */
export function parseCodeAnswer(message: string): ParsedCodeAnswer | null {
  const match = message.match(/```([a-zA-Z]*)\n([\s\S]*?)```/);
  if (!match) return null;

  const [, rawLanguage, code] = match;
  const start = match.index ?? 0;
  const note = [message.slice(0, start), message.slice(start + match[0].length)]
    .map((part) => part.trim())
    .filter(Boolean)
    .join("\n\n");

  return {
    language: isCodeLanguage(rawLanguage) ? rawLanguage : null,
    code: code.replace(/\n$/, ""),
    note,
  };
}

export function describeCode(code: string): string {
  const lines = code.split("\n").filter((l) => l.trim()).length;
  return `${lines} line${lines === 1 ? "" : "s"}`;
}
