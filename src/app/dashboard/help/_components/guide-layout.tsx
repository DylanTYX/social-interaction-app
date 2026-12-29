import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/shared/lib/utils";

export function GuideLink({
  href,
  className,
  children,
}: {
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex w-fit items-center gap-1 font-medium text-primary underline-offset-4 hover:underline",
        className,
      )}
    >
      {children}
      <ArrowRight className="size-3.5" aria-hidden />
    </Link>
  );
}

/** A section heading outside its content, with one line under it. */
export function GuideSection({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-display text-xl font-semibold tracking-tight text-foreground">
          {title}
        </h2>
        <p className="mt-1 max-w-3xl text-sm text-pretty text-muted-foreground">
          {description}
        </p>
      </div>
      {children}
    </section>
  );
}

export function GuideRow({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-1 gap-1 px-5 py-3.5 sm:grid-cols-[9rem_minmax(0,1fr)] sm:gap-6">
      <dt className="text-sm font-medium text-foreground">{term}</dt>
      <dd className="text-sm leading-relaxed text-muted-foreground">
        {children}
      </dd>
    </div>
  );
}

export function TipRow({
  term,
  link,
  children,
}: {
  term: string;
  link?: { label: string; href: string };
  children: React.ReactNode;
}) {
  return (
    <div className="py-3">
      <dt className="text-sm font-medium text-foreground">{term}</dt>
      <dd className="mt-0.5 text-sm leading-relaxed text-muted-foreground">
        {children}
        {link && (
          <>
            {" "}
            <GuideLink href={link.href}>{link.label}</GuideLink>
          </>
        )}
      </dd>
    </div>
  );
}

/** Something to do, beside a line on what it does. */
export function GuideAction({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div>
        <h2 className="font-medium text-foreground">{title}</h2>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      {children}
    </div>
  );
}
