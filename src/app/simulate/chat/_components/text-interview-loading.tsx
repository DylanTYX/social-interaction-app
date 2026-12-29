import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
import { Skeleton } from "@/shared/components/ui/skeleton";

/** The typed interview's own layout, before its first question. */
export function TextInterviewLoading() {
  return (
    <div className="flex h-dvh flex-col bg-background" role="status">
      <div className="flex min-h-18 items-center justify-between border-b border-border px-4 py-3 sm:px-6">
        <div className="space-y-2.5">
          <Skeleton className="h-4 w-32" />
          <Skeleton className="h-1 w-56 max-w-full" />
        </div>
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="mx-auto w-full max-w-3xl flex-1 space-y-4 px-4 py-8">
        <div className="flex gap-3">
          <Skeleton className="size-9 shrink-0 rounded-full" />
          <Skeleton className="h-24 w-full max-w-lg rounded-2xl" />
        </div>
        <ActivityLine className="pl-12">Preparing your interview…</ActivityLine>
      </div>
      <div className="mx-auto w-full max-w-3xl px-4 pb-6">
        <Skeleton className="h-14 rounded-2xl" />
      </div>
    </div>
  );
}
