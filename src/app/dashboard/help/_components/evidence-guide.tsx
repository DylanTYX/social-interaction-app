import { SIGNAL_READINGS } from "@/modules/assessment/domain/report-insights";
import type { BehavioralSignalType } from "@/modules/assessment/domain/text-metrics";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";
import { capitalise } from "@/shared/lib/text";
import { cn } from "@/shared/lib/utils";

import { GuideSection } from "./guide-layout";

/** The wording `detectBehavioralSignals` listens for, and what to say instead. */
const EVIDENCE_ROWS: Record<
  BehavioralSignalType,
  { youSay: string; instead: string }
> = {
  OWNERSHIP_AMBIGUOUS: {
    youSay: "“I was involved in”, “I helped with”",
    instead: "What you owned: “I wrote the migration plan.”",
  },
  DECISION_OWNER_UNCLEAR: {
    youSay: "“We decided”, “the team chose”",
    instead: "Your part in it: “I proposed Redis, and the team agreed.”",
  },
  LEADERSHIP_CLAIM_UNVERIFIED: {
    youSay: "“I led”, “I was responsible for”",
    instead:
      "What leading meant: who you brought together and what you decided.",
  },
  EXTERNAL_ATTRIBUTION: {
    youSay: "“It wasn't my fault”, “they didn't deliver”",
    instead: "What you did about it, within your control.",
  },
  IMPACT_UNQUANTIFIED: {
    youSay: "“Significantly faster”, “much better”",
    instead: "The number: “from 900 ms to 200 ms”.",
  },
  TECHNICAL_CLAIM_UNVERIFIED: {
    youSay: "“I optimised the query”",
    instead: "The how: “by adding an index, then I measured it”.",
  },
  LEARNING_UNVERIFIED: {
    youSay: "“I learned”, “my main takeaway”",
    instead: "What you did differently the next time.",
  },
};

const EVIDENCE_GRID =
  "md:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.2fr)] md:gap-6";

export function EvidenceGuide() {
  return (
    <GuideSection
      title="Back up every claim"
      description="Some wording leaves your part unclear. The words alone don't lower your score: they prompt a follow-up, often quoting you, and the evidence you give then is what gets scored."
    >
      <Card className="gap-0 py-0">
        <div
          className={cn(
            "hidden border-b border-border px-5 py-3 md:grid",
            EVIDENCE_GRID,
          )}
          aria-hidden
        >
          <p className={PANEL_LABEL}>If you say</p>
          <p className={PANEL_LABEL}>The report reads</p>
          <p className={PANEL_LABEL}>Say instead</p>
        </div>
        <dl className="divide-y divide-border">
          {(Object.keys(EVIDENCE_ROWS) as BehavioralSignalType[]).map(
            (signal) => (
              <div
                key={signal}
                className={cn("grid gap-1 px-5 py-3.5 text-sm", EVIDENCE_GRID)}
              >
                <dt className="font-medium text-foreground">
                  {EVIDENCE_ROWS[signal].youSay}
                </dt>
                <dd className="text-warning-emphasis">
                  <span className="sr-only">The report reads: </span>
                  {capitalise(SIGNAL_READINGS[signal])}
                </dd>
                <dd className="text-muted-foreground">
                  <span className="sr-only">Say instead: </span>
                  {EVIDENCE_ROWS[signal].instead}
                </dd>
              </div>
            ),
          )}
        </dl>
      </Card>
    </GuideSection>
  );
}
