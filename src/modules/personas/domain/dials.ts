/** What a user can set about how an interviewer behaves. */

export const DIAL_LEVELS = ["low", "medium", "high"] as const;

export type DialLevel = (typeof DIAL_LEVELS)[number];

export const DIAL_KEYS = [
  "warmth",
  "challenge",
  "followUps",
  "surprises",
] as const;

export type DialKey = (typeof DIAL_KEYS)[number];

export type InterviewerDials = Record<DialKey, DialLevel>;

export const DIAL_LEVEL_LABELS: Record<DialLevel, string> = {
  low: "Low",
  medium: "Medium",
  high: "High",
};

interface DialSpec {
  label: string;
  /** What the candidate notices at each level. */
  levels: Record<DialLevel, string>;
}

export const DIALS: Record<DialKey, DialSpec> = {
  warmth: {
    label: "Warmth",
    levels: {
      low: "Says little and gives no reassurance.",
      medium: "Polite and even.",
      high: "Encouraging, and puts you at ease.",
    },
  },
  challenge: {
    label: "Challenge",
    levels: {
      low: "Accepts your answers.",
      medium: "Asks for proof when a claim is vague.",
      high: "Questions your reasoning and offers counterarguments.",
    },
  },
  followUps: {
    label: "Follow-ups",
    levels: {
      low: "One per topic, then moves on.",
      medium: "Up to two per topic.",
      high: "Up to three, until the detail is clear.",
    },
  },
  surprises: {
    label: "Surprises",
    levels: {
      low: "Stays on the expected topics.",
      medium: "One unexpected question.",
      high: "Several unexpected questions.",
    },
  },
};

/** How warmth and challenge are asked for in the note sent on every turn. */
export const DELIVERY_INSTRUCTIONS: Record<
  "warmth" | "challenge",
  Record<DialLevel, string>
> = {
  warmth: {
    low: "Tone: reserved. No thanks, small talk or reassurance. Start straight with the question.",
    medium:
      'Tone: polite and even. At most a brief "Okay" or "Thanks" before the question.',
    high: "Tone: warm. Before the question, say one short friendly thing to the person, such as thanking them or telling them there is no rush. Never say whether the answer was good.",
  },
  challenge: {
    low: "Challenge: none. Take what they say as true and be curious about it. Do not ask for proof or numbers, and never call an answer vague.",
    medium:
      "Challenge: fair. If a claim that matters has nothing behind it, ask for one piece of evidence, such as an example or a number.",
    high: "Challenge: strong. Name the claim or choice that convinces you least, give one counterargument or alternative to it, and ask how they would answer that. Question the answer, never the person.",
  },
};

/** Follow-up questions allowed on one topic before moving on. */
export const FOLLOW_UP_LIMIT: Record<DialLevel, number> = {
  low: 1,
  medium: 2,
  high: 3,
};

export function isDialLevel(value: unknown): value is DialLevel {
  return (
    typeof value === "string" &&
    (DIAL_LEVELS as readonly string[]).includes(value)
  );
}

/** Interviewers saved before the levels existed used a 1-10 scale. */
function levelFromTen(value: number): DialLevel {
  if (value <= 3) return "low";
  return value >= 8 ? "high" : "medium";
}

/** The average of the older settings that a dial replaced. */
function legacyLevel(values: readonly unknown[]): DialLevel {
  const numbers = values.filter(
    (value): value is number =>
      typeof value === "number" && Number.isFinite(value),
  );
  if (numbers.length === 0) return "medium";
  return levelFromTen(
    numbers.reduce((sum, value) => sum + value, 0) / numbers.length,
  );
}

/** The dials in untrusted or stored input, in either format. */
export function readDials(input: Record<string, unknown>): InterviewerDials {
  const read = (key: DialKey, ...legacy: unknown[]) =>
    isDialLevel(input[key]) ? input[key] : legacyLevel(legacy);
  return {
    warmth: read("warmth", input.warmth),
    challenge: read("challenge", input.strictness, input.pushback),
    followUps: read("followUps", input.probingDepth),
    surprises: read("surprises", input.unpredictability),
  };
}

export function readSpeakingSpeed(input: Record<string, unknown>): DialLevel {
  return isDialLevel(input.speakingSpeed)
    ? input.speakingSpeed
    : legacyLevel([input.pace]);
}

export type DifficultyBand = "gentle" | "balanced" | "demanding";

const DIFFICULTY_LABELS: Record<DifficultyBand, string> = {
  gentle: "Gentle interviewer",
  balanced: "Balanced interviewer",
  demanding: "Demanding interviewer",
};

/** How hard an interviewer pushes, which decides how hard the questions get. */
export function difficultyBand({
  challenge,
}: Pick<InterviewerDials, "challenge">): DifficultyBand {
  if (challenge === "high") return "demanding";
  return challenge === "low" ? "gentle" : "balanced";
}

export function describeDifficulty(
  dials: Pick<InterviewerDials, "challenge">,
): string {
  return DIFFICULTY_LABELS[difficultyBand(dials)];
}
