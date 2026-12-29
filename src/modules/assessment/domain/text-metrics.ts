/** Hedges such as "I think" and "maybe". */
const HESITATION_PATTERNS: RegExp[] = [
  /\bi\s+think\b/gi,
  /\bi\s+guess\b/gi,
  /\bi\s+believe\b/gi,
  /\bi\s+feel\s+like\b/gi,
  /\bmaybe\b/gi,
  /\bperhaps\b/gi,
  /\bpossibly\b/gi,
  /\bprobably\b/gi,
  /\bkind\s+of\b/gi,
  /\bsort\s+of\b/gi,
  /\bnot\s+(?:really\s+)?sure\b/gi,
];

/** Words that qualify a claim, such as "but" and "however". */
const QUALIFICATION_PATTERNS: RegExp[] = [
  /\bbut\b/gi,
  /\bhowever\b/gi,
  /\balthough\b/gi,
  /\bthough\b/gi,
  /\bthat\s+said\b/gi,
  /\bon\s+the\s+other\s+hand\b/gi,
  /\bexcept\b/gi,
];

/** Self-corrections such as "actually" and "sorry, I mean". */
const REVISION_PATTERNS: RegExp[] = [
  /\bactually\b/gi,
  /\bwait\b/gi,
  /\bsorry\b/gi,
  /\bi\s+mean\b/gi,
  /\blet\s+me\s+rephrase\b/gi,
  /\bto\s+correct\s+myself\b/gi,
  /\bor\s+rather\b/gi,
];

/** Numbers, percentages, currency and written multipliers. */
const METRIC_PATTERNS: RegExp[] = [
  /\b\d+(?:[.,]\d+)?\s*%/g,
  // "800ms", "2.5s", "300 qps".
  /\b\d+(?:[.,]\d+)?\s*(?:ms|qps|rps|tps)\b/gi,
  /[$£€]\s*\d+(?:[.,]\d+)?[kmb]?\b/gi,
  /\b\d+(?:[.,]\d+)?\s*(?:k|m|bn|million|billion|thousand)\b/gi,
  /\b\d+(?:[.,]\d+)?\s*x\b/gi,
  /\b\d+(?:[.,]\d+)?\b/g,
];

/** "three months", "in 2023", "within two weeks". */
const TIMEFRAME_PATTERNS: RegExp[] = [
  /\b\d+\s*(?:second|minute|hour|day|week|month|quarter|year)s?\b/gi,
  /\b(?:a|one|two|three|four|five|six|seven|eight|nine|ten)\s+(?:second|minute|hour|day|week|month|quarter|year)s?\b/gi,
  /\b(?:19|20)\d{2}\b/g,
  /\b(?:q[1-4])\b/gi,
  /\b(?:january|february|march|april|may|june|july|august|september|october|november|december)\b/gi,
  /\b(?:daily|weekly|monthly|quarterly|annually|overnight)\b/gi,
];

interface TextMetrics {
  wordCount: number;
  hesitationMarkers: number;
  qualificationCount: number;
  revisionsCount: number;
  metricCount: number;
  hasMetrics: boolean;
  hasTimeframes: boolean;
}

function countMatches(text: string, patterns: RegExp[]): number {
  let total = 0;
  for (const pattern of patterns) {
    // `matchAll` needs the global flag, which every pattern above has.
    total += [...text.matchAll(pattern)].length;
  }
  return total;
}

