import { rubricFor } from "@/modules/assessment/domain/rubrics";
import {
  Eyebrow,
  LandingPanel,
  LandingSection,
  SectionHead,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { FOLLOW_UP_EXAMPLE } from "@/modules/marketing/domain/landing-examples";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import { Badge } from "@/shared/components/ui/badge";
import { cn } from "@/shared/lib/utils";

/** The marking guide for one part of a behavioural answer. */
const RESULT = rubricFor("behavioral").find(({ key }) => key === "result");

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
        title="Marked on what that kind of interview looks for."
        body="Behavioural answers are marked on the situation, your own actions and the result. Coding answers are marked on the approach, correctness and testing, among others. Every mark from 1 to 5 has a written description, so you know what a 4 takes."
      >
        <LandingPanel className="p-5">
          <MockHead>
            <span>How “{RESULT?.label}” is marked</span>
            <RoundTag type="behavioral" />
          </MockHead>
          <ol className="divide-y divide-border border-t border-border">
            {RESULT?.anchors.map((anchor, index) => (
              <li key={anchor} className="flex gap-4 py-2.5 text-sm">
                <span className="w-3 shrink-0 font-semibold text-foreground tabular-nums">
                  {index + 1}
                </span>
                <span className="text-muted-foreground">{anchor}</span>
              </li>
            ))}
          </ol>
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
