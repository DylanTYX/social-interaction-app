import { MarketingNav } from "@/modules/marketing/components/marketing-nav";
import { ClosingSection } from "@/modules/marketing/components/sections/closing-section";
import { DifferenceSection } from "@/modules/marketing/components/sections/difference-section";
import { HeroSection } from "@/modules/marketing/components/sections/hero-section";
import { HowItWorksSection } from "@/modules/marketing/components/sections/how-it-works-section";
import { ReportSection } from "@/modules/marketing/components/sections/report-section";
import { RoundsSection } from "@/modules/marketing/components/sections/rounds-section";
import { TrySection } from "@/modules/marketing/components/sections/try-section";

export default function LandingPage() {
  return (
    <div className="flex min-h-screen flex-col bg-background text-foreground">
      <MarketingNav />
      <main id="top">
        <HeroSection />
        <HowItWorksSection />
        <DifferenceSection />
        <RoundsSection />
        <ReportSection />
        <TrySection />
        <ClosingSection />
      </main>
    </div>
  );
}
