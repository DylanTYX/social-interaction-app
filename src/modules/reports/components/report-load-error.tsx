import Link from "next/link";

import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Button } from "@/shared/components/ui/button";

/** A report that could not be shown, with the way back to the session list. */
export function ReportLoadError({
  title,
  description,
}: {
  title: string;
  description: string;
}) {
  return (
    <>
      <ErrorStateCard title={title} description={description} />
      <div className="flex justify-center">
        <Button variant="outline" asChild>
          <Link href="/dashboard/sessions">Go to sessions</Link>
        </Button>
      </div>
    </>
  );
}
