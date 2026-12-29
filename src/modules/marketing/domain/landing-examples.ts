import {
  averageCriteria,
  overallScore,
} from "@/modules/assessment/domain/criteria";
import type { MarkedCriterion } from "@/modules/assessment/domain/practice-focus";
import { rubricFor } from "@/modules/assessment/domain/rubrics";

/** One example behavioural round, as the analyzer might have marked it. */
const EXAMPLE_MARKS = [
  { relevance: 5, situation: 4.2, action: 4, result: 3 },
  { relevance: 4.4, situation: 4, action: 3.6, result: 2.8 },
  { relevance: 4, situation: 3.8, action: 2.6, result: 2 },
  { relevance: 4.6, situation: 4, action: 3.8, result: 2.4 },
];

const scores = EXAMPLE_MARKS.map((marks) => overallScore(marks) ?? 0);

/** Worked out as a real report is, so the parts always add up to the score. */
export const EXAMPLE_REPORT: {
  score: number;
  selfRating: number;
  criteria: MarkedCriterion[];
  nextStep: string;
} = {
  score: scores.reduce((sum, score) => sum + score, 0) / scores.length,
  selfRating: 4,
  criteria: averageCriteria("behavioral", EXAMPLE_MARKS).map((criterion) => ({
    ...criterion,
    description:
      rubricFor("behavioral").find(({ key }) => key === criterion.key)?.anchors[
        Math.round(criterion.average) - 1
      ] ?? "",
  })),
  nextStep:
    "Three of your four stories stop before the outcome. Add one number: time saved, errors reduced, people helped.",
};

/** The answer under "It follows up on what you actually said". */
export const FOLLOW_UP_EXAMPLE = {
  answerBefore: "When our checkout API kept timing out during a sale, I ",
  marker: "helped with",
  answerAfter:
    " the fix. We put a cache in front of pricing and the alerts stopped.",
  reading: "your personal role is unclear",
  followUp:
    "You said you helped with the fix. Which part of it were you responsible for?",
} as const;
