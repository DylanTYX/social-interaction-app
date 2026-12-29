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
      description="Your interview is saved. Every answer is written to the server as you go, and the session link in your address bar picks up where you left off."
      exit={{ label: "Go to sessions", href: "/dashboard/sessions" }}
      className="min-h-dvh bg-muted/50"
    />
  );
}
