"use client";

import dynamic from "next/dynamic";

import { Skeleton } from "@/shared/components/ui/skeleton";

/**
 * The recorder, loaded in the browser only: the speech SDK resolves
 * to Node-only code on the server.
 */
export const SpeakAnswer = dynamic(
  () =>
    import("@/modules/coaching/components/drill-speak-input").then(
      (module) => module.DrillSpeakInput,
    ),
  {
    ssr: false,
    // The recorder's own frame at its own height, so nothing moves when the
    // real one arrives.
    loading: () => (
      <div
        aria-busy="true"
        className="overflow-hidden rounded-xl border border-border bg-card"
      >
        <div className="flex items-center gap-4 px-4 py-4 sm:px-5">
          <Skeleton className="size-14 shrink-0 rounded-full" />
          <div className="min-w-0 flex-1">
            <p className="font-medium text-foreground">
              Getting the microphone ready…
            </p>
            <Skeleton className="mt-1.5 h-3.5 w-64 max-w-full" />
          </div>
        </div>
        <div className="h-35 border-t border-border bg-muted/30" />
      </div>
    ),
  },
);
