import {
  type PersonaConfig,
  PRESET_PERSONAS,
} from "@/modules/personas/domain/persona-engine";
import { personaConfigEquals } from "@/modules/personas/domain/persona-library";
import type { InterviewLoopConfig } from "@/modules/rounds/domain/interview-rounds";
import {
  questionsForRound,
  withQuestions,
} from "@/modules/rounds/domain/round-length";

/** How hard an interview is, which decides the setup's starting choices. */
export const PRACTICE_LEVELS = ["guided", "realistic", "tough"] as const;

export type PracticeLevel = (typeof PRACTICE_LEVELS)[number];

interface PracticeLevelSpec {
  label: string;
  hint: string;
  interviewer: PersonaConfig;
  questions: number;
  /** Whether a tip follows each answer, rather than all of it at the end. */
  tips: boolean;
}

export const PRACTICE_LEVEL_SPECS: Record<PracticeLevel, PracticeLevelSpec> = {
  guided: {
    label: "Guided",
    hint: "New to interviews. Friendly and short, with a tip after each answer.",
    interviewer: PRESET_PERSONAS["isabella rodriguez"],
    questions: 4,
    tips: true,
  },
  realistic: {
    label: "Realistic",
    hint: "Interviewing soon. Runs like the real thing.",
    interviewer: PRESET_PERSONAS["sarah chen"],
    questions: 6,
    tips: false,
  },
  tough: {
    label: "Tough",
    hint: "Want to be pushed. Harder questions and deeper follow-ups.",
    interviewer: PRESET_PERSONAS["aisyah rahman"],
    questions: 8,
    tips: false,
  },
};

export const DEFAULT_LEVEL: PracticeLevel = "guided";

export function isPracticeLevel(value: unknown): value is PracticeLevel {
  return (
    typeof value === "string" &&
    (PRACTICE_LEVELS as readonly string[]).includes(value)
  );
}

export function setLoopQuestions(
  loop: InterviewLoopConfig,
  questions: number,
): InterviewLoopConfig {
  return {
    ...loop,
    rounds: loop.rounds.map((round) => withQuestions(round, questions)),
  };
}

/** What choosing a level fills in. All of it can be changed afterwards. */
export function levelDefaults(
  level: PracticeLevel,
  loop: InterviewLoopConfig,
): {
  level: PracticeLevel;
  personaConfig: PersonaConfig;
  liveCoachingEnabled: boolean;
  interviewLoop: InterviewLoopConfig;
} {
  const { interviewer, questions, tips } = PRACTICE_LEVEL_SPECS[level];
  return {
    level,
    personaConfig: interviewer,
    liveCoachingEnabled: tips,
    interviewLoop: setLoopQuestions(loop, questions),
  };
}

/** Whether everything a level fills in is still as that level set it. */
export function matchesLevel(
  level: PracticeLevel,
  setup: {
    personaConfig: PersonaConfig;
    liveCoachingEnabled: boolean;
    interviewLoop: InterviewLoopConfig;
  },
): boolean {
  const { interviewer, questions, tips } = PRACTICE_LEVEL_SPECS[level];
  return (
    setup.liveCoachingEnabled === tips &&
    personaConfigEquals(setup.personaConfig, interviewer) &&
    setup.interviewLoop.rounds.every(
      (round) => questionsForRound(round) === questions,
    )
  );
}
