import {
  LandingPanel,
  LandingSection,
  SectionHead,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";

const STEPS = [
  {
    title: "Set up the role",
    body: "Paste the job description, attach your resume if you like, then pick a single round or build a loop. Choose text or voice.",
  },
  {
    title: "Get interviewed",
    body: "Answer questions from an interviewer who follows up on what you actually said, and scores each answer as you go.",
  },
  {
    title: "Read the report",
    body: "Scored feedback with reasons, a suggested answer, a tightened rewrite of your own, and your trend across sessions.",
  },
] as const;

export function HowItWorksSection() {
  return (
    <LandingSection id="how" tinted>
      <SectionHead
        eyebrow="How it works"
        title="Set up the role. Answer questions. Read the report."
        lede="You describe the role. The interview runs like a real one. The report explains every score."
      />
      <ol className="grid grid-cols-1 gap-5 md:grid-cols-3">
        {STEPS.map((step, index) => (
          <li key={step.title}>
            <Reveal delay={index * 80} className="h-full">
              <LandingPanel className="flex h-full flex-col gap-2.5 p-5.5 shadow-soft">
                <span className="text-xs font-semibold tracking-wide text-primary uppercase">
                  Step {index + 1}
                </span>
                <h3 className="font-display text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="text-[14.5px] leading-relaxed text-pretty text-muted-foreground">
                  {step.body}
                </p>
              </LandingPanel>
            </Reveal>
          </li>
        ))}
      </ol>
    </LandingSection>
  );
}
