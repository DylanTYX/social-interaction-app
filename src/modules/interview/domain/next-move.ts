import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { type Criterion, rubricFor } from "@/modules/assessment/domain/rubrics";
import {
  FOLLOW_UP_LIMIT,
  type InterviewerDials,
} from "@/modules/personas/domain/dials";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";

import { chooseEvidenceProbe } from "./evidence-probes";
import { chooseSurprise, type TurnSeed } from "./surprises";

export interface MoveContext {
  dials: InterviewerDials;
  /** The moves made so far, newest first. */
  recentStrategies: readonly InterviewStrategy[];
  /** Makes surprises reproducible. */
  seed: TurnSeed;
  /** A question about a competency the round has not covered yet. */
  uncoveredCompetency?: string | null;
}

export interface NextMove {
  strategy: InterviewStrategy;
  /** What the interviewer is told to do. */
  instruction: string;
}

/** Below this, a criterion was clearly missed. */
const MISSED_BELOW = 2.5;
/** Below this, it was only partly met. */
const PARTLY_MET_BELOW = 3.5;

const NEW_TOPIC: Record<InterviewRoundType, string> = {
  behavioral:
    "Leave this story. Ask about a different kind of situation from the ones covered so far.",
  screening:
    "Leave this topic. Move to another one this conversation should cover: their background, why this role, or how they fit it.",
  hr: "Leave this topic. Move to another one this conversation should cover: motivation, working with others, or practical expectations.",
  technical_swe:
    "Stay on the same problem, but move to a part of it you have not discussed yet: testing it, its cost, or another way to solve it. Do not set a new problem.",
  system_design:
    "Stay on the same system, but move to a part you have not discussed yet, such as how data is stored, what happens in a failure, or how it grows.",
  cs_fundamentals:
    "Leave this concept. Ask about a different one from the same area.",
};

const GO_DEEPER =
  "The answer holds up. Go one level deeper into the reasoning behind it, with a harder question.";

/** Follow-ups asked since the interviewer last moved to a new topic. */
export function followUpsOnTopic(
  recentStrategies: readonly InterviewStrategy[],
): number {
  const lastMove = recentStrategies.indexOf("PIVOT_TOPIC");
  return lastMove === -1 ? recentStrategies.length : lastMove;
}

/** The part of the answer most worth asking about, or null if it holds up. */
function weakPoint({ roundType, criteria }: AnalysisResult): Criterion | null {
  const rubric = rubricFor(roundType);
  const level = ({ key }: Criterion) => criteria[key] ?? Infinity;
  const missed = rubric.find((criterion) => level(criterion) < MISSED_BELOW);
  if (missed) return missed;

  const lowest = rubric.reduce((a, b) => (level(b) < level(a) ? b : a));
  return level(lowest) < PARTLY_MET_BELOW ? lowest : null;
}

function newTopic(
  roundType: InterviewRoundType,
  uncoveredCompetency: string | null | undefined,
): NextMove {
  const suggestion =
    roundType === "behavioral" && uncoveredCompetency
      ? ` For example: ${uncoveredCompetency}`
      : "";
  return {
    strategy: "PIVOT_TOPIC",
    instruction: NEW_TOPIC[roundType] + suggestion,
  };
}

/** What the interviewer does after an answer. */
export function decideNextMove(
  analysis: AnalysisResult,
  context: MoveContext,
): NextMove {
  const { dials, recentStrategies, seed, uncoveredCompetency } = context;
  const { roundType } = analysis;
  const followUps = followUpsOnTopic(recentStrategies);
  if (followUps >= FOLLOW_UP_LIMIT[dials.followUps]) {
    return newTopic(roundType, uncoveredCompetency);
  }

  const weak = weakPoint(analysis);
  if (weak?.strategy !== "CLARIFY_SITUATION") {
    const probe = chooseEvidenceProbe(
      analysis.languageSignals,
      dials.challenge,
    );
    if (probe) return probe;
  }
  if (weak) return { strategy: weak.strategy, instruction: weak.probe };

  const surprise = chooseSurprise({
    level: dials.surprises,
    roundType,
    recentStrategies,
    seed,
  });
  if (surprise) {
    return {
      strategy: "HYPOTHETICAL_TWIST",
      instruction: `The answer holds up. Ask something they will not expect, in your own words: ${surprise}`,
    };
  }

  return followUps > 0
    ? newTopic(roundType, uncoveredCompetency)
    : { strategy: "ACKNOWLEDGE_STRENGTH", instruction: GO_DEEPER };
}
