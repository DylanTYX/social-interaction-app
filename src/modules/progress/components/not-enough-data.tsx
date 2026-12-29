import type { ReactNode } from "react";

/** A dashed inset for a chart or list that does not have enough data yet. */
export function NotEnoughData({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-40 items-center justify-center rounded-xl border border-dashed border-input px-6 py-8 text-center text-sm text-balance text-muted-foreground">
      {children}
    </div>
  );
}
