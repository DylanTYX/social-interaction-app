import {
  Eyebrow,
  Lede,
  SectionTitle,
  SplitSection,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { TryQuestion } from "@/modules/marketing/components/try-question";

export function TrySection() {
  return (
    <SplitSection id="try" tinted>
      <Reveal className="flex flex-col gap-3.5">
        <Eyebrow>Try it, no account needed</Eyebrow>
        <SectionTitle>Answer one question. See how it scores.</SectionTitle>
        <Lede>
          Type how you&apos;d actually answer this and get a quick score, what
          worked, and what to fix. The full app goes deeper on every dimension.
        </Lede>
      </Reveal>
      <Reveal delay={80}>
        <TryQuestion />
      </Reveal>
    </SplitSection>
  );
}
