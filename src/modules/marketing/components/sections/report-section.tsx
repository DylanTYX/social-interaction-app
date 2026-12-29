import {
  Eyebrow,
  LandingPanel,
  Lede,
  SectionTitle,
  SplitSection,
  SquareListItem,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { EXAMPLE_REPORT } from "@/modules/marketing/domain/landing-examples";
import { ScoreBanner } from "@/modules/reports/components/score-banner";
import { ScoreBreakdown } from "@/modules/reports/components/score-breakdown";

const HIGHLIGHTS = [
  ["One thing to do next", ", picked from your lowest mark."],
  [
    "A mark for each part of your answers",
    ", with a plain description of what that mark means.",
  ],
  [
    "A stronger version",
    " of any answer you choose, to compare with your own.",
  ],
  ["A quick drill on your weakest part", ", one click from the report."],
  [
    "Your progress over time",
    ", so you can see what is getting better and what is not.",
  ],
];

const { score, selfRating, criteria, nextStep } = EXAMPLE_REPORT;
const FOCUS = {
  criterion: criteria.reduce((a, b) => (b.average < a.average ? b : a)),
  nextStep,
};

export function ReportSection() {
  return (
    <SplitSection id="report">
      <Reveal className="flex flex-col gap-4">
        <Eyebrow>Reports</Eyebrow>
        <SectionTitle>Guess your score. Then see why.</SectionTitle>
        <Lede>
          Before the score appears you say how you think it went, so you learn
          how well you judge your own answers. Then the report breaks it down.
        </Lede>
        <ul className="mt-1.5 flex flex-col gap-3">
          {HIGHLIGHTS.map(([lead, rest]) => (
            <SquareListItem key={lead}>
              <b className="font-semibold text-foreground">{lead}</b>
              {rest}
            </SquareListItem>
          ))}
        </ul>
      </Reveal>

      <Reveal delay={80}>
        <LandingPanel className="space-y-7 p-4 shadow-soft-lg sm:p-6">
          <ScoreBanner score={score} selfRating={selfRating} focus={FOCUS} />
          <ScoreBreakdown criteria={criteria} focus={FOCUS} />
        </LandingPanel>
      </Reveal>
    </SplitSection>
  );
}
