import { MIN_POINTS_FOR_TREND } from "@/modules/progress/domain/progress-insights";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";

import { GuideSection, TipRow } from "./guide-layout";

export function ProgressGuide() {
  return (
    <GuideSection
      title="Getting better over time"
      description="One interview is a data point. These are how a run of them becomes progress."
    >
      <Card className="gap-0 py-0">
        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
          <div className="px-5 py-4">
            <p className={PANEL_LABEL}>On the report</p>
            <dl className="mt-1 divide-y divide-border">
              <TipRow term="Predict your score">
                The first time you open a report, guess your score before it
                shows. The gap between how it felt and how it went is worth
                knowing.
              </TipRow>
              <TipRow term="See a stronger answer">
                Under any scored answer: yours rewritten, what to improve, and
                an example answer.
              </TipRow>
              <TipRow term="Competency coverage">
                What the interview explored, and what it never got to.
              </TipRow>
              <TipRow term="Your takeaways">
                A private note at the end. Write what you will change while it
                is fresh.
              </TipRow>
              <TipRow term="Practise again">
                Opens setup with the same interview. Change one thing, such as a
                harder interviewer, before you start.
              </TipRow>
            </dl>
          </div>
          <div className="px-5 py-4">
            <p className={PANEL_LABEL}>Across interviews</p>
            <dl className="mt-1 divide-y divide-border">
              <TipRow
                term="Follow each round type"
                link={{ label: "Analytics", href: "/dashboard/analytics" }}
              >
                Scores are compared only within a round type, because each has
                its own rubric. A trend appears after {MIN_POINTS_FOR_TREND}{" "}
                scored sessions of one type.
              </TipRow>
              <TipRow term="Compare like with like">
                Stricter, less warm interviewers ask harder questions, so
                compare scores from interviewers of similar difficulty.
              </TipRow>
              <TipRow
                term="Compare two attempts"
                link={{ label: "Sessions", href: "/dashboard/sessions" }}
              >
                Tick two sessions and choose Compare to see what changed.
              </TipRow>
              <TipRow
                term="Drill one weak spot"
                link={{ label: "Quick drills", href: "/dashboard/drills" }}
              >
                One Computer Science question, answered out loud or typed, with
                feedback in a couple of minutes.
              </TipRow>
            </dl>
          </div>
        </div>
      </Card>
    </GuideSection>
  );
}
