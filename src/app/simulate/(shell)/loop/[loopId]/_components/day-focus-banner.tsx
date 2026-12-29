import Link from "next/link";

import { drillHref } from "@/modules/coaching/client/drill-link";
import { roundTypeInText } from "@/modules/rounds/domain/interview-rounds";
import { SpotlightBanner } from "@/shared/components/spotlight-banner";
import { Button } from "@/shared/components/ui/button";

import type { LoopRound } from "../_hooks/use-loop-report";

/** The round with the lowest mark of the day, and what that mark was for. */
function lowestOfTheDay(rounds: readonly LoopRound[]) {
  const candidates = rounds.flatMap(({ roundType, focus }) =>
    focus ? [{ roundType: roundType ?? "behavioral", ...focus }] : [],
  );
  if (candidates.length === 0) return null;
  return candidates.reduce((a, b) =>
    b.criterion.average < a.criterion.average ? b : a,
  );
}

/** The one thing to work on after a full day. */
export function DayFocusBanner({ rounds }: { rounds: readonly LoopRound[] }) {
  const lowest = lowestOfTheDay(rounds);
  if (!lowest) {
    return rounds.some(({ averageScore }) => averageScore !== null) ? (
      <SpotlightBanner title="Read back through each round">
        No single part stood out as the one to work on.
      </SpotlightBanner>
    ) : (
      <SpotlightBanner title="There are no scores for this day">
        None of your answers were long enough to mark. Two or three sentences on
        each question is enough.
      </SpotlightBanner>
    );
  }

  const { roundType, criterion, nextStep } = lowest;
  return (
    <SpotlightBanner
      title={`Next time, ${criterion.advice}`}
      actions={
        <Button asChild size="lg">
          <Link href={drillHref(roundType, criterion.key)}>
            Practise with one question
          </Link>
        </Button>
      }
    >
      Your lowest mark of the day was “{criterion.label}” in the{" "}
      {roundTypeInText(roundType)} round, at {criterion.average.toFixed(1)}.{" "}
      {nextStep}
    </SpotlightBanner>
  );
}
