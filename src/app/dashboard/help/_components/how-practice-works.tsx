import { Card } from "@/shared/components/ui/card";

import { GuideLink, GuideSection } from "./guide-layout";

const PRACTICE_STEPS: {
  title: string;
  body: string;
  link?: { label: string; href: string };
}[] = [
  {
    title: "Prepare with the real job",
    body: "Describe the role, then add the job description and your resume. The interviewer reads both, so the questions fit the job you want.",
    link: { label: "Job descriptions", href: "/dashboard/job-descriptions" },
  },
  {
    title: "Answer as you would in the room",
    body: "Speak your answers, or type them when you can't. Technical rounds add a code editor. An interview can run several rounds, like the real day.",
  },
  {
    title: "The interviewer adapts",
    body: "Each answer is scored before the next question is written. A vague answer gets a follow-up; a strong one gets a harder question. A later round knows what earlier ones asked.",
  },
  {
    title: "Review, then go again",
    body: "The report scores every answer and shows a stronger version. Analytics follows each round type over time and says what to practise next.",
    link: { label: "Analytics", href: "/dashboard/analytics" },
  },
];

export function HowPracticeWorks() {
  return (
    <GuideSection
      title="How practice works"
      description="Four steps. The third is the one a question bank or a chatbot cannot give you."
    >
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
    </GuideSection>
  );
}
