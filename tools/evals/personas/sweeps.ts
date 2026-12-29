/** Moves one dial at a time from 1 to 10 and records what changes. */

import { makeAnalysis } from "@/modules/assessment/testing/analysis";
import { decideInterviewAction } from "@/modules/interview/domain/decision-engine";
import {
  QUESTIONING_STYLES,
  type QuestioningStyle,
} from "@/modules/personas/domain/persona-engine";

import {
  type Consumer,
  type ConsumerKind,
  DIAL_CONSUMERS,
  DIAL_KEYS,
  DIAL_VALUES,
  type DialKey,
  neutralPersona,
} from "./dial-consumers";
import {
  curveballRate,
  readDial,
  SWEEP_TURNS,
  twistShare,
} from "./dial-readings";

interface DialReading {
  value: number;
  /** What each consumer produced, by consumer name. */
  readings: Record<string, string>;
}

/** The one quantity worth showing a reader for this dial. */
interface Headline {
  label: string;
  /** Value at each setting 1-10. */
  values: number[];
  /** Appended to the first and last value, e.g. "%" or "/100". */
  unit: string;
}

export interface DialSweep {
  dial: DialKey;
  headline: Headline;
  consumers: Consumer[];
  points: DialReading[];
  /** Distinct outcomes across every consumer, readouts included. */
  distinctOutcomes: number;
  /** Distinct outcomes a typed interview can show. */
  distinctQuestioning: number;
  /** Questioning plus delivery. */
  distinctExperienced: number;
  /** Distinct values per consumer, so the total cannot hide a flat one. */
  perConsumer: Record<string, number>;
  /** Runs of values that behave identically for a candidate, e.g. "5-7". */
  plateaus: string[];
  /** True when the dial changes nothing a candidate could experience. */
  inertQuestioning: boolean;
}

/** Consecutive runs of identical behaviour, as "3-5"; single values are dropped. */
function plateausOf(points: DialReading[], keys: string[]): string[] {
  const key = (point: DialReading) =>
    JSON.stringify(keys.map((name) => point.readings[name]));
  const runs: string[] = [];
  let start = 0;

  for (let i = 1; i <= points.length; i += 1) {
    if (i < points.length && key(points[i]) === key(points[start])) continue;
    if (i - start > 1)
      runs.push(`${points[start].value}-${points[i - 1].value}`);
    start = i;
  }
  return runs;
}

function countDistinct(points: DialReading[], keys: string[]): number {
  return new Set(
    points.map((point) =>
      JSON.stringify(keys.map((name) => point.readings[name])),
    ),
  ).size;
}

/** The reading shown to a reader for each dial, and its label. */
const HEADLINES: Record<
  DialKey,
  { consumer: string; label: string; unit: string }
> = {
  strictness: {
    consumer: "bar",
    label: "Accepts an answer scoring",
    unit: "/100",
  },
  warmth: {
    consumer: "ackWords",
    label: "Words of acknowledgement allowed",
    unit: "",
  },
  pace: {
    consumer: "wordBudget",
    label: "Question length allowed",
    unit: " words",
  },
  pushback: {
    consumer: "unchallenged",
    label: "Unsupported claims let through",
    unit: "",
  },
  probingDepth: {
    consumer: "probeRate",
    label: "Hedged claims probed",
    unit: "%",
  },
  unpredictability: {
    consumer: "curveballRate",
    label: "Turns with a curveball",
    unit: "%",
  },
};

export function sweepDial(dial: DialKey): DialSweep {
  const consumers = DIAL_CONSUMERS[dial];
  const points: DialReading[] = DIAL_VALUES.map((value) => ({
    value,
    readings: readDial(dial, value),
  }));

  const all = consumers.map((consumer) => consumer.name);
  const named = (...kinds: ConsumerKind[]) =>
    consumers.filter((c) => kinds.includes(c.kind)).map((c) => c.name);
  const asked = named("questioning");
  const felt = named("questioning", "delivery");

  const headline = HEADLINES[dial];
  return {
    dial,
    headline: {
      label: headline.label,
      unit: headline.unit,
      // Every headline reading starts with its number ("45/100", "57w", "70%").
      values: points.map((point) =>
        Number.parseInt(point.readings[headline.consumer], 10),
      ),
    },
    consumers,
    points,
    distinctOutcomes: countDistinct(points, all),
    distinctQuestioning: countDistinct(points, asked),
    distinctExperienced: countDistinct(points, felt),
    perConsumer: Object.fromEntries(
      all.map((name) => [name, countDistinct(points, [name])]),
    ),
    plateaus: plateausOf(points, felt),
    inertQuestioning: countDistinct(points, felt) === 1,
  };
}

export function sweepAllDials(): DialSweep[] {
  return DIAL_KEYS.map(sweepDial);
}

interface PushbackThreshold {
  style: QuestioningStyle;
  /** Lowest pushback whose curveballs are all twists, or null if never. */
  allTwistFrom: number | null;
  /** Highest pushback whose curveballs are all pivots, or null if never. */
  allPivotUntil: number | null;
}

/** Where pushback's twist switch sits, per questioning style. */
export function pushbackThresholds(turns = SWEEP_TURNS): PushbackThreshold[] {
  return QUESTIONING_STYLES.map((style) => {
    let allTwistFrom: number | null = null;
    let allPivotUntil: number | null = null;

    for (const pushback of DIAL_VALUES) {
      const share = twistShare(
        { ...neutralPersona(), questioningStyle: style, pushback },
        turns,
      );
      if (share === null) continue;
      if (share === 1 && allTwistFrom === null) allTwistFrom = pushback;
      if (share === 0) allPivotUntil = pushback;
    }
    return { style, allTwistFrom, allPivotUntil };
  });
}

interface StyleSweep {
  style: QuestioningStyle;
  moveMix: Record<string, number>;
  curveballRate: number;
  twistShare: number | null;
}

/** How each questioning style plays out, with every dial at the middle. */
export function sweepStyles(turns = SWEEP_TURNS): StyleSweep[] {
  return QUESTIONING_STYLES.map((style) => {
    const persona = { ...neutralPersona(), questioningStyle: style };
    const moveMix: Record<string, number> = {};
    for (let turn = 0; turn < turns; turn += 1) {
      const outcome = decideInterviewAction(makeAnalysis(), {
        personaName: persona.name,
        questioningStyle: style,
        unpredictability: persona.unpredictability,
        pushback: persona.pushback,
        seed: { sessionId: "persona-sweep-style", turnIndex: turn },
        uncoveredCompetency: "how they handle production incidents",
      });
      moveMix[outcome.strategy] = (moveMix[outcome.strategy] ?? 0) + 1;
    }
    return {
      style,
      moveMix,
      curveballRate: curveballRate(persona, turns),
      twistShare: twistShare(persona, turns),
    };
  });
}
