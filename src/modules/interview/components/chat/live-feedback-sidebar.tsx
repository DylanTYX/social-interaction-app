import type { AnalysisResult } from "@/modules/assessment/domain/response-analyzer";
import type { InterviewMetrics } from "@/modules/interview/domain/interview-metrics";
import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import type { DeliverySnapshot } from "@/modules/sessions/domain/session-launch-meta";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Sparkline } from "@/shared/components/sparkline";
import { cn } from "@/shared/lib/utils";

type LiveFeedbackSidebarProps = {
  metrics: InterviewMetrics | null;
  analyses: AnalysisResult[];
  followupPrompt: string | null;
  /** One line on how the interview is trending. */
  trendNote: string;
  /** Picks the third measure: speaking pace, or the length of a typed answer. */
  mode: PracticeMode;
  delivery: DeliverySnapshot[];
};

type MetricChip = {
  key: string;
  label: string;
  value: number | null;
  unit: "%" | "wpm" | "words";
  /** Plotted on a 0–100 scale. */
  trend: number[];
};

/** Sparkline ceilings for the measures that are not percentages. */
const PACE_CHART_MAX_WPM = 250;
const LENGTH_CHART_MAX_WORDS = 200;

type CoachingItem = {
  id: string;
  title: string;
  body: string;
  tone: "good" | "warn" | "focus";
};

function clamp(value: number, min = 0, max = 100): number {
  return Math.max(min, Math.min(max, value));
}

function getMetricTrend(values: number[], maxPoints = 7): number[] {
  return values.map((value) => clamp(value)).slice(-maxPoints);
}

export function getCoachingItems(
  analyses: AnalysisResult[],
  followupPrompt: string | null,
): CoachingItem[] {
  const latest = analyses.at(-1);

  if (!latest) {
    return [
      {
        id: "start",
        title: "Start with concrete context",
        body: "Open with situation + task in 1-2 lines before describing your action.",
        tone: "focus",
      },
      {
        id: "structure",
        title: "Use STAR pacing",
        body: "Keep the answer structured and avoid jumping straight to outcomes.",
        tone: "good",
      },
    ];
  }

  const items: CoachingItem[] = [];

  if (!latest.responseQuality.isRelevant) {
    items.push({
      id: "relevance",
      title: "Bring it back to the question",
      body: "Your answer is drifting. Anchor your next sentence to the interviewer prompt.",
      tone: "warn",
    });
  }

  if (latest.starAnalysis.action.specificity < 6) {
    items.push({
      id: "specificity",
      title: "Add one concrete example",
      body: "Describe a specific decision you made, not just the team activity.",
      tone: "focus",
    });
  }

  if (!latest.starAnalysis.result.quantified) {
    items.push({
      id: "impact",
      title: "Mention measurable impact",
      body: "Add numbers, timelines, or quality metrics to strengthen your result.",
      tone: "focus",
    });
  }

  if (latest.confidenceIndicators.hesitationMarkers > 2) {
    items.push({
      id: "pace",
      title: "Slow down and commit",
      body: "Reduce hedge words like 'maybe' and use confident, direct statements.",
      tone: "warn",
    });
  }

  if (items.length === 0) {
    items.push({
      id: "strong",
      title: "Great structure",
      body: "Strong answer. Keep this level of specificity while tightening conciseness.",
      tone: "good",
    });
  }

  if (followupPrompt) {
    items.push({
      id: "adaptive",
      title: "Likely next focus",
      body: followupPrompt,
      tone: "focus",
    });
  }

  return items.slice(0, 4);
}

