import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { type ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

/** The container every app page sits in. */
export function PageContainer({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mx-auto w-full max-w-270 space-y-10 px-5 py-8 sm:px-6 lg:px-10 lg:py-12",
        className,
      )}
    >
      {children}
    </div>
  );
}

/** A page's title, one line on what the page is for, and the page's actions. */
export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-start justify-between gap-x-6 gap-y-4">
      <div className="min-w-0 max-w-2xl">
        <h1 className="font-display text-3xl font-semibold tracking-tight text-balance sm:text-4xl text-foreground">
          {title}
        </h1>
        {description && (
          <p className="mt-2 text-base leading-relaxed text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && (
        <div className="flex flex-wrap items-center gap-2">{actions}</div>
      )}
    </header>
  );
}

/**
 * A group heading within a page, with an optional link to the page that owns
 * it.
 */
export function SectionHeader({
  id,
  title,
  description,
  link,
}: {
  /** For the section's `aria-labelledby`. */
  id?: string;
  title: string;
  description?: string;
  link?: { label: string; href: string };
}) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <div className="min-w-0">
        <h2
          id={id}
          className="font-display text-xl font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        {description && (
          <p className="mt-1.5 max-w-2xl text-pretty text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {link && (
        <Link
          href={link.href}
          className="inline-flex shrink-0 items-center gap-1 text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {link.label}
          <ArrowRight className="size-3.5" aria-hidden />
        </Link>
      )}
    </div>
  );
}

/**
 * A small uppercase label for a panel inside a card: a column head, a group
 * within a card, a data readout.
 */
export const PANEL_LABEL =
  "text-xs font-semibold tracking-wide text-muted-foreground uppercase";
