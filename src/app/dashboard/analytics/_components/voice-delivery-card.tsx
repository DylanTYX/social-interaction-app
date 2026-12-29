import {
  type DeliveryMetric,
  DeliveryMetricGrid,
  FILLER_READINGS,
  PACE_READINGS,
} from "@/modules/coaching/components/delivery-metrics";
import {
  type DeliverySummary,
  MIN_ANSWERS_TO_COMPARE,
} from "@/modules/progress/domain/progress-insights";
import { LONG_PAUSE_SECONDS } from "@/modules/speech/domain/speech-metrics";
import { SectionCard } from "@/shared/components/section-card";

import { NotEnoughData } from "./not-enough-data";

function describeChange({ recent, earlier }: DeliverySummary): string {
  if (earlier?.fillersPer100 == null || recent.fillersPer100 === null) {
    return `Your last ${recent.answers} spoken answer${recent.answers === 1 ? "" : "s"}. Change appears once you have ${MIN_ANSWERS_TO_COMPARE}.`;
  }
  const change =
    Math.round((recent.fillersPer100 - earlier.fillersPer100) * 10) / 10;
  return change === 0
    ? `Filler words are level with your ${earlier.answers} answers before.`
    : `Filler words are ${change < 0 ? "down" : "up"} from ${earlier.fillersPer100} to ${recent.fillersPer100} per 100 words since your ${earlier.answers} answers before.`;
}

function describeMetrics({
  recent,
  earlier,
}: DeliverySummary): DeliveryMetric[] {
  const pace = recent.paceLabel ? PACE_READINGS[recent.paceLabel] : null;
  const fillers = recent.fillerLabel
    ? FILLER_READINGS[recent.fillerLabel]
    : null;

  const figure = (
    value: number | null,
    before: number | null | undefined,
    unit: string,
  ) => ({
    value: value ?? "—",
    unit: value === null ? undefined : unit,
    before: before == null ? null : `Before: ${before} ${unit}`,
  });

  return [
    {
      label: "Pace",
      ...figure(recent.wpm, earlier?.wpm, "words/min"),
      reading: pace?.text ?? "Answers too short to time",
      tone: pace?.tone ?? null,
    },
    {
      label: "Filler words",
      ...figure(recent.fillersPer100, earlier?.fillersPer100, "per 100 words"),
      reading: fillers?.text ?? "No words recorded",
      tone: fillers?.tone ?? null,
    },
    {
      label: "Pauses to think",
      ...figure(
        recent.longPausesPerAnswer,
        earlier?.longPausesPerAnswer,
        "per answer",
      ),
      reading: `Gaps of ${LONG_PAUSE_SECONDS} s or more. Thinking time is not scored`,
      tone: null,
    },
  ];
}

/** How spoken answers sound, across voice interviews. */
export function VoiceDeliveryCard({
  summary,
}: {
  summary: DeliverySummary | null;
}) {
  if (!summary) {
    return (
      <SectionCard
        title="Voice delivery"
        description="Pace, filler words and long pauses across your voice interviews."
      >
        <NotEnoughData>
          Answer questions in a voice interview to start tracking how you sound.
        </NotEnoughData>
      </SectionCard>
    );
  }

  const { answers } = summary.recent;
  return (
    <SectionCard title="Voice delivery" description={describeChange(summary)}>
      <DeliveryMetricGrid
        metrics={describeMetrics(summary)}
        className="grid-cols-1 sm:grid-cols-3"
      />
      <p className="mt-3 text-xs text-muted-foreground">
        Your last {answers} spoken answer{answers === 1 ? "" : "s"} in voice
        interviews, measured from the timing of your speech. Quick drills are
        not saved.
      </p>
    </SectionCard>
  );
}
