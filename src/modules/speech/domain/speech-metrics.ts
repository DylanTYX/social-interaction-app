export interface PhraseTiming {
  text: string;
  offsetSeconds: number;
  durationSeconds: number;
}

export type PaceLabel = "slow" | "measured" | "conversational" | "fast";
export type FillerLabel = "clean" | "occasional" | "frequent";

export interface DeliveryMetrics {
  wordCount: number;
  /** From the start of the first phrase to the end of the last. */
  durationSeconds: number;
  /** Null when the answer is too short to judge. */
  wpm: number | null;
  fillerCount: number;
  fillerPer100Words: number;
  fillerBreakdown: { word: string; count: number }[];
  /** Gaps between phrases of at least `LONG_PAUSE_SECONDS`. */
  longPauseCount: number;
  paceLabel: PaceLabel | null;
  fillerLabel: FillerLabel;
}

export const LONG_PAUSE_SECONDS = 2.5;

const HESITATION_NEIGHBOUR = String.raw`(?:\b(?:um+|uh+|erm*)\b|,|\.\.\.)\s+`;

const FILLER_PATTERNS: {
  label: string;
  regex: RegExp;
  /** For words like "like", which are only filler beside a hesitation. */
  onlyBesideHesitation?: boolean;
}[] = [
  { label: "um", regex: /\b(?:um+|umm+)\b/gi },
  { label: "uh", regex: /\b(?:uh+|err+|erm+)\b/gi },
  { label: "ah", regex: /\b(?:ah+|ahh+)\b/gi },
  { label: "you know", regex: /\byou know\b/gi },
  { label: "i mean", regex: /\bi mean\b/gi },
  { label: "sort of", regex: /\bsort of\b/gi },
  { label: "kind of", regex: /\bkind of\b/gi },
  {
    label: "like",
    regex: new RegExp(String.raw`${HESITATION_NEIGHBOUR}like\b`, "gi"),
    onlyBesideHesitation: true,
  },
  {
    label: "basically",
    regex: new RegExp(String.raw`${HESITATION_NEIGHBOUR}basically\b`, "gi"),
    onlyBesideHesitation: true,
  },
];

/** The filler words that are counted, listed on the Tips & guides page. */
export const FILLER_WORDS: ReadonlyArray<{
  label: string;
  onlyBesideHesitation: boolean;
}> = FILLER_PATTERNS.map(({ label, onlyBesideHesitation }) => ({
  label,
  onlyBesideHesitation: Boolean(onlyBesideHesitation),
}));

/** Words per minute at which each pace label starts. */
export const PACE_BANDS = {
  measured: 110,
  conversational: 150,
  fastAbove: 185,
} as const;

/** Fillers per 100 words. */
export const FILLER_BANDS = { cleanBelow: 2, frequentAbove: 5 } as const;

export function countWords(text: string): number {
  return text.trim().split(/\s+/).filter(Boolean).length;
}

export function paceFromWpm(wpm: number | null): PaceLabel | null {
  if (wpm === null) return null;
  if (wpm < PACE_BANDS.measured) return "slow";
  if (wpm < PACE_BANDS.conversational) return "measured";
  if (wpm <= PACE_BANDS.fastAbove) return "conversational";
  return "fast";
}

export function fillerLabelFor(per100: number): FillerLabel {
  if (per100 < FILLER_BANDS.cleanBelow) return "clean";
  if (per100 <= FILLER_BANDS.frequentAbove) return "occasional";
  return "frequent";
}

export function analyzeDelivery(
  transcript: string,
  phrases: PhraseTiming[] = [],
): DeliveryMetrics {
  const wordCount = countWords(transcript);

  const fillerBreakdown: { word: string; count: number }[] = [];
  let fillerCount = 0;
  for (const { label, regex } of FILLER_PATTERNS) {
    const matches = transcript.match(regex);
    if (matches && matches.length > 0) {
      fillerCount += matches.length;
      fillerBreakdown.push({ word: label, count: matches.length });
    }
  }
  fillerBreakdown.sort((a, b) => b.count - a.count);

  const fillerPer100Words = wordCount > 0 ? (fillerCount / wordCount) * 100 : 0;

  let durationSeconds = 0;
  let longPauseCount = 0;
  const timed = phrases
    .filter((p) => Number.isFinite(p.offsetSeconds) && p.durationSeconds > 0)
    .sort((a, b) => a.offsetSeconds - b.offsetSeconds);

  if (timed.length > 0) {
    const first = timed[0];
    const last = timed[timed.length - 1];
    durationSeconds = Math.max(
      0,
      last.offsetSeconds + last.durationSeconds - first.offsetSeconds,
    );
    for (let i = 1; i < timed.length; i += 1) {
      const prevEnd = timed[i - 1].offsetSeconds + timed[i - 1].durationSeconds;
      const gap = timed[i].offsetSeconds - prevEnd;
      if (gap >= LONG_PAUSE_SECONDS) longPauseCount += 1;
    }
  }

  const wpm =
    durationSeconds >= 2 && wordCount >= 5
      ? Math.round((wordCount / durationSeconds) * 60)
      : null;

  return {
    wordCount,
    durationSeconds: Math.round(durationSeconds * 10) / 10,
    wpm,
    fillerCount,
    fillerPer100Words: Math.round(fillerPer100Words * 10) / 10,
    fillerBreakdown,
    longPauseCount,
    paceLabel: paceFromWpm(wpm),
    fillerLabel: fillerLabelFor(fillerPer100Words),
  };
}

export function describeDelivery(metrics: DeliveryMetrics): string {
  const parts: string[] = [];
  if (metrics.wpm !== null && metrics.paceLabel) {
    parts.push(`${metrics.wpm} wpm (${metrics.paceLabel})`);
  }
  if (metrics.fillerCount > 0) {
    parts.push(
      `${metrics.fillerCount} filler${metrics.fillerCount === 1 ? "" : "s"}`,
    );
  } else {
    parts.push("no fillers");
  }
  if (metrics.longPauseCount > 0) {
    parts.push(
      `${metrics.longPauseCount} long pause${
        metrics.longPauseCount === 1 ? "" : "s"
      }`,
    );
  }
  return parts.join(" · ");
}
