import {
  LandingPanel,
  LandingSection,
  SectionHead,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";

const STEPS = [
  {
    title: "Set up the role",
    body: "Say what job you want and pick a level. Everything else is filled in for you, and you can change any of it.",
  },
  {
    title: "Get interviewed",
    body: "Speak or type your answers to an interviewer who follows up on what you actually said. At the Guided level, a tip follows each one.",
  },
  {
    title: "Read the report",
    body: "A score out of 5 with the reasons for it, and the one thing to change next time.",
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
              <LandingPanel className="flex h-full flex-col gap-2.5 p-5.5">
                <span className="text-sm font-semibold text-primary">
                  Step {index + 1}
                </span>
                <h3 className="font-display text-lg font-semibold tracking-tight">
                  {step.title}
                </h3>
                <p className="text-base leading-relaxed text-pretty text-muted-foreground">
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
