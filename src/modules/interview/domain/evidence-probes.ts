import type {
  AnalysisResult,
  InterviewStrategy,
} from "@/modules/assessment/domain/response-analyzer";
import type { BehavioralSignalType } from "@/modules/assessment/domain/text-metrics";

interface SignalProbe {
  strategy: InterviewStrategy;
  reason: (marker: string) => string;
}

/**
 * Highest priority first. Each reason has the interviewer quote the phrase, so
 * the candidate can see which of their words prompted the question.
 */
const SIGNAL_PROBES: [BehavioralSignalType, SignalProbe][] = [
  [
    "OWNERSHIP_AMBIGUOUS",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      reason: (m) =>
        `The candidate said "${m}" — quote their word back and ask what they specifically were responsible for.`,
    },
  ],
  [
    "DECISION_OWNER_UNCLEAR",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      reason: (m) =>
        `The candidate said "${m}" without naming a decider — quote it back and ask what their role in that decision was.`,
    },
  ],
  [
    "LEADERSHIP_CLAIM_UNVERIFIED",
    {
      strategy: "PROBE_ACTION",
      reason: (m) =>
        `The candidate claimed "${m}" — a claim to verify, not reward: quote it back and ask what leading it involved and which decisions were theirs.`,
    },
  ],
  [
    "EXTERNAL_ATTRIBUTION",
    {
      strategy: "CHALLENGE_OWNERSHIP",
      reason: (m) =>
        `The candidate said "${m}" — quote it back and ask what part of the situation was within their control.`,
    },
  ],
  [
    "IMPACT_UNQUANTIFIED",
    {
      strategy: "EXPLORE_RESULT",
      reason: (m) =>
        `The candidate claimed "${m}" with no number anywhere — quote it back and ask how they measured it.`,
    },
  ],
  [
    "TECHNICAL_CLAIM_UNVERIFIED",
    {
      strategy: "DRILL_SPECIFICITY",
      reason: (m) =>
        `The candidate said "${m}" with no mechanism or measurement — quote it back and ask what the bottleneck was and how they determined it.`,
    },
  ],
  [
    "LEARNING_UNVERIFIED",
    {
      strategy: "PROBE_ACTION",
      reason: (m) =>
        `The candidate said "${m}" — quote it back and ask what concretely changed in how they work afterwards.`,
    },
  ],
];

/** How far down the priority list this persona probes. */
function probeTierLimit(probingDepth: number): number {
  return Math.max(
    1,
    Math.min(
      SIGNAL_PROBES.length,
      Math.ceil((probingDepth / 10) * SIGNAL_PROBES.length),
    ),
  );
}

export function chooseEvidenceProbe(
  analysis: AnalysisResult,
  probingDepth: number,
): { strategy: InterviewStrategy; reason: string } | null {
  const signals = analysis.languageSignals?.signals ?? [];
  if (signals.length === 0) return null;

  const byType = new Map(signals.map((signal) => [signal.type, signal]));

  const diffuse = byType.get("OWNERSHIP_AMBIGUOUS");
  // Two vague ownership phrases are always worth asking about.
  const alwaysProbe =
    (diffuse?.markers.length ?? 0) >= 2 &&
    !byType.has("LEADERSHIP_CLAIM_UNVERIFIED");

  const limit = alwaysProbe
    ? SIGNAL_PROBES.length
    : probeTierLimit(probingDepth);

  for (const [type, probe] of SIGNAL_PROBES.slice(0, limit)) {
    const signal = byType.get(type);
    const marker = signal?.markers[0];
    if (signal && marker) {
      return { strategy: probe.strategy, reason: probe.reason(marker) };
    }
  }
  return null;
}
