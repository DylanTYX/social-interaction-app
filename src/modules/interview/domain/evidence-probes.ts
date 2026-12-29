import type { InterviewStrategy } from "@/modules/assessment/domain/interview-strategy";
import type {
  BehavioralSignalType,
  LanguageSignals,
} from "@/modules/assessment/domain/text-metrics";
import type { DialLevel } from "@/modules/personas/domain/dials";

interface SignalProbe {
  strategy: InterviewStrategy;
  /** Quotes the phrase, so the candidate can tell what prompted the question. */
  instruction: (phrase: string) => string;
}

/** Highest priority first. */
const SIGNAL_PROBES: [BehavioralSignalType, SignalProbe][] = [
  [
    "OWNERSHIP_AMBIGUOUS",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      instruction: (phrase) =>
        `They said "${phrase}". Quote those words and ask what they themselves were responsible for.`,
    },
  ],
  [
    "DECISION_OWNER_UNCLEAR",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      instruction: (phrase) =>
        `They said "${phrase}" without saying who decided. Quote it and ask what their part in that decision was.`,
    },
  ],
  [
    "LEADERSHIP_CLAIM_UNVERIFIED",
    {
      strategy: "PROBE_ACTION",
      instruction: (phrase) =>
        `They said "${phrase}". Quote it and ask what leading it involved day to day.`,
    },
  ],
  [
    "EXTERNAL_ATTRIBUTION",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      instruction: (phrase) =>
        `They said "${phrase}". Quote it and ask what part of the situation they could control.`,
    },
  ],
  [
    "IMPACT_UNQUANTIFIED",
    {
      strategy: "EXPLORE_RESULT",
      instruction: (phrase) =>
        `They said "${phrase}" with nothing to show its size. Quote it and ask how they could tell.`,
    },
  ],
  [
    "TECHNICAL_CLAIM_UNVERIFIED",
    {
      strategy: "DRILL_SPECIFICITY",
      instruction: (phrase) =>
        `They said "${phrase}" without explaining how. Quote it and ask what the bottleneck was and how they found it.`,
    },
  ],
  [
    "LEARNING_UNVERIFIED",
    {
      strategy: "PROBE_ACTION",
      instruction: (phrase) =>
        `They said "${phrase}". Quote it and ask what they do differently now.`,
    },
  ],
];

/** How many kinds of claim are worth a question, from the top of the list. */
const PROBED_SIGNALS: Record<DialLevel, number> = {
  low: 0,
  medium: 4,
  high: SIGNAL_PROBES.length,
};

/** A question about a claim that came with no evidence, or null. */
export function chooseEvidenceProbe(
  { signals }: LanguageSignals,
  challenge: DialLevel,
): { strategy: InterviewStrategy; instruction: string } | null {
  for (const [type, probe] of SIGNAL_PROBES.slice(
    0,
    PROBED_SIGNALS[challenge],
  )) {
    const phrase = signals.find((signal) => signal.type === type)?.markers[0];
    if (phrase) {
      return {
        strategy: probe.strategy,
        instruction: probe.instruction(phrase),
      };
    }
  }
  return null;
}
