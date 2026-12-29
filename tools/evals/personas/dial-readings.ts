/** Reads what every consumer of a dial produces at one setting. */

import { describeDifficulty } from "@/modules/assessment/domain/interview-difficulty";
import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import { detectBehavioralSignals } from "@/modules/assessment/domain/text-metrics";
import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import {
  decideInterviewAction,
  estimateFollowupDifficulty,
} from "@/modules/interview/domain/decision-engine";
import {
  acceptanceBar,
  acknowledgementWords,
  contestCount,
  type DialValue,
  followupsBeforeMoving,
  paceWordBudget,
  reAskAllowance,
  specificsRequired,
  unchallengedAllowed,
} from "@/modules/personas/domain/dial-rules";
import {
  generatePersonaPrompt,
  type PersonaConfig,
} from "@/modules/personas/domain/persona-engine";
import { paceToRatePercent } from "@/modules/speech/domain/speech-voices";

import { type DialKey, neutralPersona } from "./dial-consumers";

/** Turns per seeded sweep. */
export const SWEEP_TURNS = 200;

/** A middling answer, so no dial is pinned at a ceiling or a floor. */
export const MIDDLING: AnalysisResult = makeAnalysis({
  overallScore: 58,
  specificityMetrics: {
    hasMetrics: false,
    metricCount: 0,
    hasTimeframes: false,
    hasStakeholders: true,
    vaguenessScore: 7,
    concreteExamples: 0,
  },
  responseQuality: {
    length: 46,
    isRelevant: true,
    addressesExplicitly: true,
    depthLevel: "surface",
    thinkingVisible: false,
  },
  strengths: [],
  gaps: ["no metrics", "unclear personal ownership"],
  followupTopics: ["what was cut", "how the decision was made"],
});

/** The slow-down rule only applies to strong answers. */
const STRONG = makeAnalysis({ overallScore: 86 });

/** One hedged answer per signal type, in the order the engine ranks them. */
const PROBE_FIXTURES = [
  {
    signal: "ownership",
    text: "I was involved in the migration effort for our main service.",
  },
  {
    signal: "decision",
    text: "We decided to move to Kafka for the event pipeline.",
  },
  {
    signal: "leadership",
    text: "I led the replatforming of our checkout system.",
  },
  {
    signal: "attribution",
    text: "It wasn't my fault — they didn't deliver the API on time.",
  },
  {
    signal: "impact",
    text: "My caching change made the whole app significantly faster.",
  },
  {
    signal: "technical",
    text: "I optimized the database when the reports got slow.",
  },
  {
    signal: "learning",
    text: "I learned to communicate earlier with stakeholders.",
  },
] as const;

const CURVEBALLS = new Set(["PIVOT_TOPIC", "HYPOTHETICAL_TWIST"]);

/** Every line of the system prompt this dial changes from the neutral one. */
function promptDelta(dial: DialKey, value: DialValue): string {
  const neutral = generatePersonaPrompt(neutralPersona()).split("\n");
  const changed = generatePersonaPrompt({
    ...neutralPersona(),
    [dial]: value,
  } as PersonaConfig).split("\n");

  return changed.filter((line, index) => line !== neutral[index]).join(" | ");
}

