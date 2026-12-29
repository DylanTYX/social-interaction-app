import type { DeliveryFigures } from "@/modules/sessions/domain/delivery";
import { SectionHeader } from "@/shared/components/page-header";

/** How the spoken answers sounded, kept apart from the score. */
export function DeliveryFacts({ delivery }: { delivery: DeliveryFigures }) {
  const { wpm, fillersPer100, longestPauseSeconds } = delivery;
  const facts = [
    ["Speaking pace", wpm === null ? null : `${wpm} words a minute`],
    [
      "Filler words",
      fillersPer100 === null
        ? null
        : fillersPer100 === 0
          ? "None"
          : `${fillersPer100} in every 100`,
    ],
    [
      "Longest pause",
      longestPauseSeconds === null
        ? null
        : `${longestPauseSeconds.toFixed(1)} seconds`,
    ],
  ].filter(([, value]) => value !== null);
  if (facts.length === 0) return null;

  return (
    <section className="space-y-3">
      <SectionHeader title="How you sounded" />
      <dl className="divide-y divide-border border-y border-border text-sm">
        {facts.map(([label, value]) => (
          <div key={label} className="flex justify-between gap-4 py-3">
            <dt className="text-muted-foreground">{label}</dt>
            <dd className="font-medium text-foreground tabular-nums">
              {value}
            </dd>
          </div>
        ))}
      </dl>
      <p className="text-sm text-muted-foreground">
        For your information. This does not affect your score.
      </p>
    </section>
  );
}
