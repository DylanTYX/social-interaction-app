import { Compass, Plus } from "lucide-react";
import Link from "next/link";

import { TOUR_HREF } from "@/modules/onboarding/client/onboarding";
import { RoundGuides } from "@/modules/onboarding/components/round-guides";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Kbd } from "@/shared/components/ui/kbd";

import { CostGuide } from "./_components/cost-guide";
import { EvidenceGuide } from "./_components/evidence-guide";
import { GuideAction, GuideSection } from "./_components/guide-layout";
import { HowPracticeWorks } from "./_components/how-practice-works";
import { ProgressGuide } from "./_components/progress-guide";
import { SpeakingGuide } from "./_components/speaking-guide";

export const metadata = {
  title: "Tips & guides · ConvoTrainer",
};

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Tips & guides"
        description="How your answers are judged here, and how to use that to get better with every interview."
        actions={
          <Button asChild>
            <Link href="/simulate/setup">
              <Plus />
              New interview
            </Link>
          </Button>
        }
      />

      <HowPracticeWorks />
      <GuideSection
        title="What each round is scored on"
        description="Each round type has its own rubric, so a strong screening answer and a strong system design answer look nothing alike."
      >
        <RoundGuides />
      </GuideSection>
      <EvidenceGuide />
      <SpeakingGuide />
      <ProgressGuide />
      <CostGuide />
      <Card className="gap-0 divide-y divide-border py-0">
        <GuideAction
          title="Take the tour"
          description="A short walk around the dashboard: where to start, how to track your progress and where your documents live."
        >
          <Button
            asChild
            variant="outline"
            className="shrink-0 self-start sm:self-auto"
          >
            <Link href={TOUR_HREF}>
              <Compass />
              Take the tour
            </Link>
          </Button>
        </GuideAction>
        <GuideAction
          title="Keyboard shortcut"
          description="Jump to any page or start an interview from anywhere."
        >
          <p className="shrink-0 text-sm text-muted-foreground">
            <Kbd>⌘K</Kbd> or <Kbd>Ctrl K</Kbd>
          </p>
        </GuideAction>
      </Card>
    </PageContainer>
  );
}
