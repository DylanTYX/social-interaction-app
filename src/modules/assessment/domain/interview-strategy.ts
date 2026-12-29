/** The follow-up moves the interviewer can make. Stored with every answer. */
const INTERVIEW_STRATEGIES = [
  "CLARIFY_SITUATION",
  "PROBE_ACTION",
  "CHALLENGE_OWNERSHIP",
  "EXPLORE_RESULT",
  "ACKNOWLEDGE_STRENGTH",
  "DRILL_SPECIFICITY",
  "ASSESS_THINKING",
  "PIVOT_TOPIC",
  "HYPOTHETICAL_TWIST",
] as const;

export type InterviewStrategy = (typeof INTERVIEW_STRATEGIES)[number];

export function isInterviewStrategy(
  value: unknown,
): value is InterviewStrategy {
  return (
    typeof value === "string" &&
    (INTERVIEW_STRATEGIES as readonly string[]).includes(value)
  );
}
