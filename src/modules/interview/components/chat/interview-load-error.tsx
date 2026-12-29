import Link from "next/link";
import type { ComponentProps } from "react";

import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Button } from "@/shared/components/ui/button";

/** Replaces an interview screen that could not be opened. */
export function InterviewLoadError({
  returnTo,
  ...error
}: ComponentProps<typeof ErrorStateCard> & {
  returnTo: { href: string; label: string };
}) {
  return (
    <div className="flex h-dvh items-center justify-center bg-muted/50 px-6">
      <div className="w-full max-w-md space-y-4">
        <ErrorStateCard {...error} />
        <div className="flex justify-center">
          <Button variant="outline" asChild>
            <Link href={returnTo.href}>{returnTo.label}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
