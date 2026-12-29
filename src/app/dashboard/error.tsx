"use client";

import { RouteError } from "@/shared/components/route-error";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <RouteError
      scope="dashboard"
      error={error}
      reset={reset}
      title="This page hit an error"
      description="Nothing was lost. Try again, or go back to home."
      exit={{ label: "Back to home", href: "/dashboard" }}
      className="min-h-[60dvh]"
    />
  );
}
