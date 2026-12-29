import { TrendingUp } from "lucide-react";

import { describeDifficulty } from "@/modules/assessment/domain/interview-difficulty";
import {
  communicationDetail,
  durationDetail,
  predictionDetail,
  starDetail,
} from "@/modules/assessment/domain/report-insights";
import { buildInterviewMetrics } from "@/modules/interview/domain/interview-metrics";
import { createInterviewSessionState } from "@/modules/interview/domain/interview-session-state";
import {
  Eyebrow,
  LandingPanel,
  Lede,
  PanelLabel,
  SectionTitle,
  SplitSection,
  SquareListItem,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import {
  EXAMPLE_ANALYSES,
  EXAMPLE_REPORT,
} from "@/modules/marketing/domain/landing-examples";

// The example runs through the report's own functions, so it can't drift.
const METRICS = buildInterviewMetrics({
  analyses: EXAMPLE_ANALYSES,
  state: createInterviewSessionState("example", "Maya Kim"),
  restoredTurns: 0,
});
const SCORE = Math.round(METRICS.averageOverallScore);
const DIFFICULTY = describeDifficulty(
  EXAMPLE_REPORT.strictness,
  EXAMPLE_REPORT.warmth,
);

const HIGHLIGHTS = [
  [
    "A score for each rubric part",
    ", with the weakest one named and what to do about it.",
  ],
  [
    "A stronger answer",
    " and your own answer tightened, for any answer you choose.",
  ],
  [
    "Trends across sessions",
    " in Analytics, so you can see where you're improving and what to work on next.",
  ],
  [
    "Voice delivery",
    ", when you speak your answers: pace, filler words and long pauses under each answer, and over time in Analytics.",
  ],
];

const TILES = [
  [
    "Communication",
    `${Math.round(METRICS.averageConfidenceScore * 10)}%`,
    communicationDetail(METRICS.averageConfidenceScore, EXAMPLE_ANALYSES),
  ],
  [
    "STAR average",
    `${Math.round(METRICS.averageSTARScore * 10)}%`,
    starDetail(EXAMPLE_ANALYSES),
  ],
  [
    "Duration",
    `${EXAMPLE_REPORT.durationMinutes} min`,
    durationDetail(EXAMPLE_REPORT.durationMinutes, EXAMPLE_ANALYSES.length),
  ],
];

export function ReportSection() {
  return (
    <SplitSection id="report">
      <Reveal className="flex flex-col gap-4">
        <Eyebrow>Reports</Eyebrow>
        <SectionTitle>Predict your score. Then see why.</SectionTitle>
        <Lede>
          Before the number appears you guess it, so you learn how far your own
          read of an answer is from the interviewer&apos;s. Then the report
          breaks it down.
        </Lede>
        <ul className="mt-1.5 flex flex-col gap-3">
          {HIGHLIGHTS.map(([lead, rest]) => (
            <SquareListItem key={lead}>
              <b className="font-semibold text-foreground">{lead}</b>
              {rest}
            </SquareListItem>
          ))}
        </ul>
      </Reveal>

      <Reveal delay={80}>
        <LandingPanel className="overflow-hidden shadow-soft-lg">
          <div className="flex flex-col gap-4 border-b border-border p-5 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-1">
              <p className="text-sm text-muted-foreground">Overall score</p>
              <p className="font-display text-[56px] leading-none font-bold tracking-[-0.04em] text-navy tabular-nums">
                {SCORE}%
              </p>
              <span className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-success-emphasis">
                <TrendingUp className="h-3.5 w-3.5" aria-hidden />+
                {SCORE - EXAMPLE_REPORT.previousScore} vs last session
              </span>
            </div>
            <div className="space-y-1.5 sm:max-w-xs sm:border-l sm:border-border sm:pl-5">
              <p className="text-sm font-medium text-foreground/80">
                {predictionDetail(EXAMPLE_REPORT.predicted, SCORE)}
              </p>
              <p className="text-xs leading-relaxed text-muted-foreground">
                <span className="font-medium text-muted-foreground">
                  {DIFFICULTY.label}.
                </span>{" "}
                {DIFFICULTY.note}
              </p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-px bg-muted sm:grid-cols-3">
            {TILES.map(([label, value, caption]) => (
              <div key={label} className="bg-card px-5 py-4">
                <p className="text-[13px] text-muted-foreground">{label}</p>
                <p className="mt-1.5 font-display text-2xl leading-none font-bold tracking-tight text-navy tabular-nums">
                  {value}
                </p>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
                  {caption}
                </p>
              </div>
            ))}
          </div>
          <div className="border-t border-border bg-muted/50 px-5 py-4">
            <PanelLabel>Your answer, tightened</PanelLabel>
            <p className="mt-1 text-xs text-muted-foreground">
              Your own facts, restructured. You could say this tomorrow.
            </p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-foreground/80">
              &ldquo;{EXAMPLE_REPORT.rewrite}&rdquo;
            </p>
          </div>
        </LandingPanel>
      </Reveal>
    </SplitSection>
  );
}
