import type { AnswerTip } from "@/modules/assessment/domain/answer-tip";

export type DemoTurn =
  | { role: "ai"; content: string }
  | { role: "user"; content: string; tip: AnswerTip };

/** A short exchange that loops. */
export const SCRIPT: DemoTurn[] = [
  {
    role: "ai",
    content:
      "Let's start simple. Tell me about a time you led a project under a tight deadline.",
  },
  {
    role: "user",
    content:
      "We had two weeks to ship a checkout redesign before a holiday sale. I cut the scope to the three changes that mattered most and dropped two nice-to-haves. We shipped a day early, and conversion rose 12%.",
    tip: {
      strength: "You ended on a clear result with a number.",
      nextStep: "Say how you chose what to cut.",
    },
  },
  {
    role: "ai",
    content:
      "You said you dropped two nice-to-haves. How did you decide which two?",
  },
  {
    role: "user",
    content:
      "I ranked what was left by reach and effort. Saved cards would reach under 10% of the sale's buyers, and gift wrapping cost the most for the least. I checked both numbers with our analyst first.",
    tip: {
      strength: "You gave the reasons behind the cut and checked the numbers.",
      nextStep: "Add what you would do differently next time.",
    },
  },
];
