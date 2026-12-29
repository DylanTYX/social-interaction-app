import { SectionHeader } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";

import { GuideLink } from "./guide-layout";

const PRACTICE_STEPS: {
  title: string;
  body: string;
  link?: { label: string; href: string };
}[] = [
  {
    title: "Prepare with the real job",
    body: "Say what job you want, then add the job description and your resume if you have them. The interviewer reads both, so the questions fit.",
    link: { label: "Job descriptions", href: "/dashboard/job-descriptions" },
  },
  {
    title: "Answer as you would in the room",
    body: "Speak your answers, or type them when you can't. Coding interviews add a code editor. You can also practise a full day of rounds.",
  },
  {
    title: "The interviewer adapts",
    body: "Each answer is read before the next question is written. A thin answer gets a follow-up. A strong one moves you on to a new topic.",
  },
  {
    title: "Review, then go again",
    body: "The report gives you one thing to change, with the reasons behind it. Progress shows whether it is getting better.",
    link: { label: "Progress", href: "/dashboard/analytics" },
  },
];

export function HowPracticeWorks() {
  return (
    <section className="space-y-3">
      <SectionHeader title="How practice works" />
      <Card className="gap-0 overflow-hidden py-0">
        <ol className="grid grid-cols-1 gap-px bg-muted md:grid-cols-2 xl:grid-cols-4">
          {PRACTICE_STEPS.map((step, index) => (
            <li key={step.title} className="flex flex-col bg-card px-5 py-5">
              <span className="font-display text-sm font-semibold text-primary tabular-nums">
                {index + 1}
              </span>
              <h3 className="mt-1 font-display text-base font-semibold tracking-tight text-foreground">
                {step.title}
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                {step.body}
              </p>
              {step.link && (
                <GuideLink href={step.link.href} className="mt-3 text-sm">
                  {step.link.label}
                </GuideLink>
              )}
            </li>
          ))}
        </ol>
      </Card>
    </section>
  );
}
