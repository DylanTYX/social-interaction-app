import type {
  FillerLabel,
  PaceLabel,
} from "@/modules/speech/domain/speech-metrics";
import { Figure, FigureUnit } from "@/shared/components/figure";
import { cn } from "@/shared/lib/utils";

/** "warn" is something to work on; null is neither good nor a problem. */
type Tone = "good" | "warn" | null;

interface Reading {
  text: string;
  tone: Tone;
}

/** Bands from `paceFromWpm`. */
export const PACE_READINGS: Record<PaceLabel, Reading> = {
  slow: { text: "Slower than conversation", tone: "warn" },
  measured: { text: "Measured", tone: "good" },
  conversational: { text: "Conversational", tone: "good" },
  fast: { text: "Faster than conversation", tone: "warn" },
};

/** Bands from `fillerLabelFor`. */
export const FILLER_READINGS: Record<FillerLabel, Reading> = {
  clean: { text: "Rare", tone: "good" },
  occasional: { text: "Occasional", tone: null },
  frequent: { text: "Frequent", tone: "warn" },
};

export interface DeliveryMetric {
  label: string;
  value: string | number;
  unit?: string;
  reading: string;
  tone: Tone;
  /** The same figure over earlier answers. */
  before?: string | null;
}

function ToneMark({ tone }: { tone: Tone }) {
  if (!tone) return null;
  return (
    <>
      <span
        className={cn(
          "mt-1 h-2 w-2 shrink-0 rounded-[2px]",
          tone === "good" ? "bg-success" : "bg-warning",
        )}
        aria-hidden
      />
      <span className="sr-only">
        {tone === "good" ? "Good: " : "Needs attention: "}
      </span>
    </>
  );
}

/** Figures about how speech sounded, each with a plain reading under it. */
export function DeliveryMetricGrid({
  metrics,
  className,
}: {
  metrics: DeliveryMetric[];
  /** Sets the columns. */
  className: string;
}) {
  return (
    <dl
      data-slot="delivery-metric-grid"
      className={cn(
        "grid gap-px overflow-hidden rounded-xl border border-border bg-muted",
        className,
      )}
    >
      {metrics.map((metric) => (
        <div key={metric.label} className="bg-card p-4">
          <dt className="text-xs text-muted-foreground">{metric.label}</dt>
          <Figure as="dd" size="2xl" className="mt-2">
            {metric.value}
            {metric.unit && <FigureUnit>{metric.unit}</FigureUnit>}
          </Figure>
          <dd className="mt-2 flex items-start gap-1.5 text-xs leading-snug text-muted-foreground">
            <ToneMark tone={metric.tone} />
            <span>{metric.reading}</span>
          </dd>
          {metric.before && (
            <dd className="mt-1 text-xs text-muted-foreground/70 tabular-nums">
              {metric.before}
            </dd>
          )}
        </div>
      ))}
    </dl>
  );
}
