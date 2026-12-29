import type { ReactNode } from "react";

import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { cn } from "@/shared/lib/utils";

const SECTION_GRID =
  "grid grid-cols-1 gap-4 border-t border-border py-8 first:border-t-0 first:pt-0 lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-10";

export function SettingsFrame({ children }: { children: ReactNode }) {
  return (
    <PageContainer>
      <PageHeader
        title="Settings"
        description="Your account and your data. Interview preferences are chosen each time you set up an interview."
      />
      <div>{children}</div>
    </PageContainer>
  );
}

/** A section: its name and a line on the left, its card on the right. */
export function SettingsSection({
  id,
  title,
  description,
  children,
}: {
  /** What `?section=` in a link to this page scrolls to. */
  id: string;
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section
      id={`settings-${id}`}
      aria-labelledby={`settings-${id}-title`}
      className={cn(SECTION_GRID, "scroll-mt-8")}
    >
      <div>
        <h2
          id={`settings-${id}-title`}
          className="font-display text-lg font-semibold tracking-tight text-foreground"
        >
          {title}
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

/** What it is and what it does on the left, one action on the right. */
export function SettingsRow({
  title,
  description,
  children,
}: {
  title: string;
  description: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:gap-6">
      <div className="min-w-0">
        <p className="font-medium text-foreground">{title}</p>
        <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="shrink-0">{children}</div>
    </div>
  );
}

/** A failure shown in place of a row's description. */
export function SettingsRowError({ children }: { children: ReactNode }) {
  return (
    <span role="alert" className="text-destructive-emphasis">
      {children}
    </span>
  );
}

export function SettingsSkeleton() {
  return (
    <SettingsFrame>
      {[0, 1].map((index) => (
        <div key={index} className={SECTION_GRID}>
          <div className="space-y-2">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-48" />
          </div>
          <Skeleton className="h-44 rounded-xl" />
        </div>
      ))}
    </SettingsFrame>
  );
}
