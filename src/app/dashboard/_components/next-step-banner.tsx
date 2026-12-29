"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { START_TOUR_EVENT } from "@/modules/onboarding/client/onboarding";
import type { Recommendation } from "@/modules/progress/domain/recommendations";
import { sessionHref } from "@/modules/sessions/components/session-href";
import type { InterviewSessionSummary } from "@/modules/sessions/domain/session-summary";
import { SpotlightBanner } from "@/shared/components/spotlight-banner";
import { Button } from "@/shared/components/ui/button";

const SETUP_HREF = "/simulate/setup";

/** The one thing to do next. */
export function NextStepBanner({
  recommendation: { kind, title, reason, href },
  unfinished,
}: {
  recommendation: Recommendation;
  unfinished: InterviewSessionSummary | undefined;
}) {
  const target = href ?? (unfinished ? sessionHref(unfinished) : SETUP_HREF);
  return (
    <SpotlightBanner data-tour="next-step" title={title} className="md:block">
      <p>{reason}</p>
      <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
        <Button asChild size="lg">
          <Link href={target}>
            {href === null ? "Carry on" : "Start now"}
            <ArrowRight />
          </Link>
        </Button>
        {/* The tour points at the sidebar, which phones do not have. */}
        {kind === "first" && (
          <Button
            size="lg"
            variant="inverse"
            className="max-lg:hidden"
            onClick={() => window.dispatchEvent(new Event(START_TOUR_EVENT))}
          >
            Take a quick tour
          </Button>
        )}
        {target !== SETUP_HREF && (
          <Button asChild size="lg" variant="inverse">
            <Link href={SETUP_HREF}>Set up a different one</Link>
          </Button>
        )}
      </div>
    </SpotlightBanner>
  );
}