/** The band phrase a dial writes, for display. */
export function promptBand(
  dial: DialKey,
  persona: PersonaConfig,
): string | null {
  const prompt = generatePersonaPrompt(persona);
  const first = (patterns: RegExp[]) => {
    for (const pattern of patterns) {
      const match = prompt.match(pattern);
      if (match) return match[1] ?? match[0];
    }
    return null;
  };

  switch (dial) {
    case "strictness":
      return first([
        /(high expectations and won't tolerate mediocrity)/,
        /(moderate standards)/,
        /(flexible and understanding)/,
      ]);
    case "warmth":
      return first([
        /(warm and encouraging)/,
        /(professional and neutral)/,
        /(reserved and formal)/,
      ]);
    case "pace":
      return first([/Pace: ([a-z]+(?: and [a-z]+)?)/]);
    case "pushback":
      return first([/Pushback: ([a-z]+)/]);
    case "probingDepth":
      return first([/Probing depth: (\d+\/10)/]);
    // The interviewer is never told about this dial.
    case "unpredictability":
      return null;
  }
}

/** Share of seeded turns, all on a strong answer, that become a curveball. */
export function curveballRate(
  persona: PersonaConfig,
  turns = SWEEP_TURNS,
): number {
  let fired = 0;
  for (let turn = 0; turn < turns; turn += 1) {
    const outcome = decideInterviewAction(makeAnalysis(), {
      personaName: persona.name,
      questioningStyle: persona.questioningStyle,
      unpredictability: persona.unpredictability,
      pushback: persona.pushback,
      seed: { sessionId: "persona-sweep", turnIndex: turn },
      uncoveredCompetency: "how they handle production incidents",
    });
    if (CURVEBALLS.has(outcome.strategy)) fired += 1;
  }
  return fired / turns;
}

/** Of the curveballs that fire, the share that twist rather than pivot. */
export function twistShare(
  persona: PersonaConfig,
  turns = SWEEP_TURNS,
): number | null {
  let twists = 0;
  let curveballs = 0;
  for (let turn = 0; turn < turns; turn += 1) {
    const outcome = decideInterviewAction(makeAnalysis(), {
      personaName: persona.name,
      questioningStyle: persona.questioningStyle,
      // Held high so there are enough curveballs to take a share of.
      unpredictability: 10,
      pushback: persona.pushback,
      seed: { sessionId: "persona-sweep-twist", turnIndex: turn },
      uncoveredCompetency: "how they handle production incidents",
    });
    if (!CURVEBALLS.has(outcome.strategy)) continue;
    curveballs += 1;
    if (outcome.strategy === "HYPOTHETICAL_TWIST") twists += 1;
  }
  return curveballs === 0 ? null : twists / curveballs;
}

/** Share of the seven hedged answers that earn a probe at this depth. */
export function probeRate(probingDepth: DialValue): number {
  const probed = PROBE_FIXTURES.filter((fixture) => {
    const outcome = decideInterviewAction(
      makeAnalysis({ languageSignals: detectBehavioralSignals(fixture.text) }),
      { personaName: "probe-sweep", probingDepth },
    );
    // A probe reason is the only one that quotes the candidate back.
    return outcome.reason.includes('"');
  }).length;
  return probed / PROBE_FIXTURES.length;
}

const pct = (value: number | null) =>
  value === null ? "—" : `${Math.round(value * 100)}%`;

const signed = (value: number) => `${value >= 0 ? "+" : ""}${value}%`;

/** Every consumer of one dial, read at one value. */
export function readDial(
  dial: DialKey,
  value: DialValue,
): Record<string, string> {
  const persona = { ...neutralPersona(), [dial]: value } as PersonaConfig;
  const band = promptBand(dial, persona);
  const context = {
    personaName: persona.name,
    strictness: persona.strictness,
    warmth: persona.warmth,
    probingDepth: persona.probingDepth,
    pushback: persona.pushback,
    unpredictability: persona.unpredictability,
    questioningStyle: persona.questioningStyle,
  };

  switch (dial) {
    case "strictness":
    case "warmth": {
      const decision = decideInterviewAction(MIDDLING, context);
      const readings: Record<string, string> = {
        prompt: band ?? "—",
        promptDelta: promptDelta(dial, value),
        difficulty: `${estimateFollowupDifficulty(MIDDLING, context)}/10`,
        scoreBand: describeDifficulty(persona.strictness, persona.warmth).label,
        confidence: String(decision.confidence),
      };
      if (dial === "strictness") {
        readings.bar = `${acceptanceBar(value)}/100`;
        readings.specifics = String(specificsRequired(value));
        readings.reAsks = String(reAskAllowance(value));
      }
      if (dial === "warmth") {
        readings.ackWords = String(acknowledgementWords(value));
        readings.slowsDown = decideInterviewAction(STRONG, context)
          .shouldSlowDown
          ? "yes"
          : "no";
      }
      return readings;
    }
    case "pace":
      return {
        prompt: band ?? "—",
        wordBudget: `${paceWordBudget(value)}w`,
        speechRate: signed(paceToRatePercent(value)),
        decisionEngine: "not consulted",
      };
    case "pushback":
      return {
        prompt: band ?? "—",
        contests: String(contestCount(value)),
        unchallenged: String(unchallengedAllowed(value)),
        promptDelta: promptDelta(dial, value),
        twistShare: pct(twistShare(persona)),
      };
    case "probingDepth":
      return {
        followups: String(followupsBeforeMoving(value)),
        promptDelta: promptDelta(dial, value),
        probeRate: pct(probeRate(value)),
      };
    case "unpredictability":
      return {
        prompt: "not in prompt",
        curveballRate: pct(curveballRate(persona)),
      };
  }
}
