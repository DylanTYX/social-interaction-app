"use client";

import { AlertTriangle } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";

import { Button } from "@/shared/components/ui/button";
import { reportClientError } from "@/shared/lib/report-client-error";
import { cn } from "@/shared/lib/utils";

/** The body of a route-level `error.tsx`: reports the crash and offers a way on. */
export function RouteError({
  scope,
  error,
  reset,
  title,
  description,
  exit,
  className,
}: {
  scope: string;
  error: Error & { digest?: string };
  reset: () => void;
  title: string;
  description: string;
  exit: { label: string; href: string };
  className?: string;
}) {
  useEffect(() => {
    reportClientError(scope, error);
  }, [scope, error]);

  return (
    <div className={cn("flex items-center justify-center p-8", className)}>
      <div className="max-w-md text-center">
        <AlertTriangle
          className="mx-auto size-6 text-destructive"
          aria-hidden
        />
        <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight text-foreground">
          {title}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{description}</p>
        {error.digest && (
          <p className="mt-3 font-mono text-xs text-muted-foreground">
            Reference: {error.digest}
          </p>
        )}
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button type="button" onClick={reset}>
            Try again
          </Button>
          <Button variant="outline" asChild>
            <Link href={exit.href}>{exit.label}</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
