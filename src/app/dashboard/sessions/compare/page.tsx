import { Suspense } from "react";

import { CompareSessions } from "./_components/compare-sessions";

/** `useSearchParams` needs a Suspense boundary. */
export default function CompareSessionsPage() {
  return (
    <Suspense fallback={null}>
      <CompareSessions />
    </Suspense>
  );
}
