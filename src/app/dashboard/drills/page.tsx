import { Suspense } from "react";

import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { LoadingRegion } from "@/shared/components/page-skeletons";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { DrillPractice } from "./_components/drill-practice";

export default function DrillsPage() {
  return (
    <PageContainer>
      <PageHeader
        title="Quick drills"
        description="One question, answered out loud, with feedback straight away."
      />
      <Suspense
        fallback={
          <LoadingRegion>
            <Skeleton className="h-96 rounded-xl" />
          </LoadingRegion>
        }
      >
        <DrillPractice />
      </Suspense>
    </PageContainer>
  );
}
