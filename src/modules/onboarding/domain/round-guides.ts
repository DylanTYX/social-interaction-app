import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

interface RoundGuide {
  shape: string;
  good: string[];
  costly: string[];
}

/** What a strong answer looks like, written to the candidate. */
export const ROUND_GUIDES: Record<InterviewRoundType, RoundGuide> = {
  screening: {
    shape:
      "Two beats: where you are now, then why this role is your next step.",
    good: [
      "Name something specific about this company or role, not a compliment that fits any employer.",
      "Link one strand of your experience to what the role needs, instead of walking through your whole resume.",
      "Keep it to about ninety seconds.",
      "Finish on your strongest point.",
    ],
    costly: [
      "An answer that would work word for word at another company.",
      "Your resume read out in order, oldest job first.",
      "Enthusiasm in place of a reason: “I'm really passionate about this space.”",
      "Trailing off instead of finishing.",
    ],
  },
  behavioral: {
    shape:
      "One real incident, told in the first person: Situation, Task, Action, Result.",
    good: [
      "Pick a situation with a time and a place, not a kind of situation.",
      "Say “I” for the actions that mattered, so it is clear what you did.",
      "Attach a number, a date or a decision to the result.",
      "Say what it cost, or what you would do differently.",
    ],
    costly: [
      "“We” throughout, so nobody can tell what you did.",
      "Your general view on teamwork instead of one story.",
      "Stopping at the action without saying how it ended.",
      "A result with no measure: “it went really well”.",
    ],
  },
  hr: {
    shape:
      "What you want and why, the practical details answered plainly, and one real example of working with other people.",
    good: [
      "Rank what you want, so the trade-offs are clear.",
      "Give a real salary range and a real notice period.",
      "Show a value through something you did, not an adjective.",
      "Give one real example of working with someone else, including their side of it.",
    ],
    costly: [
      "“I'm flexible” as the answer to a logistics question.",
      "Values as adjectives, like “collaborative”, with nothing behind them.",
      "Blaming the other person when asked about a disagreement.",
      "Saying what you want without saying what you would give up.",
    ],
  },
  technical_swe: {
    shape:
      "Restate the problem and its limits, explain your approach and why, write the code, then give its complexity and edge cases.",
    good: [
      "Think out loud, so your reasoning arrives before the code.",
      "Say why your data structure beats the alternative.",
      "State both time and space complexity, and check them.",
      "Handle the edge cases the problem implies: empty input, duplicates, overflow, the boundaries.",
    ],
    costly: [
      "Coding in silence, so your reasoning is invisible.",
      "A brute-force solution offered without saying that it is one.",
      "A complexity claim that does not survive checking.",
      "No edge cases at all.",
    ],
  },
  system_design: {
    shape:
      "Requirements and scale first, then the architecture, then the trade-off you are making and what it costs.",
    good: [
      "Put numbers on the requirements before naming a component: reads, writes, latency, growth.",
      "Make an estimate, then use it to justify a later choice.",
      "Justify each component against the one it replaced.",
      "Say what your design gives up, and when it breaks.",
    ],
    costly: [
      "Components named without the problem each one solves.",
      "“Scalable and highly available” stated rather than shown.",
      "No numbers anywhere, so no choice can be checked.",
      "No trade-off, which means no decision was made.",
    ],
  },
  cs_fundamentals: {
    shape:
      "Define it precisely, contrast it with what it is confused with, then give a case where the difference mattered.",
    good: [
      "Explain the mechanism, not just the name.",
      "Name the alternative, and when that one is the better choice.",
      "Ground it in something you built, debugged or measured.",
      "State the cost as well as the benefit.",
    ],
    costly: [
      "A textbook definition with no example.",
      "Being confidently wrong, which costs more here than hedging.",
      "“Faster” or “more scalable” with no mechanism behind it.",
      "Not knowing when the alternative would win.",
    ],
  },
};
