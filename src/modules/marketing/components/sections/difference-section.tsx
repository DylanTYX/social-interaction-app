import { CircleAlert } from "lucide-react";

import {
  Eyebrow,
  LandingPanel,
  LandingSection,
  PanelLabel,
  SectionHead,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { RubricRadarExample } from "@/modules/marketing/components/rubric-radar-example";
import {
  EXAMPLE_ANALYSES,
  EXAMPLE_NOTED_ANSWER,
  FOLLOW_UP_EXAMPLE,
} from "@/modules/marketing/domain/landing-examples";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";

const NOTED_ANSWER = EXAMPLE_ANALYSES[EXAMPLE_NOTED_ANSWER];

function Story({
  eyebrow,
  title,
  body,
  flip = false,
  children,
}: {
  eyebrow: string;
  title: string;
  body: string;
  flip?: boolean;
  children: React.ReactNode;
}) {
  return (
    <Reveal className="grid grid-cols-1 items-center gap-8 border-t border-border py-8 first:border-t-0 md:grid-cols-2 md:gap-16 md:py-12">
      <div
        className={cn(
          "flex max-w-[46ch] flex-col gap-3.5",
          flip && "md:order-2",
        )}
      >
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 className="font-display text-[clamp(1.5rem,2.4vw,2rem)] font-semibold leading-tight tracking-[-0.02em] text-balance">
          {title}
        </h3>
        <p className="text-base leading-relaxed text-pretty text-muted-foreground">
          {body}
        </p>
      </div>
      <div className="min-w-0">{children}</div>
    </Reveal>
  );
}

function MockHead({ children }: { children: React.ReactNode }) {
  return (
    <div className="mb-3.5 flex items-center justify-between gap-3 text-[12.5px] text-muted-foreground">
      {children}
    </div>
  );
}

function ArrowRow({ label }: { label: string }) {
  return (
    <div className="my-3 flex items-center gap-2.5 text-[12.5px] font-semibold text-primary">
      <span>{label}</span>
      <span className="h-px flex-1 bg-border" aria-hidden="true" />
    </div>
  );
}

function MockQuestion({ children }: { children: React.ReactNode }) {
  return (
    <p className="rounded-[10px] bg-primary-subtle px-3.5 py-3 text-[14.5px] leading-relaxed text-primary-emphasis">
      {children}
    </p>
  );
}

function Highlight({
  tone,
  children,
}: {
  tone: "primary" | "warning";
  children: React.ReactNode;
}) {
  return (
    <mark
      className={cn(
        "rounded-[2px] px-0.5 text-inherit",
        tone === "primary"
          ? "bg-primary-muted shadow-[inset_0_-2px_0_var(--color-primary)]"
          : "bg-warning-muted shadow-[inset_0_-2px_0_var(--color-warning)]",
      )}
    >
      {children}
    </mark>
  );
}

export function DifferenceSection() {
  return (
    <LandingSection id="different">
      <SectionHead
        eyebrow="What makes it different"
        title="Not a question bank."
        lede="A question bank can't hear what you left out, and it doesn't know the job. This does both."
      />

      <Story
        eyebrow="Adaptive follow-ups"
        title="It follows up on what you actually said."
        body="A vague answer gets drilled for specifics. A strong one gets pushed a level deeper. The next question is chosen from your last answer, not from a list."
      >
        <LandingPanel className="p-5">
          <MockHead>
            <span>Your answer</span>
            <Badge variant="warning">
              {FOLLOW_UP_EXAMPLE.reading.charAt(0).toUpperCase() +
                FOLLOW_UP_EXAMPLE.reading.slice(1)}
            </Badge>
          </MockHead>
          <p className="text-[15px] leading-relaxed text-foreground">
            &ldquo;{FOLLOW_UP_EXAMPLE.answerBefore}
            <Highlight tone="warning">{FOLLOW_UP_EXAMPLE.marker}</Highlight>
            {FOLLOW_UP_EXAMPLE.answerAfter}&rdquo;
          </p>
          <ArrowRow label="Follow-up chosen" />
          <MockQuestion>{FOLLOW_UP_EXAMPLE.followUp}</MockQuestion>
        </LandingPanel>
      </Story>

      <Story
        flip
        eyebrow="Honest scoring"
        title="Scored against the real rubric for the round."
        body="Behavioral answers are judged on Situation, Task, Action and Result, and on how specific and clear you were. Technical ones on correctness, complexity and edge cases, among others. Each answer's score says what was missing, in plain words."
      >
        <LandingPanel className="p-5">
          <MockHead>
            <span>Dimension profile</span>
            <RoundTag type="behavioral" />
          </MockHead>
          <p className="-mt-1.5 text-[13px] text-muted-foreground">
            Averaged across this round&apos;s scored answers, on the STAR
            rubric.
          </p>
          <div className="mt-2">
            <RubricRadarExample />
          </div>
          <div className="mt-3 border-t border-border pt-3.5">
            <PanelLabel>Under answer {EXAMPLE_NOTED_ANSWER + 1}</PanelLabel>
            <div className="mt-2 flex items-center gap-2">
              <Badge
                variant={
                  NOTED_ANSWER.overallScore >= 75 ? "success" : "warning"
                }
                className="font-semibold tabular-nums"
              >
                {NOTED_ANSWER.overallScore}%
              </Badge>
              <span className="text-xs text-muted-foreground">this answer</span>
            </div>
            <ul className="mt-2 space-y-1 text-xs leading-relaxed">
              {NOTED_ANSWER.gaps.map((gap) => (
                <li key={gap} className="flex gap-1.5 text-warning-emphasis">
                  <CircleAlert
                    className="mt-0.5 size-3.5 shrink-0"
                    aria-hidden
                  />
                  <span>{gap}</span>
                </li>
              ))}
            </ul>
          </div>
        </LandingPanel>
      </Story>

      <Story
        eyebrow="Tailored to the role"
        title="Built from the job description you paste in."
        body="Paste the posting and the questions come from what it actually asks for. Attach your resume and the interviewer reads it and asks about your real background."
      >
        <LandingPanel className="p-5">
          <MockHead>
            <span>From the job description you pasted</span>
            <RoundTag type="system_design" />
          </MockHead>
          <p className="text-[13.5px] leading-relaxed text-muted-foreground">
            Senior Backend Engineer, Payments. You will own the ledger service
            that{" "}
            <Highlight tone="primary">
              settles 40M transactions a day across three regions
            </Highlight>{" "}
            and work with product on reconciliation tooling.
          </p>
          <ArrowRow label="Asked because of this" />
          <MockQuestion>
            Walk me through how you&apos;d keep three regions consistent when
            one of them goes dark mid-settlement.
          </MockQuestion>
        </LandingPanel>
      </Story>
    </LandingSection>
  );
}
