import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import type { InterviewStrategy } from "./interview-strategy";

/** The five levels every criterion is marked on. */
export const LOWEST_LEVEL = 1;
export const HIGHEST_LEVEL = 5;

export interface Criterion {
  key: string;
  label: string;
  /** What to do about it, as the end of a sentence: "end on what changed". */
  advice: string;
  /**
   * What an answer at each level looks like, from 1 to 5. The candidate reads
   * these too, so they never say "they" or "you".
   */
  anchors: readonly [string, string, string, string, string];
  /** The interviewer's move when this is the weakest part of an answer. */
  strategy: InterviewStrategy;
  /** The instruction that goes with that move. */
  probe: string;
  /** Where answers scored before this rubric kept the same judgement, 0-10. */
  legacy?: readonly string[];
}

const RELEVANCE: Criterion = {
  key: "relevance",
  label: "Answers the question",
  advice: "answer the question in your first sentence",
  anchors: [
    "Does not address the question.",
    "Touches the topic but answers a different question.",
    "Answers the question eventually, or only part of it.",
    "Answers the question directly, with a little that is off the point.",
    "Answers exactly what was asked, and everything said supports it.",
  ],
  strategy: "CLARIFY_SITUATION",
  probe:
    "They did not answer what you asked. Bring them back to it in simpler words.",
};

const MOTIVATION: Criterion = {
  key: "motivation",
  label: "Motivation",
  advice: "give one reason that is specific to this role",
  anchors: [
    "Gives no reason for wanting the role.",
    "A generic reason that would fit any job.",
    "A sincere reason, loosely tied to this role.",
    "A specific reason tied to the work of this role.",
    "A specific reason tied to this role and to past work.",
  ],
  strategy: "PROBE_ACTION",
  probe:
    "Their reason could apply to any job. Ask what draws them to this one in particular.",
};