function stripCodeBlocks(text: string): string {
  return text.replace(/```[\s\S]*?```/g, " ").replace(/`[^`\n]*`/g, " ");
}

export function analyzeText(raw: string): TextMetrics {
  const text = stripCodeBlocks(raw ?? "");
  const words = text.trim().split(/\s+/).filter(Boolean);
  const metricCount = countMatches(text, METRIC_PATTERNS);

  return {
    wordCount: words.length,
    hesitationMarkers: countMatches(text, HESITATION_PATTERNS),
    qualificationCount: countMatches(text, QUALIFICATION_PATTERNS),
    revisionsCount: countMatches(text, REVISION_PATTERNS),
    metricCount,
    hasMetrics: metricCount > 0,
    hasTimeframes: countMatches(text, TIMEFRAME_PATTERNS) > 0,
  };
}

/**
 * Wording that leaves the candidate's own contribution, impact or reasoning
 * unclear.
 */

export type BehavioralSignalType =
  /** "involved in", "helped with". */
  | "OWNERSHIP_AMBIGUOUS"
  /** "we decided", with no decision of their own anywhere. */
  | "DECISION_OWNER_UNCLEAR"
  /** "I led", "I owned". */
  | "LEADERSHIP_CLAIM_UNVERIFIED"
  | "EXTERNAL_ATTRIBUTION"
  /** "significantly faster", with no number in the whole answer. */
  | "IMPACT_UNQUANTIFIED"
  /** "I optimized X", with no explanation of how. */
  | "TECHNICAL_CLAIM_UNVERIFIED"
  /** "I learned to…", with no sign of what changed. */
  | "LEARNING_UNVERIFIED";

interface BehavioralSignal {
  type: BehavioralSignalType;
  /** Matched phrases, lowercased and deduplicated, in answer order. */
  markers: string[];
}

/** Took part, but in an unstated role. */
const DIFFUSE_OWNERSHIP_PATTERNS: RegExp[] = [
  /\b(?:was|were|been|being|am|is|are)\s+involved\s+in\b/gi,
  /\bparticipated\s+in\b/gi,
  /\bhelped\s+(?:with|to|out)\b/gi,
  /\bhelped\s+(?:build|develop|design|implement|create|launch)\b/gi,
  /\b(?:was|were)\s+(?:a\s+)?part\s+of\b/gi,
  /\bcontributed\s+to\b/gi,
  /\bassisted\s+(?:with|in|on)\b/gi,
  /\bwas\s+exposed\s+to\b/gi,
];

const COLLECTIVE_DECISION_PATTERNS: RegExp[] = [
  /\bwe\s+(?:decided|chose|picked|selected|agreed|opted|went\s+with)\b/gi,
  /\bthe\s+team\s+(?:decided|chose|picked|selected|agreed)\b/gi,
  /\bit\s+was\s+decided\b/gi,
];

/** Rules out DECISION_OWNER_UNCLEAR. */
const SINGULAR_DECISION_PATTERNS: RegExp[] = [
  /\bi\s+(?:decided|chose|picked|selected|proposed|recommended|opted|pushed\s+for|argued\s+for)\b/gi,
  /\bmy\s+(?:decision|call|recommendation|proposal)\b/gi,
];

const LEADERSHIP_CLAIM_PATTERNS: RegExp[] = [
  /\bi\s+(?:led|drove|owned|headed|spearheaded)\b/gi,
  /\bi\s+was\s+in\s+charge\s+of\b/gi,
  /\bi\s+was\s+responsible\s+for\b/gi,
  /\bi\s+took\s+(?:charge|ownership|the\s+lead)\b/gi,
];

/** Blame placed wholly on others. */
const EXTERNAL_ATTRIBUTION_PATTERNS: RegExp[] = [
  /\b(?:wasn't|was\s+not|isn't|is\s+not)\s+my\s+fault\b/gi,
  /\bnothing\s+i\s+could\s+(?:do|have\s+done)\b/gi,
  /\b(?:completely|entirely|totally)\s+(?:out\s+of|beyond)\s+my\s+control\b/gi,
  /\bthey\s+(?:didn't|did\s+not|failed\s+to)\s+deliver\b/gi,
  /\bbecause\s+(?:of\s+)?(?:the\s+)?other\s+team\b/gi,
];

/** Words that need a number to back them. */
const UNQUANTIFIED_IMPACT_PATTERNS: RegExp[] = [
  /\bsignificantly\s+(?:faster|slower|better|improved|reduced|increased|higher|lower)\b/gi,
  /\b(?:greatly|drastically|dramatically|massively|hugely)\s+(?:improved|reduced|increased|faster|better)\b/gi,
  /\bmuch\s+(?:faster|better|more\s+efficient|more\s+reliable)\b/gi,
  /\bimproved\s+(?:a\s+lot|considerably|substantially)\b/gi,
  /\ba\s+lot\s+(?:faster|better|quicker)\b/gi,
];

const TECHNICAL_CLAIM_PATTERNS: RegExp[] = [
  /\bi\s+(?:optimized|optimised|improved|scaled|redesigned|refactored|fixed|sped\s+up|debugged)\b/gi,
];

/** Explains how, which supports a technical claim. */
const MECHANISM_PATTERNS: RegExp[] = [
  /\bby\s+\w+ing\b/gi,
  /\bbecause\b/gi,
  /\bthe\s+(?:bottleneck|root\s+cause)\b/gi,
  /\bprofil(?:ed|ing)\b/gi,
  /\bmeasured\b/gi,
];

const LEARNING_CLAIM_PATTERNS: RegExp[] = [
  /\bi\s+(?:learned|learnt|realised|realized)\b/gi,
  /\b(?:the\s+|my\s+)(?:main\s+)?(?:lesson|takeaway)\b/gi,
];

const FIRST_PERSON_SINGULAR = /\b(?:i|i'm|i've|i'd|me|my|myself)\b/gi;
const FIRST_PERSON_PLURAL = /\b(?:we|we're|we've|we'd|us|our|ourselves)\b/gi;

function collectMarkers(text: string, patterns: RegExp[]): string[] {
  const found = new Map<string, number>();
  for (const pattern of patterns) {
    for (const match of text.matchAll(pattern)) {
      const marker = match[0].toLowerCase().replace(/\s+/g, " ");
      if (!found.has(marker)) found.set(marker, match.index ?? 0);
    }
  }
  return [...found.entries()]
    .sort((a, b) => a[1] - b[1])
    .map(([marker]) => marker);
}

export interface LanguageSignals {
  signals: BehavioralSignal[];
  /** How often the candidate says "I"; shown on the report, never scored. */
  firstPersonSingular: number;
  firstPersonPlural: number;
}

export function detectBehavioralSignals(raw: string): LanguageSignals {
  const text = stripCodeBlocks(raw ?? "");
  const { metricCount } = analyzeText(raw ?? "");
  const signals: BehavioralSignal[] = [];

  const push = (type: BehavioralSignalType, markers: string[]) => {
    if (markers.length > 0) signals.push({ type, markers });
  };

  push("OWNERSHIP_AMBIGUOUS", collectMarkers(text, DIFFUSE_OWNERSHIP_PATTERNS));

  const collective = collectMarkers(text, COLLECTIVE_DECISION_PATTERNS);
  const singular = collectMarkers(text, SINGULAR_DECISION_PATTERNS);
  if (singular.length === 0) push("DECISION_OWNER_UNCLEAR", collective);

  push(
    "LEADERSHIP_CLAIM_UNVERIFIED",
    collectMarkers(text, LEADERSHIP_CLAIM_PATTERNS),
  );
  push(
    "EXTERNAL_ATTRIBUTION",
    collectMarkers(text, EXTERNAL_ATTRIBUTION_PATTERNS),
  );

  if (metricCount === 0) {
    push(
      "IMPACT_UNQUANTIFIED",
      collectMarkers(text, UNQUANTIFIED_IMPACT_PATTERNS),
    );
    if (collectMarkers(text, MECHANISM_PATTERNS).length === 0) {
      push(
        "TECHNICAL_CLAIM_UNVERIFIED",
        collectMarkers(text, TECHNICAL_CLAIM_PATTERNS),
      );
    }
  }

  push("LEARNING_UNVERIFIED", collectMarkers(text, LEARNING_CLAIM_PATTERNS));

  return {
    signals,
    firstPersonSingular: [...text.matchAll(FIRST_PERSON_SINGULAR)].length,
    firstPersonPlural: [...text.matchAll(FIRST_PERSON_PLURAL)].length,
  };
}

/** The detected signals as prompt lines, or "" when there are none. */
export function formatSignalLines(raw: string): string {
  return detectBehavioralSignals(raw)
    .signals.map(
      ({ type, markers }) =>
        `- ${type}: ${markers.map((marker) => `"${marker}"`).join(", ")}`,
    )
    .join("\n");
}
