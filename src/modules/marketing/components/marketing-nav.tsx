"use client";

import Link from "next/link";

import { LANDING_SECTIONS } from "@/modules/marketing/domain/landing-sections";
import { useActiveSection } from "@/modules/marketing/hooks/use-active-section";
import { Button } from "@/shared/components/ui/button";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";

/** The landing page header. */
export function MarketingNav() {
  const { active, scrolled } = useActiveSection(LANDING_SECTIONS);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 border-b bg-background/85 backdrop-blur-xl transition-colors duration-200",
        scrolled ? "border-border" : "border-transparent",
      )}
    >
      <div className="mx-auto grid h-[68px] max-w-[1180px] grid-cols-[auto_1fr] items-center gap-6 px-6 lg:grid-cols-[1fr_auto_1fr]">
        <Link href="#top">
          <Wordmark
            className="text-[22px] text-navy"
            accentClassName="text-primary"
          />
        </Link>

        <nav
          aria-label="Page sections"
          className="hidden items-center justify-center gap-0.5 lg:flex"
        >
          {LANDING_SECTIONS.map(({ id, label }) => {
            const isActive = active === id;
            return (
              <a
                key={id}
                href={`#${id}`}
                aria-current={isActive ? "location" : undefined}
                className={cn(
                  "relative rounded-lg px-3 py-2 text-[14.5px] font-medium transition-colors duration-150",
                  "after:absolute after:inset-x-3 after:bottom-1 after:h-0.5 after:rounded-full after:bg-primary after:opacity-0 after:transition-opacity",
                  isActive
                    ? "text-primary after:opacity-100"
                    : "text-muted-foreground hover:bg-muted/50 hover:text-foreground",
                )}
              >
                {label}
              </a>
            );
          })}
        </nav>

        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" asChild className="max-[400px]:hidden">
            <Link href="/auth/login">Sign in</Link>
          </Button>
          <Button asChild>
            <Link href="/auth/register">Create account</Link>
          </Button>
        </div>
      </div>
    </header>
  );
}
