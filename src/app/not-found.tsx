import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/50 p-8">
      <div className="max-w-md text-center">
        <h1 className="font-display text-3xl font-bold tracking-tight text-foreground">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          The link may be out of date, or the session it pointed to was deleted.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <Button asChild>
            <Link href="/dashboard">Go to dashboard</Link>
          </Button>
          <Button variant="outline" asChild>
            <Link href="/dashboard/sessions">Go to sessions</Link>
          </Button>
        </div>
      </div>
    </div>
  );
}
