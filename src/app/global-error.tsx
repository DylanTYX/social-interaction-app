"use client";

import { useEffect } from "react";

import { Button } from "@/shared/components/ui/button";
import { reportClientError } from "@/shared/lib/report-client-error";
// This boundary replaces the root layout, so it must load the stylesheet.
import "./globals.css";

/** Last-resort boundary, for errors in the root layout itself. */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportClientError("global", error);
  }, [error]);

  return (
    <html lang="en">
      <body className="font-[system-ui]">
        <main className="flex min-h-screen items-center justify-center bg-muted/50 p-8">
          <div className="max-w-md text-center">
            <h1 className="text-xl font-semibold text-foreground">
              ConvoTrainer couldn&apos;t start
            </h1>
            <p className="mt-2 text-sm text-muted-foreground">
              An unexpected error stopped the app from loading. Your account and
              interview history are unaffected.
            </p>
            {error.digest && (
              <p className="mt-3 text-xs text-muted-foreground">
                Reference: {error.digest}
              </p>
            )}
            <Button className="mt-6" onClick={reset}>
              Reload the app
            </Button>
          </div>
        </main>
      </body>
    </html>
  );
}
