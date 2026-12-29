import { Fragment } from "react";

import {
  LandingSection,
  SectionHead,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import {
  type InterviewRoundType,
  ROUND_TYPES,
} from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import { TILE_ACCENT } from "@/shared/lib/tile-colors";
import { cn } from "@/shared/lib/utils";

/** The order a real loop tends to run in. */
const ROUND_ORDER: InterviewRoundType[] = [
  "screening",
  "behavioral",
  "technical_swe",
  "system_design",
  "cs_fundamentals",
  "hr",
];

const LOOP_EXAMPLE: InterviewRoundType[] = [
  "screening",
  "behavioral",
  "system_design",
];

const NUMBER_WORDS = [
  "Zero",
  "One",
  "Two",
  "Three",
  "Four",
  "Five",
  "Six",
  "Seven",
  "Eight",
  "Nine",
];
const ROUND_COUNT = NUMBER_WORDS[ROUND_TYPES.length] ?? ROUND_TYPES.length;

export function RoundsSection() {
  return (
    <LandingSection id="rounds" tinted>
      <SectionHead
        eyebrow={`${ROUND_COUNT} kinds of round`}
        title="Each round is scored the way that round is actually judged."
        lede="Practise one on its own, or run several as a full day with a different interviewer each time."
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ROUND_ORDER.map((type, index) => {
          const spec = ROUND_TYPE_SPECS[type];
          return (
            <Reveal key={type} delay={(index % 3) * 80}>
              <article className="relative flex h-full flex-col gap-2.5 overflow-hidden rounded-[14px] border border-border bg-card px-4.5 pt-4.5 pb-4 shadow-soft transition-[transform,box-shadow] duration-200 ease-soft hover:-translate-y-0.5 hover:shadow-soft-md motion-reduce:hover:translate-y-0">
                <span
                  className={cn(
                    "absolute inset-y-0 left-0 w-1",
                    TILE_ACCENT[spec.accent],
                  )}
                  aria-hidden="true"
                />
                <h3 className="font-display text-[1.1rem] font-semibold tracking-tight">
                  {spec.label}
                </h3>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  {spec.hint}.
                </p>
              </article>
            </Reveal>
          );
        })}
      </div>
      <Reveal className="mt-8 flex flex-wrap items-center justify-center gap-x-3.5 gap-y-2.5 text-[15px] text-muted-foreground">
        <span>A full day looks like</span>
        <span className="inline-flex items-center gap-1.5">
          {LOOP_EXAMPLE.map((type, index) => (
            <Fragment key={type}>
              {index > 0 && (
                <span className="text-muted-foreground" aria-hidden="true">
                  →
                </span>
              )}
              <RoundTag type={type} />
            </Fragment>
          ))}
        </span>
        <span>and each interviewer knows what came before.</span>
      </Reveal>
    </LandingSection>
  );
}
