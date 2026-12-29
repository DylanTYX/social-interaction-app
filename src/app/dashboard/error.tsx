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
      description="Nothing was lost — your sessions and settings are stored server-side. Try again, or head back to the dashboard."
      exit={{ label: "Back to dashboard", href: "/dashboard" }}
      className="min-h-[60vh]"
    />
  );
}
