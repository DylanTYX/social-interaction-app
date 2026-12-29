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
      className="rounded-xl border border-destructive-border bg-destructive-subtle px-6 py-10 text-center text-destructive-emphasis"
    >
      <AlertTriangle className="mx-auto h-6 w-6 text-destructive" aria-hidden />
      <h2 className="mt-3 font-display text-lg font-semibold tracking-tight">
        {title}
      </h2>
      <p className="mx-auto mt-1.5 max-w-md text-sm text-balance text-destructive-emphasis/80">
        {description?.trim() ||
          "Something went wrong fetching your data. Your work is safe — this is a display problem."}
      </p>
      {onRetry && (
        <div className="mt-5 flex justify-center">
          <Button
            type="button"
            variant="outline"
            className="border-destructive-border bg-card hover:bg-destructive-muted"
            onClick={onRetry}
          >
            <RotateCw />
            Try again
          </Button>
        </div>
      )}
    </div>
  );
}
