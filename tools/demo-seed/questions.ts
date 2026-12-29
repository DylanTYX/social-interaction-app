/** Picks each session's questions, working through the content in order. */

import { type AnswerNotes, round1, type Tier } from "./authored-analysis";
import { SCREENING_QUESTIONS, STORIES, TECHNICAL_PROBLEMS } from "./content";
import { type PlannedSession, ROUND_QUESTIONS } from "./plan";

export interface PlannedQuestion {
  question: string;
  answerFor: (tier: Tier) => string;
  notes: AnswerNotes;
}

interface SessionQuestions {
  questions: PlannedQuestion[];
  /** How well the session covered each competency, 0-1. */
  covered: Record<string, number>;
}

/** Cycles through a list, across every call. */
function cycle<T>(items: T[]): () => T {
  let next = 0;
  return () => items[next++ % items.length];
}

/** Call the result once per session, in plan order. */
export function createQuestionPicker(
  random: () => number,
): (plan: PlannedSession) => SessionQuestions {
  const nextStory = cycle(STORIES);
  const nextProblem = cycle(TECHNICAL_PROBLEMS);
  const nextScreening = cycle(SCREENING_QUESTIONS);

  function behavioural(): SessionQuestions {
    const story = nextStory();
    return {
      covered: Object.fromEntries(
        story.competencies.map((competency) => [
          competency,
          round1(0.45 + random() * 0.3),
        ]),
      ),
      questions: [
        {
          question: story.question,
          answerFor: (tier) =>
            (tier === "weak"
              ? [
                  story.situation,
                  story.taskWe,
                  story.actionVague,
                  story.resultVague,
                ]
              : [
                  story.situation,
                  story.taskI,
                  story.actionSpecific,
                  ...(tier === "ok"
                    ? [story.resultVague]
                    : [story.resultQuantified, story.reflection]),
                ]
            ).join(" "),
          notes: {
            strength: "A clear situation, set in a sentence.",
            gap: "The result is described but never measured.",
            followup: "measurable outcome",
          },
        },
        {
          question: story.followUp,
          answerFor: (tier) =>
            tier === "weak" ? story.followUpWeak : story.followUpStrong,
          notes: {
            strength: "Owned the decision in the first person.",
            gap: "Your own role is hard to separate from what the team did.",
            followup: "personal ownership",
          },
        },
      ],
    };
  }

  function technical(): SessionQuestions {
    const problem = nextProblem();
    return {
      covered: { scale_tradeoffs: 0.62, communication: 0.5 },
      questions: [
        {
          question: problem.question,
          answerFor: (tier) => problem[tier],
          notes: {
            strength: "Compared two approaches before choosing.",
            gap: "Edge cases were only named when prompted.",
            followup: "edge cases",
          },
        },
        {
          question: problem.followUp,
          answerFor: (tier) =>
            tier === "weak" ? problem.followUpWeak : problem.followUpStrong,
          notes: {
            strength: "Explained why, not only what.",
            gap: "Jumped to code without stating complexity or edge cases.",
            followup: "complexity",
          },
        },
      ],
    };
  }

  function screening(): SessionQuestions {
    const item = nextScreening();
    return {
      covered: { communication: 0.55 },
      questions: [
        {
          question: item.question,
          answerFor: (tier) => (tier === "weak" ? item.weak : item.strong),
          notes: {
            strength: "Background summarised concisely.",
            gap: "Motivation stays general rather than tied to this role.",
            followup: "motivation",
          },
        },
      ],
    };
  }

  const pickers = {
    behavioral: behavioural,
    technical_swe: technical,
    screening,
  };

  return (plan) => {
    const picked: SessionQuestions = { questions: [], covered: {} };
    const answers = plan.leftAfter ?? ROUND_QUESTIONS[plan.type];
    while (picked.questions.length < answers) {
      const { questions, covered } = pickers[plan.type]();
      picked.questions.push(...questions);
      Object.assign(picked.covered, covered);
    }
    picked.questions.length = answers;
    return picked;
  };
}
