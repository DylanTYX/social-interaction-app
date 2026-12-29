import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

/** What the coach is told a good answer looks like. */
interface CoachRubric {
  shape: string;
  signals: string[];
  failureModes: string[];
  /** What the suggested answer has to demonstrate. */
  exemplar: string;
}

export const COACH_RUBRICS: Record<InterviewRoundType, CoachRubric> = {
  screening: {
    shape:
      "Two beats: where they are now and what they have done, then the specific reason this role is the next step.",
    signals: [
      "names something concrete about this company or role — a product, a decision, a post — not a generic compliment",
      "connects one strand of their own experience to what the role actually demands, rather than listing all of it",
      "stays inside roughly ninety seconds; a screening answer is a trailer, not the film",
      "ends somewhere deliberate, ideally on something they want to know back",
    ],
    failureModes: [
      "an answer that would work word-for-word at any other employer",
      "a chronological read-out of the resume, oldest job first",
      "enthusiasm standing in for a reason — 'I'm really passionate about this space'",
      "trailing off rather than landing",
    ],
    exemplar:
      "A ninety-second answer that a recruiter could repeat back accurately after hearing it once.",
  },

  behavioral: {
    shape:
      "Situation, Task, Action, Result — one incident, told in the first person.",
    signals: [
      "a situation with a time and a place, not a category of situation",
      "'I' rather than 'we' on the actions that mattered, so the ownership is legible",
      "a result with a number, a date or a decision attached to it",
      "what it cost, what was traded away, or what they would do differently",
    ],
    failureModes: [
      "'we' throughout, leaving no way to tell what the candidate personally did",
      "general philosophy about teamwork instead of one specific incident",
      "the story stopping at the action, with the result never stated",
      "a result that is unquantified — 'it went really well', 'the client was happy'",
    ],
    exemplar:
      "One incident, fully closed out, where the candidate's own decisions are the reason the result happened.",
  },

  hr: {
    shape:
      "Priorities in rank order, then logistics answered plainly, then a question only this company could be asked.",
    signals: [
      "ranks what they want rather than listing it, so the trade-offs are visible",
      "gives a real range on compensation and a real date on notice, rather than deflecting",
      "evidences a value from something they actually did, instead of naming it as an adjective",
      "closes with a question that shows they have thought about this specific company",
    ],
    failureModes: [
      "'I'm flexible' as an answer to a logistics question, which reads as unprepared rather than easy-going",
      "values as adjectives — 'collaborative', 'growth-minded' — with nothing behind them",
      "'no questions from me', which is the most expensive sentence in an HR round",
      "an answer about what they want that never says what they would give up",
    ],
    exemplar:
      "An answer that makes the candidate easy to place: clear on priorities, unambiguous on logistics, specific about this employer.",
  },

  technical_swe: {
    shape:
      "Restate and constrain the problem, state the approach and why, then the code, then complexity, then edge cases.",
    signals: [
      "states time and space complexity, both, and correctly",
      "handles the edge cases the problem implies — empty input, duplicates, overflow, the boundary",
      "justifies the data structure against the alternative it beat, rather than asserting it",
      "names things readably and structures the code so it can be read once",
    ],
    failureModes: [
      "code delivered with no narration, so the reasoning is invisible",
      "a brute-force solution offered without acknowledging that it is one",
      "complexity stated confidently and wrongly",
      "no edge cases considered at all",
    ],
    exemplar:
      "A solution where the reasoning arrives before the code and the complexity claim survives checking.",
  },

  system_design: {
    shape:
      "Requirements and scale first, then architecture, then the tradeoff being made and what it costs.",
    signals: [
      "quantified requirements before any component is named — reads, writes, latency, growth",
      "a capacity estimate that goes on to constrain a later choice, rather than sitting unused",
      "each component justified against the alternative it displaced",
      "names explicitly what the design gives up, and under what conditions it breaks",
    ],
    failureModes: [
      "naming components without saying what problem each one solves",
      "'scalable and highly available' asserted rather than derived",
      "no numbers anywhere, so every choice is unfalsifiable",
      "no tradeoff acknowledged, which means no design decision was actually made",
    ],
    exemplar:
      "A design whose numbers come first and whose weakest point the candidate names before the interviewer does.",
  },

  cs_fundamentals: {
    shape:
      "Define the concept precisely, contrast it with the one it is most often confused with, then give a concrete case where the difference changed a decision.",
    signals: [
      "a definition that states the mechanism rather than restating the name",
      "names the alternative it is being contrasted with, and when that one wins instead",
      "grounds it in something they actually built, debugged or measured",
      "states the cost of the choice, not only its benefit",
    ],
    failureModes: [
      "a memorised textbook definition with no example attached to it",
      "stated confidently and wrongly, which is worse here than hedging",
      "'faster' or 'more scalable' asserted with no mechanism behind it",
      "cannot say when the alternative would be the better choice",
    ],
    exemplar:
      "An answer where the definition is precise, the contrast is explicit, and the example proves they have met the concept outside a textbook.",
  },
};
