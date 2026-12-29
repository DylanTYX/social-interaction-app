import type { DialLevel, InterviewerDials } from "./dials";

/** The answer the sample replies respond to. */
export const SAMPLE_ANSWER =
  "We redesigned the checkout page, and sales went up.";

const OPENERS: Record<DialLevel, string> = {
  low: "",
  medium: "Okay, thanks. ",
  high: "Thanks for telling me about that, and take your time with this one. ",
};

const QUESTIONS: Record<DialLevel, string> = {
  low: "What was it like to work on that?",
  medium: "How did you know the new page was the reason?",
  high: "Sales often go up on their own around a launch. Why should I believe it was your redesign?",
};

/** What an interviewer with these dials might say to `SAMPLE_ANSWER`. */
export function sampleReply({
  warmth,
  challenge,
}: Pick<InterviewerDials, "warmth" | "challenge">): string {
  return OPENERS[warmth] + QUESTIONS[challenge];
}
