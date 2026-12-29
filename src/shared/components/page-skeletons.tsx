import { Card, CardContent, CardHeader } from "@/shared/components/ui/card";
import { Skeleton } from "@/shared/components/ui/skeleton";

import { PageContainer } from "./page-header";

/** Announces that its placeholder blocks are standing in for content. */
export function LoadingRegion({
  children,
  ...props
}: React.ComponentProps<"div">) {
  return (
    <div role="status" aria-busy {...props}>
      <span className="sr-only">Loading…</span>
      {children}
    </div>
  );
}

/** While a page's code is on its way, before the page can draw its own. */
export function PageSkeleton() {
  return (
    <PageContainer>
      <LoadingRegion className="space-y-10">
        <div className="space-y-3">
          <Skeleton className="h-10 w-72 max-w-full" />
          <Skeleton className="h-5 w-96 max-w-full" />
        </div>
        <Skeleton className="h-52 rounded-2xl" />
        <div className="space-y-3">
          <Skeleton className="h-6 w-48" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      </LoadingRegion>
    </PageContainer>
  );
}

/** A report's title, its banner, then the answers beside the marks. */
export function ReportSkeleton() {
  return (
    <LoadingRegion className="space-y-10">
      <div className="space-y-3">
        <Skeleton className="h-10 w-96 max-w-full" />
        <Skeleton className="h-5 w-72 max-w-full" />
      </div>
      <Skeleton className="h-52 rounded-2xl" />
      <div className="grid grid-cols-1 gap-x-12 gap-y-10 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <Skeleton className="h-80 rounded-xl max-lg:order-last" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    </LoadingRegion>
  );
}

function SessionRowSkeleton() {
  return (
    <div className="flex items-center gap-4 rounded-xl p-4">
      <Skeleton className="size-10 shrink-0 rounded-full" />
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-2/5 max-w-xs" />
        <Skeleton className="h-3 w-3/5 max-w-sm" />
      </div>
      <Skeleton className="h-8 w-12 shrink-0" />
    </div>
  );
}

export function SessionListSkeleton() {
  return (
    <LoadingRegion className="space-y-2">
      {Array.from({ length: 5 }, (_, index) => (
        <SessionRowSkeleton key={index} />
      ))}
    </LoadingRegion>
  );
}

function PersonaCardSkeleton() {
  return (
    <Card>
      <CardHeader>
        <div className="flex items-start gap-4">
          <Skeleton className="size-10 shrink-0 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-5 w-2/3" />
            <Skeleton className="h-3 w-1/2" />
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <Skeleton className="h-3 w-full" />
        <Skeleton className="h-3 w-4/5" />
        <div className="flex gap-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-6 w-16" />
        </div>
      </CardContent>
    </Card>
  );
}

export function PersonaGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <LoadingRegion className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }, (_, index) => (
        <PersonaCardSkeleton key={index} />
      ))}
    </LoadingRegion>
  );
}

function DocumentRowSkeleton() {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border bg-card p-3">
      <div className="flex-1 space-y-2">
        <Skeleton className="h-4 w-1/2 max-w-xs" />
        <Skeleton className="h-3 w-2/3 max-w-md" />
      </div>
      <Skeleton className="size-8 shrink-0 rounded-md" />
    </div>
  );
}

export function DocumentListSkeleton() {
  return (
    <LoadingRegion className="space-y-2">
      {Array.from({ length: 3 }, (_, index) => (
        <DocumentRowSkeleton key={index} />
      ))}
    </LoadingRegion>
  );
}
