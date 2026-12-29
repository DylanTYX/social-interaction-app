import { Suspense } from "react";

import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { SetupWizard } from "./_components/setup-wizard";

export default function SetupPage() {
  return (
    // The extra space below clears the action bar pinned to the bottom on phones.
    <PageContainer className="pb-28 lg:pb-8">
      <PageHeader
        title="New interview"
        description="Brief, rounds and interviewer, then a quick check and you are in the room."
      />
      <Suspense fallback={<SetupSkeleton />}>
        <SetupWizard />
      </Suspense>
    </PageContainer>
  );
}

function SetupSkeleton() {
  return (
    <>
      <Skeleton className="h-8 w-80 max-w-full rounded-md" />
      <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <Skeleton className="h-96 rounded-xl" />
        <Skeleton className="h-96 rounded-xl" />
      </div>
    </>
  );
}
