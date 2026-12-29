"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { taskPageFor } from "@/modules/shell/domain/navigation";
import { Button } from "@/shared/components/ui/button";

/** The way back from a page that hides the tab bar, on phones. */
export function MobileTopBar() {
  const page = taskPageFor(usePathname());
  if (!page) return null;

  return (
    <div className="sticky top-0 z-30 flex h-13 items-center gap-2 border-b border-border bg-background px-3 lg:hidden print:hidden">
      <Button asChild variant="ghost" size="icon">
        <Link href={page.backHref} aria-label="Go back">
          <ArrowLeft />
        </Link>
      </Button>
      <p className="font-display font-semibold tracking-tight">{page.title}</p>
    </div>
  );
}
