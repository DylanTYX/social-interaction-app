import Link from "next/link";

import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Button } from "@/shared/components/ui/button";

/** A report that could not be shown, with the way back to the session list. */
export function ReportLoadError({
  title,
  description,
  onRetry,
}: {
  title: string;
  description: string;
  onRetry?: () => void;
}) {
  return (
    <>
      <ErrorStateCard
        title={title}
        description={description}
        onRetry={onRetry}
      />
      <div className="flex justify-center">
        <Button variant="outline" asChild>
          <Link href="/dashboard/sessions">Past interviews</Link>
        </Button>
      </div>
    </>
  );
}
