import { Compass, Plus } from "lucide-react";
import Link from "next/link";

import { TOUR_HREF } from "@/modules/onboarding/client/onboarding";
import { RoundGuides } from "@/modules/onboarding/components/round-guides";
import {
  PageContainer,
  PageHeader,
  SectionHeader,
} from "@/shared/components/page-header";
import { Accordion } from "@/shared/components/ui/accordion";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { Kbd } from "@/shared/components/ui/kbd";

import { EvidenceGuide } from "./_components/evidence-guide";
import { GuideAction, GuideTopic } from "./_components/guide-layout";
import { HowPracticeWorks } from "./_components/how-practice-works";
import { ProgressGuide } from "./_components/progress-guide";
import { SpeakingGuide } from "./_components/speaking-guide";

export const metadata = {
  title: "Help · ConvoTrainer",
};

export default function HelpPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Help"
        description="How your answers are marked, and how to use that to get better."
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
      <section className="space-y-3">
        <SectionHeader title="Topics" />
        <Card className="py-0">
          <Accordion type="multiple">
            <GuideTopic
              id="marking"
              title="How you are marked"
              description="What each type of interview looks for, on a scale from 1 to 5."
            >
              <RoundGuides />
            </GuideTopic>
            <EvidenceGuide />
            <SpeakingGuide />
            <ProgressGuide />
          </Accordion>
        </Card>
      </section>
      <Card className="gap-0 divide-y divide-border py-0">
        <GuideAction
          title="Take the tour"
          description="A short walk around: where to start, how to track your progress and where your documents live."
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
