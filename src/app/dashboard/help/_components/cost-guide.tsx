import { Card } from "@/shared/components/ui/card";

import { GuideLink, GuideRow, GuideSection } from "./guide-layout";

export function CostGuide() {
  return (
    <GuideSection
      title="What an interview costs to run"
      description="Every question and every score is a call to a language model, and each one is counted."
    >
      <Card className="gap-0 py-0">
        <dl className="divide-y divide-border">
          <GuideRow term="Tokens">
            The unit those calls are measured in. A token is roughly
            three-quarters of a word, counted on the way in and on the way out.
          </GuideRow>
          <GuideRow term="One answer, two calls">
            Scoring your answer and writing the next question are separate
            calls, by design: the score is what shapes the question, and the
            interviewer never sees the marking.
          </GuideRow>
          <GuideRow term="Short answers cost less">
            A brief answer is cheaper to score than a rambling one, and a
            one-word reply is not scored at all.
          </GuideRow>
          <GuideRow term="Repeated context is reused">
            The part of the interviewer&rsquo;s brief that does not change
            between turns is reused at a discount, so a long interview does not
            cost in proportion to its length.
          </GuideRow>
          <GuideRow term="See your own">
            Settings shows your tokens and an estimated cost for a period you
            choose, broken down by what they bought. Each report shows what that
            interview used.{" "}
            <GuideLink href="/dashboard/settings?section=usage">
              Your usage
            </GuideLink>
          </GuideRow>
        </dl>
      </Card>
    </GuideSection>
  );
}
