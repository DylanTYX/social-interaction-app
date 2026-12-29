"use client";

import { AlertTriangle, RotateCw } from "lucide-react";

import { Button } from "@/shared/components/ui/button";

/** A load failure, shown where the data would have been. */
export function ErrorStateCard({
  title = "Couldn't load this",
  description,
  onRetry,
}: {
  title?: string;
  description?: string | null;
  onRetry?: () => void;
}) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-border bg-card px-6 py-10 text-center"
    >
      <AlertTriangle className="mx-auto size-6 text-destructive" aria-hidden />
      <h2 className="mt-3 font-display text-lg font-semibold tracking-tight text-foreground">
        {title}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-balance text-muted-foreground">
        {description?.trim() ||
          "Your work is safe. Check your connection and try again."}
      </p>
      {onRetry && (
        <div className="mt-5 flex justify-center">
          <Button type="button" variant="outline" onClick={onRetry}>
            <RotateCw />
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
