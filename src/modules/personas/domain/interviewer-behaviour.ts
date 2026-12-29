import type { DialLevel, InterviewerDials } from "./dials";

const WARMTH_WORDS: Record<DialLevel, string> = {
  low: "Reserved",
  medium: "Polite",
  high: "Warm",
};

const CHALLENGE_WORDS: Record<DialLevel, string> = {
  low: "patient",
  medium: "fair",
  high: "demanding",
};

/** An interviewer in three words: "Warm and patient". */
export function describeStyle({
  warmth,
  challenge,
}: Pick<InterviewerDials, "warmth" | "challenge">): string {
  return `${WARMTH_WORDS[warmth]} and ${CHALLENGE_WORDS[challenge]}`;
}
