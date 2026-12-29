import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { formatScore } from "@/modules/assessment/domain/score-display";
import type { RoundFamily } from "@/modules/rounds/domain/round-types";
import { inlineValue } from "@/shared/llm/untrusted-content";

interface CompletedRoundSummary {
  title: string;
  roundTypeLabel: string;
  averageScore: number | null;
  analyses: Array<Pick<AnalysisResult, "strengths" | "gaps">>;
  family: RoundFamily;
  /** Oldest first; see `collectAskedQuestions`. */
  askedQuestions: string[];
}

/** Per round. */
const MAX_CARRIED_QUESTIONS = 4;

/** Messages of a finished round that are read to build the brief. */
export const LOOP_BRIEF_TRANSCRIPT_WINDOW = 12;

/** The same limit `sanitizeNotes` applies to a new note. */
const MAX_THEME_CHARS = 200;

/** Most often repeated first. */
export function collectTopThemes(
  analyses: Array<Pick<AnalysisResult, "strengths" | "gaps">>,
  key: "strengths" | "gaps",
  limit = 2,
): string[] {
  const counts = new Map<string, number>();

  for (const analysis of analyses) {
    const items = analysis?.[key];
    if (!Array.isArray(items)) continue;
    for (const item of items) {
      if (typeof item !== "string") continue;
      const text = inlineValue(item, MAX_THEME_CHARS);
      if (!text) continue;
      counts.set(text, (counts.get(text) ?? 0) + 1);
    }
  }

  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit)
    .map(([text]) => text);
}

/** `forFamily` is the family of the round that comes next. */
export function buildLoopBrief(
  rounds: CompletedRoundSummary[],
  forFamily?: RoundFamily,
): string | null {
  const scored = rounds.filter((round) => round.analyses.length > 0);
  if (scored.length === 0) return null;

  const carried = new Map(
    scored.map((round) => [
      round,
      forFamily === undefined || round.family === forFamily
        ? round.askedQuestions.slice(-MAX_CARRIED_QUESTIONS)
        : [],
    ]),
  );
  const anyQuestions = [...carried.values()].some((list) => list.length > 0);

  const lines = [
    "Notes from this candidate's earlier rounds today, shared by your colleagues.",
    "Use them to follow up on open threads and avoid repeating ground already covered.",
    "Refer to them naturally if it helps — never read them out or mention that you have notes.",
    // Worded like `formatAskedQuestions`, so the model reads both the same way.
    ...(anyQuestions
      ? [
          'Anything under "Already asked" has been put to them today — do not ask it again, or a reworded version of it.',
        ]
      : []),
    "",
  ];

  for (const round of scored) {
    const strengths = collectTopThemes(round.analyses, "strengths");
    const gaps = collectTopThemes(round.analyses, "gaps");
    const asked = carried.get(round) ?? [];

    lines.push(
      `${round.title} (${round.roundTypeLabel})${
        round.averageScore !== null
          ? ` — scored ${formatScore(round.averageScore)} out of 5`
          : ""
      }`,
    );
    if (strengths.length)
      lines.push(`  Came across well: ${strengths.join("; ")}`);
    if (gaps.length) lines.push(`  Still unproven: ${gaps.join("; ")}`);
    // Quoted, because a question can contain the "; " that joins them.
    if (asked.length)
      lines.push(`  Already asked: ${asked.map((q) => `"${q}"`).join("; ")}`);
  }

  return lines.join("\n");
}
