import type { ReactNode } from "react";

import type { PracticeFocus } from "@/modules/assessment/domain/practice-focus";
import { formatScore } from "@/modules/assessment/domain/score-display";
import { SpotlightBanner } from "@/shared/components/spotlight-banner";

function describeFocus({ criterion, nextStep }: PracticeFocus): string {
  const mark = `“${criterion.label}” was your lowest mark, at ${criterion.average.toFixed(1)}.`;
  return nextStep ? `${mark} ${nextStep}` : mark;
}

/** A mark this high with no weak part is worth congratulating. */
const STRONG_FROM = 90;

/** What the banner says about a score: one change, praise, or neither. */
function readMessage(score: number, focus: PracticeFocus | null) {
  if (focus) {
    return {
      title: `Next time, ${focus.criterion.advice}`,
      body: describeFocus(focus),
    };
  }
  if (score >= STRONG_FROM) {
    return {
      title: "Strong all the way through",
      body: "Every part was close to full marks. Try a more challenging interviewer next.",
    };
  }
  return {
    title: "Read back through your answers",
    body: "This interview has an overall score, but no marks for each part.",
  };
}

/** The score, and the one thing to do about it. */
export function ScoreBanner({
  score,
  selfRating,
  focus,
  actions,
}: {
  /** From 0 to 100, or null when nothing was scored. */
  score: number | null;
  /** From 1 to 5, or null when the candidate did not say. */
  selfRating: number | null;
  focus: PracticeFocus | null;
  actions?: ReactNode;
}) {
  if (score === null) {
    return (
      <SpotlightBanner title="There is no score for this one" actions={actions}>
        None of your answers were long enough to mark. Two or three sentences on
        each question is enough.
      </SpotlightBanner>
    );
  }

  const { title, body } = readMessage(score, focus);
  return (
    <SpotlightBanner
      leading={
        <div className="flex shrink-0 items-end gap-3 md:block">
          <p className="font-display text-6xl leading-none font-semibold tracking-tight tabular-nums sm:text-7xl">
            {formatScore(score)}
          </p>
          <p className="text-sm leading-snug text-white/75 md:mt-3">
            out of 5{selfRating !== null && "."}
            {selfRating !== null && (
              <span className="md:block"> You guessed {selfRating}.</span>
            )}
          </p>
        </div>
      }
      title={title}
      actions={actions}
    >
      {body}
    </SpotlightBanner>
  );
}
