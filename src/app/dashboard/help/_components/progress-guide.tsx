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
              <TipRow term="Guess your score">
                At the end of an interview, say how you think it went before you
                see the score. The gap between the two is worth knowing.
              </TipRow>
              <TipRow term="See a stronger version">
                Under any answer: yours rewritten, what to improve, and an
                example. Check a rewrite is true before you use it.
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
                term="Follow each type of interview"
                link={{ label: "Progress", href: "/dashboard/analytics" }}
              >
                Each type is marked on different things, so its scores are only
                compared with each other. A chart appears after{" "}
                {MIN_POINTS_FOR_TREND} scored interviews of one type.
              </TipRow>
              <TipRow term="Compare like with like">
                An interviewer with a high Challenge setting asks harder
                questions, so expect lower scores from them at first.
              </TipRow>
              <TipRow
                term="Compare two attempts"
                link={{ label: "Past interviews", href: "/dashboard/sessions" }}
              >
                Tick two past interviews and choose Compare to see what changed.
              </TipRow>
              <TipRow
                term="Drill one weak spot"
                link={{ label: "Quick drills", href: "/dashboard/drills" }}
              >
                One question, answered out loud or typed, with feedback in a
                couple of minutes.
              </TipRow>
            </dl>
          </div>
        </div>
      </Card>
    </GuideSection>
  );
}
