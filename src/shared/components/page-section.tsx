import type { ReactNode } from "react";

import { cn } from "@/shared/lib/utils";

import { SectionHeader } from "./page-header";

/** Part of a page set apart by a hairline and space, not by a box. */
export function PageSection({
  title,
  description,
  divided = true,
  children,
}: {
  title: string;
  description?: string;
  /** Off when something above already draws a line. */
  divided?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      className={cn("space-y-6", divided && "border-t border-border pt-8")}
    >
      <SectionHeader title={title} description={description} />
      {children}
    </section>
  );
}
