/**
 * Reads a mark between two levels from how likely the model found each level,
 * as in G-Eval (Liu et al., 2023), so that similar answers do not all tie on
 * the same whole number.
 */

import { HIGHEST_LEVEL, LOWEST_LEVEL } from "./rubrics";

interface TokenChoice {
  token: string;
  logprob: number;
}

interface TokenLogprob extends TokenChoice {
  top_logprobs?: TokenChoice[];
}

/** Below this, too much of the probability is on something other than a level. */
const MIN_LEVEL_PROBABILITY = 0.5;

function levelOf(token: string): number | null {
  const text = token.trim();
  if (!/^\d$/.test(text)) return null;
  const level = Number(text);
  return level >= LOWEST_LEVEL && level <= HIGHEST_LEVEL ? level : null;
}

function expectedLevel({ top_logprobs }: TokenLogprob): number | null {
  let probability = 0;
  let weighted = 0;
  for (const choice of top_logprobs ?? []) {
    const level = levelOf(choice.token);
    if (level === null) continue;
    const p = Math.exp(choice.logprob);
    probability += p;
    weighted += p * level;
  }
  return probability >= MIN_LEVEL_PROBABILITY ? weighted / probability : null;
}

/** The expected level per criterion key, for those that could be read. */
export function weightedLevels(
  tokens: unknown,
  keys: readonly string[],
): Record<string, number> {
  if (!Array.isArray(tokens)) return {};
  const reply = tokens.filter(
    (token): token is TokenLogprob => typeof token?.token === "string",
  );

  let text = "";
  const starts = reply.map(({ token }) => {
    const start = text.length;
    text += token;
    return start;
  });
  const criteriaAt = text.indexOf('"criteria"');
  if (criteriaAt === -1) return {};

  return Object.fromEntries(
    keys.flatMap((key) => {
      const label = new RegExp(`"${key}"\\s*:\\s*`, "g");
      label.lastIndex = criteriaAt;
      if (!label.exec(text)) return [];
      const valueAt = label.lastIndex;
      const index = starts.findLastIndex((start) => start <= valueAt);
      const token = reply[index];
      if (!token || levelOf(token.token) === null) return [];
      const level = expectedLevel(token);
      return level === null ? [] : [[key, level] as const];
    }),
  );
}
