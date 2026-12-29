export type DifficultyBand = "gentle" | "balanced" | "demanding";

interface DifficultyContext {
  band: DifficultyBand;
  label: string;
  note: string;
}

/** How far a persona moves question difficulty; positive is harder. */
export function difficultyBias(
  strictness: number | undefined,
  warmth: number | undefined,
): number {
  return ((strictness ?? 5) - (warmth ?? 5)) / 4;
}

export function describeDifficulty(
  strictness: number | undefined,
  warmth: number | undefined,
): DifficultyContext {
  const bias = difficultyBias(strictness, warmth);

  // Wide enough that a one-point dial change does not flip the label.
  if (bias >= 0.75) {
    return {
      band: "demanding",
      label: "Demanding interviewer",
      note: "This interviewer pushes harder than average, so questions ran tougher and this score is a strict read.",
    };
  }

  if (bias <= -0.75) {
    return {
      band: "gentle",
      label: "Supportive interviewer",
      note: "This interviewer goes easier than average, so questions ran gentler — expect a tougher persona to score you lower.",
    };
  }

  return {
    band: "balanced",
    label: "Balanced interviewer",
    note: "This interviewer sits near the middle for difficulty, so this score is a fair baseline to compare against.",
  };
}
