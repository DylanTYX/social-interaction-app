import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { COMPETENCIES } from "@/modules/assessment/domain/competencies";
import { AnimatedDemo } from "@/modules/marketing/components/animated-demo";
import {
  Eyebrow,
  LandingContainer,
  Lede,
} from "@/modules/marketing/components/landing-layout";
import { StatCounter } from "@/modules/marketing/components/stat-counter";
import { ROUND_TYPES } from "@/modules/rounds/domain/interview-rounds";
import { PRACTICE_MODES } from "@/modules/rounds/domain/practice-mode";
import { Button } from "@/shared/components/ui/button";
import { Separator } from "@/shared/components/ui/separator";

export function HeroSection() {
  return (
    <section className="pt-10 pb-12 md:pt-16 md:pb-20">
      <LandingContainer>
        <div className="mx-auto flex max-w-225 flex-col items-center gap-5 text-center">
          <Eyebrow>Mock interviews, spoken or typed</Eyebrow>
          <h1 className="max-w-[22ch] font-display text-[clamp(2.3rem,4.6vw,3.8rem)] font-bold leading-[1.06] tracking-[-0.03em] text-balance text-foreground">
            Practise with an interviewer who follows up.
          </h1>
          <Lede className="max-w-[58ch] text-[clamp(1.05rem,1.3vw,1.2rem)]">
            ConvoTrainer runs realistic mock interviews for the role you&apos;re
            going for. It listens to your answers, asks the follow-up a real
            interviewer would, and shows you the one thing to change.
          </Lede>
          <div className="mt-2 flex flex-wrap justify-center gap-3">
            <Button
              size="lg"
              asChild
              className="h-11 px-5 text-[15px] shadow-soft-md transition-all duration-200 hover:shadow-soft-lg"
            >
              <Link href="/auth/register">
                Start a mock interview
                <ArrowRight />
              </Link>
            </Button>
            <Button
              size="lg"
              variant="outline"
              asChild
              className="h-11 px-5 text-[15px]"
            >
              <Link href="#try">Try one question first</Link>
            </Button>
          </div>
        </div>

        <div className="relative mx-auto mt-10 max-w-260 overflow-hidden rounded-[22px] bg-linear-to-br from-primary-subtle to-primary-muted/60 p-3.5 md:mt-13 md:p-7">
          <div
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(15,23,42,0.07)_1px,transparent_1px)] bg-size-[18px_18px]"
            aria-hidden="true"
          />
          <div className="relative">
            <AnimatedDemo />
          </div>
        </div>

        <div className="mt-8 flex items-center justify-center gap-5 sm:gap-12 md:mt-12">
          <StatCounter value={PRACTICE_MODES.length} label="Practice modes" />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-13"
          />
          <StatCounter
            value={ROUND_TYPES.length}
            label="Interview round types"
          />
          <Separator
            orientation="vertical"
            className="data-[orientation=vertical]:h-13"
          />
          <StatCounter
            value={COMPETENCIES.length}
            label="Competencies tracked"
          />
        </div>
      </LandingContainer>
    </section>
  );
}
