import { Suspense } from "react";

import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { SetupForm } from "./_components/setup-form";

export default function SetupPage() {
  return (
    // The extra space below clears the bar pinned to the bottom on phones.
    <PageContainer className="pb-44 lg:pb-8">
      <PageHeader title="Set up your interview" />
      <Suspense fallback={<SetupSkeleton />}>
        <SetupForm />
      </Suspense>
    </PageContainer>
  );
}

function SetupSkeleton() {
  return (
    <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-[minmax(0,1fr)_21rem]">
      <Skeleton className="h-96 rounded-xl" />
      <Skeleton className="h-96 rounded-xl" />
    </div>
  );
}
