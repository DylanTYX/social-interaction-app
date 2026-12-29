import { ArrowRight } from "lucide-react";
import Link from "next/link";

import {
  LandingContainer,
  SectionTitle,
} from "@/modules/marketing/components/landing-layout";
import { Reveal } from "@/modules/marketing/components/reveal";
import { LANDING_SECTIONS } from "@/modules/marketing/domain/landing-sections";
import { Button } from "@/shared/components/ui/button";
import { Wordmark } from "@/shared/components/wordmark";

/** The last call to action, with the page footer. */
export function ClosingSection() {
  return (
    <section
      id="start"
      className="mt-4 bg-navy pt-14 pb-8 text-white md:mt-8 md:pt-22"
    >
      <LandingContainer>
        <Reveal className="flex flex-col items-center gap-3.5 text-center">
          <SectionTitle className="text-white">
            <span className="block">
              Your next interview is a conversation.
            </span>
            <span className="block">Practice it like one.</span>
          </SectionTitle>
          <p className="max-w-[46ch] text-base leading-relaxed text-sidebar-foreground">
            Describe the role, pick a round or build a loop, and start talking.
          </p>
          <Button
            size="lg"
            asChild
            className="mt-2.5 h-11 bg-white px-5 text-[15px] text-navy hover:bg-white/90"
          >
            <Link href="/auth/register">
              Start a mock interview
              <ArrowRight />
            </Link>
          </Button>
        </Reveal>

        <footer className="mt-12 flex flex-wrap items-center justify-between gap-x-8 gap-y-4 border-t border-white/10 pt-6 text-sm text-sidebar-muted md:mt-18">
          <Link href="#top">
            <Wordmark
              className="text-[19px] text-white"
              accentClassName="text-sidebar-primary"
            />
          </Link>
          <nav className="flex flex-wrap gap-5.5" aria-label="Footer">
            {LANDING_SECTIONS.filter((link) => link.id !== "try").map(
              (link) => (
                <a
                  key={link.id}
                  href={`#${link.id}`}
                  className="transition-colors duration-150 hover:text-white"
                >
                  {link.label}
                </a>
              ),
            )}
            <Link
              href="/auth/login"
              className="transition-colors duration-150 hover:text-white"
            >
              Sign in
            </Link>
          </nav>
          <span>Built as a university research project</span>
        </footer>
      </LandingContainer>
    </section>
  );
}
