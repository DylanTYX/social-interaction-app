/** What each dial changes in the app's own rules. Free and repeatable. */

import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideNextMove } from "@/modules/interview/domain/next-move";
import {
  DIAL_KEYS,
  DIAL_LEVELS,
  type DialKey,
  type DialLevel,
  type InterviewerDials,
} from "@/modules/personas/domain/dials";

/**
 * The interviewer every comparison starts from. Surprises stay off, so that
 * they do not blur the effect of another dial.
 */
export const BASE_DIALS: InterviewerDials = {
  warmth: "medium",
  challenge: "medium",
  followUps: "medium",
  surprises: "low",
};

const INTERVIEWS = 200;
const ANSWERS_PER_INTERVIEW = 8;

const claiming = (answer: string) =>
  makeAnalysis({ languageSignals: detectBehavioralSignals(answer) });

/** The answers given in every simulated interview, in turn. */
const ANSWERS: readonly { label: string; analysis: AnalysisResult }[] = [
  {
    label: "no outcome",
    analysis: makeAnalysis({
      criteria: { relevance: 4, situation: 4, action: 4, result: 1 },
    }),
  },
  { label: "strong", analysis: makeAnalysis() },
  {
    label: "vague role",
    analysis: claiming("I was involved in the migration of our main service."),
  },
  {
    label: "unclear story",
    analysis: makeAnalysis({
      criteria: { relevance: 3, situation: 2, action: 2, result: 1 },
    }),
  },
  {
    label: "thin actions",
    analysis: makeAnalysis({
      criteria: { relevance: 4, situation: 4, action: 3, result: 4 },
    }),
  },
  {
    label: "vague lesson",
    analysis: claiming("I learned to communicate earlier with stakeholders."),
  },
];

export interface DialEffect {
  /** Share of all questions, by move, most used first. */
  moves: [InterviewStrategy, number][];
  /** Per interview of `ANSWERS_PER_INTERVIEW` answers. */
  newTopics: number;
  surprises: number;
  /** Questions that quote a claim back at the candidate. */
  quotedClaims: number;
}

/** Plays the same answers to one interviewer many times over. */
export function simulateInterviews(dials: InterviewerDials): DialEffect {
  const moves = new Map<InterviewStrategy, number>();
  let quotedClaims = 0;

  for (let interview = 0; interview < INTERVIEWS; interview += 1) {
    const recentStrategies: InterviewStrategy[] = [];
    for (let turn = 0; turn < ANSWERS_PER_INTERVIEW; turn += 1) {
      const { strategy, instruction } = decideNextMove(
        ANSWERS[(interview + turn) % ANSWERS.length].analysis,
        {
          dials,
          recentStrategies,
          seed: { sessionId: `simulated-${interview}`, turnIndex: turn },
        },
      );
      recentStrategies.unshift(strategy);
      moves.set(strategy, (moves.get(strategy) ?? 0) + 1);
      if (instruction.includes("Quote")) quotedClaims += 1;
    }
  }

  const perInterview = (count: number) => count / INTERVIEWS;
  return {
    moves: [...moves]
      .map(([strategy, count]): [InterviewStrategy, number] => [
        strategy,
        count / (INTERVIEWS * ANSWERS_PER_INTERVIEW),
      ])
      .sort((a, b) => b[1] - a[1]),
    newTopics: perInterview(moves.get("PIVOT_TOPIC") ?? 0),
    surprises: perInterview(moves.get("HYPOTHETICAL_TWIST") ?? 0),
    quotedClaims: perInterview(quotedClaims),
  };
}

export function measureDial(
  dial: DialKey,
): { level: DialLevel; effect: DialEffect }[] {
  return DIAL_LEVELS.map((level) => ({
    level,
    effect: simulateInterviews({ ...BASE_DIALS, [dial]: level }),
  }));
}

export function measureAllDials() {
  return DIAL_KEYS.map((dial) => ({ dial, levels: measureDial(dial) }));
}