/** The rail's four measures. */
export function buildMetricChips(
  metrics: InterviewMetrics | null,
  analyses: AnalysisResult[],
  mode: PracticeMode = "text",
  delivery: DeliverySnapshot[] = [],
): MetricChip[] {
  const confidenceSeries = analyses.map(
    (analysis) => analysis.confidenceIndicators.assertivenessScore * 10,
  );
  const relevanceSeries = analyses.map((analysis) =>
    analysis.responseQuality.isRelevant ? 90 : 50,
  );
  const paceSeries = delivery.flatMap((snapshot) =>
    snapshot.wpm === null ? [] : [snapshot.wpm],
  );
  const lengthSeries = analyses.map(
    (analysis) => analysis.responseQuality.length,
  );
  const conciseSeries = analyses.map(
    (analysis) => (10 - analysis.specificityMetrics.vaguenessScore) * 10,
  );

  return [
    {
      key: "confidence",
      label: "Confidence",
      unit: "%",
      value:
        metrics && analyses.length > 0
          ? clamp(metrics.averageConfidenceScore * 10)
          : null,
      trend: getMetricTrend(confidenceSeries),
    },
    {
      key: "relevance",
      label: "Relevance",
      unit: "%",
      value: relevanceSeries.at(-1) ?? null,
      trend: getMetricTrend(relevanceSeries),
    },
    mode === "voice"
      ? {
          key: "pace",
          label: "Speaking pace",
          value: paceSeries.at(-1) ?? null,
          unit: "wpm",
          trend: getMetricTrend(
            paceSeries.map((wpm) => (wpm / PACE_CHART_MAX_WPM) * 100),
          ),
        }
      : {
          key: "length",
          label: "Answer length",
          value: lengthSeries.at(-1) ?? null,
          unit: "words",
          trend: getMetricTrend(
            lengthSeries.map((words) => (words / LENGTH_CHART_MAX_WORDS) * 100),
          ),
        },
    {
      key: "concise",
      label: "Conciseness",
      unit: "%",
      value: conciseSeries.at(-1) ?? null,
      trend: getMetricTrend(conciseSeries),
    },
  ];
}

function formatMetric(metric: MetricChip): string {
  if (metric.value === null) return "—";
  const value = Math.round(metric.value);
  return metric.unit === "%" ? `${value}%` : `${value} ${metric.unit}`;
}

const TONE_MARK: Record<CoachingItem["tone"], string> = {
  good: "bg-success",
  warn: "bg-warning",
  focus: "bg-muted-foreground/40",
};

export function LiveFeedbackSidebar({
  metrics,
  analyses,
  followupPrompt,
  trendNote,
  mode,
  delivery,
}: LiveFeedbackSidebarProps) {
  const metricChips = buildMetricChips(metrics, analyses, mode, delivery);
  const coachingItems = getCoachingItems(analyses, followupPrompt);

  return (
    <aside className="flex max-h-full w-full shrink-0 flex-col overflow-y-auto rounded-xl border border-border bg-card xl:w-104">
      <div className="border-b border-border px-4 py-3.5">
        <h2 className="font-display text-base font-semibold tracking-tight text-foreground">
          Live coaching
        </h2>
        <p className="mt-0.5 text-xs text-muted-foreground">{trendNote}</p>
      </div>

      <div className="grid grid-cols-2 gap-px border-b border-border bg-muted">
        {metricChips.map((metric) => (
          <div key={metric.key} className="bg-card p-3">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-xs text-muted-foreground">
                {metric.label}
              </span>
              <span className="font-display text-base font-semibold whitespace-nowrap text-navy tabular-nums">
                {formatMetric(metric)}
              </span>
            </div>
            {metric.value === null ? (
              <p className="mt-2 h-7 text-[11px] leading-7 text-muted-foreground/70">
                No answers yet
              </p>
            ) : (
              <Sparkline
                values={metric.trend}
                label={metric.label}
                className="mt-2"
              />
            )}
          </div>
        ))}
      </div>

      <div className="px-4 pt-3.5 pb-1">
        <p className={PANEL_LABEL}>Notes on your last answer</p>
      </div>
      <ul className="divide-y divide-border">
        {coachingItems.map((item) => (
          <li key={item.id} className="px-4 py-3">
            <p className="flex items-center gap-2 text-sm font-medium text-foreground">
              <span
                className={cn(
                  "h-2 w-2 shrink-0 rounded-[2px]",
                  TONE_MARK[item.tone],
                )}
                aria-hidden
              />
              {item.title}
            </p>
            <p className="mt-1 pl-4 text-xs leading-5 text-muted-foreground">
              {item.body}
            </p>
          </li>
        ))}
      </ul>
    </aside>
  );
}
