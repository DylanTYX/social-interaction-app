import type { InterviewStrategy } from "@/modules/assessment/domain/response-analyzer";

/** Shown to the user and sent to the interviewer model as an instruction. */
export const STRATEGY_REASONS: Record<
  "behavioral" | "technical",
  Record<InterviewStrategy, string>
> = {
  behavioral: {
    CLARIFY_SITUATION:
      "Key context is missing, so ask for the situation and task first.",
    DRILL_SPECIFICITY: "The answer is too vague, so ask for concrete details.",
    CHALLENGE_OWNERSHIP:
      "Ownership looks weak, so push on the candidate's personal role.",
    EXPLORE_RESULT:
      "The result is not clear or quantified, so probe for impact.",
    ACKNOWLEDGE_STRENGTH:
      "The response is strong, so raise the bar and push deeper.",
    PROBE_ACTION:
      "The answer is usable, but the action details need more depth.",
    ASSESS_THINKING:
      "The reasoning is not visible, so ask them to think out loud.",
    PIVOT_TOPIC:
      "This thread has given what it will give, so change direction — ask about a different competency the round has not touched yet.",
    HYPOTHETICAL_TWIST:
      "The story is solid, so twist it — ask what they would have done if their approach had not worked, or if a key constraint had been different.",
  },
  technical: {
    CLARIFY_SITUATION:
      "The problem has been mis-framed, so pin down requirements and constraints before anything else.",
    DRILL_SPECIFICITY:
      "Complexity and edge cases are unaddressed, so ask what it costs and where it breaks.",
    CHALLENGE_OWNERSHIP:
      "The design reads as a recited pattern, so ask why they chose it over the alternatives.",
    EXPLORE_RESULT:
      "The outcome is unclear, so ask what the solution actually achieves and how they would measure it.",
    ACKNOWLEDGE_STRENGTH:
      "The solution is strong, so raise the difficulty — scale it up or add a constraint.",
    PROBE_ACTION:
      "The approach is sound but the solution is incomplete, so probe the implementation.",
    ASSESS_THINKING:
      "The approach is unclear, so make them reason out loud through their thinking.",
    PIVOT_TOPIC:
      "This problem has given what it will give, so change direction — open a different aspect of the system the round has not touched yet.",
    HYPOTHETICAL_TWIST:
      "The solution works as stated, so change one constraint — ten times the load, a dependency goes down, the budget halves — and ask what breaks first.",
  },
};
