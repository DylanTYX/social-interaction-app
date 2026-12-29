"use client";

import { RouteError } from "@/shared/components/route-error";

export default function SimulateError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      scope="simulate"
      error={error}
      reset={reset}
      title="Something went wrong here"
      description="Your interview is saved. Every answer is stored as you go, so you can carry on from where you left off."
      exit={{ label: "Past interviews", href: "/dashboard/sessions" }}
      className="min-h-dvh bg-muted/50"
    />
  );
}
