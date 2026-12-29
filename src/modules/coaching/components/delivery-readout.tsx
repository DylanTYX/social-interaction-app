import {
  type DeliveryMetrics,
  LONG_PAUSE_SECONDS,
} from "@/modules/speech/domain/speech-metrics";
import { PANEL_LABEL } from "@/shared/components/page-header";

import {
  type DeliveryMetric,
  DeliveryMetricGrid,
  FILLER_READINGS,
  PACE_READINGS,
} from "./delivery-metrics";

function formatSpan(seconds: number): string {
  const whole = Math.round(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, "0")}`;
}

function describeDelivery(metrics: DeliveryMetrics): DeliveryMetric[] {
  const pace = metrics.paceLabel ? PACE_READINGS[metrics.paceLabel] : null;
  const fillers = FILLER_READINGS[metrics.fillerLabel];
  const topFillers = metrics.fillerBreakdown
    .slice(0, 2)
    .map(({ word, count }) => `“${word}” ×${count}`)
    .join(", ");
  const noFillers = metrics.fillerCount === 0;

  return [
    {
      label: "Pace",
      value: metrics.wpm ?? "—",
      unit: metrics.wpm !== null ? "words/min" : undefined,
      reading: pace?.text ?? "Too short to measure",
      tone: pace?.tone ?? null,
    },
    {
      label: "Filler words",
      value: metrics.fillerCount,
      reading: noFillers ? "None heard" : `${fillers.text}: ${topFillers}`,
      tone: noFillers ? "good" : fillers.tone,
    },
    {
      label: "Pauses to think",
      value: metrics.longPauseCount,
      reading: `Gaps of ${LONG_PAUSE_SECONDS} s or more. Not scored`,
      tone: null,
    },
    {
      label: "Speaking time",
      value:
        metrics.durationSeconds > 0 ? formatSpan(metrics.durationSeconds) : "—",
      reading: `${metrics.wordCount} word${metrics.wordCount === 1 ? "" : "s"}`,
      tone: null,
    },
  ];
}

/** How one spoken answer sounded, measured in the browser. */
export function DeliveryReadout({ metrics }: { metrics: DeliveryMetrics }) {
  return (
    <section>
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h3 className={PANEL_LABEL}>Delivery</h3>
        <p className="text-xs text-muted-foreground">
          Measured from your recording
        </p>
      </div>
      <DeliveryMetricGrid
        metrics={describeDelivery(metrics)}
        className="mt-3 grid-cols-2 lg:grid-cols-4"
      />
    </section>
  );
}