const RUBRICS: Record<InterviewRoundType, readonly Criterion[]> = {
  behavioral: [
    RELEVANCE,
    {
      key: "situation",
      label: "Situation and task",
      advice: "set the scene and your responsibility in a sentence or two",
      anchors: [
        "No real situation, only general opinion.",
        "A situation is hinted at, but where, when or why is missing.",
        "The situation is clear, but the personal responsibility is not.",
        "The situation and the personal responsibility are both clear.",
        "Both are clear and brief, and it is obvious why it was difficult or mattered.",
      ],
      strategy: "CLARIFY_SITUATION",
      probe:
        "The background is unclear. Ask what was going on and what they were responsible for.",
      legacy: ["starAnalysis.situation.quality", "starAnalysis.task.quality"],
    },
    {
      key: "action",
      label: "Your own actions",
      advice: "say what you did, step by step, not what the team did",
      anchors: [
        "No actions described.",
        "Actions are vague, or belong only to the team.",
        "Some personal actions, without much detail on how.",
        "Personal actions are specific and in a clear order.",
        "Specific personal actions, with the reasons behind the key decisions.",
      ],
      strategy: "CHALLENGE_OWNERSHIP",
      probe:
        "It is not clear what they did themselves. Ask for their own part in it, step by step.",
      legacy: ["starAnalysis.action.quality"],
    },
    {
      key: "result",
      label: "Result",
      advice: "end on what changed, with a number if you have one",
      anchors: [
        "No outcome given.",
        "An outcome is implied, or stated only as “it went well”.",
        "A clear outcome, but nothing that shows its size.",
        "A clear outcome with a number or other concrete evidence.",
        "A concrete outcome with evidence, and what was learned or changed because of it.",
      ],
      strategy: "EXPLORE_RESULT",
      probe:
        "The outcome is unclear. Ask what changed in the end and how they could tell.",
      legacy: ["starAnalysis.result.quality"],
    },
  ],
  screening: [
    RELEVANCE,
    MOTIVATION,
    {
      key: "fit",
      label: "Match with the role",
      advice: "link one thing you have done to one thing the role needs",
      anchors: [
        "Mentions nothing relevant to the role.",
        "Lists experience without linking it to the role.",
        "Links some experience to the role in general terms.",
        "Links specific experience to specific needs of the role.",
        "Links the strongest evidence to the role's most important needs.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe:
        "The link to this role is thin. Ask for one thing they have done that would help them do this job.",
    },
    {
      key: "clarity",
      label: "Clear and concise",
      advice: "make your main point first, then stop after one example",
      anchors: [
        "Very hard to follow.",
        "Rambles or jumps around, so the main point is lost.",
        "Understandable, but longer or less ordered than it needs to be.",
        "Clear and ordered, with little waste.",
        "Makes the main point first, supports it, and stops.",
      ],
      strategy: "CLARIFY_SITUATION",
      probe: "The main point got lost. Ask them for the short version.",
    },
  ],
  hr: [
    RELEVANCE,
    MOTIVATION,
    {
      key: "collaboration",
      label: "Working with others",
      advice: "give one example of how you work with other people",
      anchors: [
        "Describes no way of working with people, or blames others.",
        "Uses general words such as “team player” with nothing behind them.",
        "Describes a way of working with others, without an example.",
        "Gives a real example of working with others.",
        "Gives a real example, and shows awareness of the other person's side.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe:
        "They spoke in general terms. Ask for a recent example of working with someone else.",
    },
    {
      key: "practicalities",
      label: "Clear expectations",
      advice: "be clear on what you want next, your timing and your limits",
      anchors: [
        "Avoids the practical question.",
        "Unsure about what comes next or a possible start date.",
        "Gives partial or very broad expectations.",
        "Gives clear and reasonable expectations.",
        "Gives clear expectations with a reason, and says where there is room to move.",
      ],
      strategy: "PROBE_ACTION",
      probe:
        "Their expectations are still unclear. Ask about the one that matters most for the role.",
    },
  ],
  technical_swe: [
    {
      key: "problemFraming",
      label: "Understanding the problem",
      advice: "restate the problem and its limits before you start",
      anchors: [
        "Solves a different problem from the one set.",
        "Misses an important requirement.",
        "Understands the task, but does not check any assumptions.",
        "Restates the task and checks the main assumptions.",
        "Pins down inputs, outputs and limits, and uses them to guide the solution.",
      ],
      strategy: "CLARIFY_SITUATION",
      probe:
        "They have misread the problem. Ask them to restate the task and its limits in their own words.",
      legacy: ["technicalScores.problemFraming"],
    },
    {
      key: "approach",
      label: "Approach",
      advice: "compare two options before you commit to one",
      anchors: [
        "No workable approach.",
        "An approach that cannot fully solve the problem.",
        "A workable approach, with no reason given for it.",
        "A sensible approach, with the reason for choosing it.",
        "A strong approach, chosen after comparing it with an alternative.",
      ],
      strategy: "ASSESS_THINKING",
      probe:
        "The approach is unclear. Ask them to talk through how they would solve it, and why that way.",
      legacy: ["technicalScores.approach"],
    },
    {
      key: "correctness",
      label: "Correctness",
      advice: "walk an example through your solution",
      anchors: [
        "Wrong, or does not run.",
        "Works only for a few cases.",
        "Works for ordinary cases, with a bug or gap.",
        "Correct, apart from a small slip.",
        "Correct, and checked with an example.",
      ],
      strategy: "PROBE_ACTION",
      probe:
        "Something in the solution does not work. Ask them to walk one small example through it, without saying where the bug is.",
      legacy: ["technicalScores.correctness"],
    },
    {
      key: "complexity",
      label: "Time and memory cost",
      advice: "state the time and memory cost as you go",
      anchors: [
        "Shows no awareness of cost.",
        "States a wrong cost.",
        "States the right time cost, without a reason.",
        "States time and memory cost correctly, with a reason.",
        "Explains both costs, and what it would take to improve them.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe:
        "They have not covered cost. Ask how it behaves as the input grows, in time and in memory.",
      legacy: ["technicalScores.complexity"],
    },
    {
      key: "edgeCases",
      label: "Edge cases",
      advice: "name what could break before you are asked",
      anchors: [
        "Ignores edge cases that break the solution.",
        "Mentions one, but does not handle it.",
        "Handles the most obvious one.",
        "Names and handles the main ones.",
        "Finds the less obvious ones too, and says how to test them.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe: "Edge cases are missing. Ask which inputs would worry them most.",
      legacy: ["technicalScores.edgeCases"],
    },
    {
      key: "codeQuality",
      label: "Code quality",
      advice: "use clear names and keep each piece small",
      anchors: [
        "Very hard to read.",
        "Readable only with effort, because of names or structure.",
        "Readable, with some repetition or unclear names.",
        "Clean, with sensible names and structure.",
        "Clean enough to hand to a colleague without explaining it.",
      ],
      strategy: "ASSESS_THINKING",
      probe:
        "The code is hard to follow. Ask what they would tidy up before a colleague reviewed it.",
      legacy: ["technicalScores.codeQuality"],
    },
    {
      key: "communication",
      label: "Thinking out loud",
      advice: "say what you are doing, and why, while you work",
      anchors: [
        "No explanation at all.",
        "Explains very little, so the reasoning is hidden.",
        "Says what is being done, but not why.",
        "Explains what is being done and why.",
        "Explains each decision clearly enough for someone to follow without seeing the code.",
      ],
      strategy: "ASSESS_THINKING",
      probe:
        "Their reasoning is hidden. Ask them to explain the main decision and why they made it.",
      legacy: ["technicalScores.communication"],
    },
  ],
  system_design: [
    {
      key: "requirements",
      label: "Requirements",
      advice: "agree on users, features and scale before you draw anything",
      anchors: [
        "Starts designing with no idea of what is needed.",
        "Assumes requirements without saying so.",
        "Lists the main features, but not the scale.",
        "Agrees on features and rough scale.",
        "Agrees on features, scale and what to leave out, and refers back to them.",
      ],
      strategy: "CLARIFY_SITUATION",
      probe:
        "The requirements are loose. Ask who uses the system and how much traffic it must handle.",
      legacy: ["technicalScores.problemFraming"],
    },
    {
      key: "architecture",
      label: "Overall design",
      advice: "name each part and what flows between them",
      anchors: [
        "No coherent design.",
        "Lists technologies without saying how the parts fit together.",
        "A reasonable design with a missing or unclear part.",
        "A complete design, with a clear path for the main request.",
        "A complete and simple design that clearly meets the stated needs.",
      ],
      strategy: "PROBE_ACTION",
      probe:
        "A part of the design is missing. Ask them to follow one request from the user to the database and back.",
      legacy: ["technicalScores.approach"],
    },
    {
      key: "depth",
      label: "Depth",
      advice: "take one part and explain how it works inside",
      anchors: [
        "Only names parts.",
        "Gives one shallow detail.",
        "Explains one part in outline.",
        "Explains the inside of one important part, such as its data model.",
        "Explains the hardest part in detail, including how it fails.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe:
        "The design is still at a high level. Pick its most important part and ask how it works inside.",
      legacy: ["technicalScores.correctness"],
    },
    {
      key: "tradeoffs",
      label: "Trade-offs",
      advice: "say what each choice costs you",
      anchors: [
        "Mentions no alternatives.",
        "Presents choices as facts.",
        "Mentions an alternative, without comparing it.",
        "Compares an alternative and gives a reason for the choice.",
        "Says what each main choice costs, and when a different one would be better.",
      ],
      strategy: "CHALLENGE_OWNERSHIP",
      probe:
        "They gave a choice without its cost. Ask what they gave up by choosing it.",
      legacy: ["technicalScores.complexity"],
    },
    {
      key: "scalability",
      label: "Scale and failure",
      advice: "say what breaks first as traffic grows",
      anchors: [
        "Does not consider growth or failure.",
        "Says 'add more servers' or similar.",
        "Names one bottleneck.",
        "Names the main bottleneck and how to relieve it.",
        "Works out the bottleneck from numbers, and covers what happens when a part fails.",
      ],
      strategy: "DRILL_SPECIFICITY",
      probe:
        "They have not covered growth or failure. Ask what breaks first with ten times the traffic.",
      legacy: ["technicalScores.edgeCases"],
    },
    {
      key: "communication",
      label: "Clear explanation",
      advice: "give the outline first, then the detail",
      anchors: [
        "Very hard to follow.",
        "Jumps between levels of detail.",
        "Can be followed with some effort.",
        "Goes from outline to detail in a clear order.",
        "Leads the discussion, and checks that the listener is following.",
      ],
      strategy: "ASSESS_THINKING",
      probe:
        "The explanation jumped around. Ask them to give the outline in a few sentences.",
      legacy: ["technicalScores.communication"],
    },
  ],
  cs_fundamentals: [
    {
      key: "accuracy",
      label: "Accuracy",
      advice: "give an exact definition before you explain it",
      anchors: [
        "Wrong about the core idea.",
        "Mixes a correct point with a serious mistake.",
        "Broadly right, but loose or incomplete.",
        "Correct, with a small imprecision.",
        "Correct and precise, including the conditions it depends on.",
      ],
      strategy: "CLARIFY_SITUATION",
      probe:
        "The core idea is off. Ask them to explain it again with a small example, without correcting them.",
      legacy: ["technicalScores.correctness"],
    },
    {
      key: "reasoning",
      label: "How and why",
      advice: "explain how it works, not only what it is",
      anchors: [
        "Only names the concept.",
        "Repeats a definition without the mechanism.",
        "Explains part of how it works.",
        "Explains how it works and why.",
        "Explains the mechanism well enough to predict how it behaves in a new case.",
      ],
      strategy: "ASSESS_THINKING",
      probe:
        "They defined it without explaining it. Ask how it works underneath.",
      legacy: ["technicalScores.approach"],
    },
    {
      key: "grounding",
      label: "Real example",
      advice: "name one place where you have seen it matter",
      anchors: [
        "No example.",
        "An example that does not fit.",
        "A textbook example.",
        "A realistic example that shows why it matters.",
        "An example from real work or study, with what happened.",
      ],
      strategy: "PROBE_ACTION",
      probe:
        "It is still abstract. Ask for a real case where it made a difference.",
      legacy: ["technicalScores.problemFraming"],
    },
    {
      key: "tradeoffs",
      label: "Alternatives",
      advice: "say when you would choose the alternative",
      anchors: [
        "Mentions no alternative.",
        "Names an alternative only.",
        "Gives one difference between the two.",
        "Says when each one is the better choice.",
        "Compares them on cost and behaviour, with a clear rule for choosing.",
      ],
      strategy: "CHALLENGE_OWNERSHIP",
      probe:
        "They did not compare it with anything. Ask when the alternative would be better.",
      legacy: ["technicalScores.complexity"],
    },
  ],
};

export function rubricFor(
  roundType: InterviewRoundType | null | undefined,
): readonly Criterion[] {
  return RUBRICS[roundType ?? "behavioral"] ?? RUBRICS.behavioral;
}

/** Null when that type of round is not marked on it. */
export function findCriterion(
  roundType: InterviewRoundType | null | undefined,
  key: unknown,
): Criterion | null {
  return (
    rubricFor(roundType).find((criterion) => criterion.key === key) ?? null
  );
}
