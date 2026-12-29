"use client";

import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type ReactNode, useEffect, useState } from "react";

import {
  readReportFigures,
  type SessionReport,
} from "@/modules/reports/domain/session-report";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { LoadingRegion } from "@/shared/components/page-skeletons";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { readJson } from "@/shared/lib/fetch-json";
import {
  GENERIC_ERROR_MESSAGE,
  toUserMessage,
} from "@/shared/lib/user-facing-error";

import { type ComparedSession, ComparisonTable } from "./comparison-table";
import { SessionColumn } from "./session-column";

async function fetchSession(id: string): Promise<ComparedSession> {
  const response = await fetch(
    `/api/sessions/${encodeURIComponent(id)}/report`,
    { cache: "no-store" },
  );
  const report = await readJson<SessionReport>(response);
  return { session: report.session, figures: readReportFigures(report) };
}

function Frame({
  description,
  children,
}: {
  description?: string;
  children?: ReactNode;
}) {
  return (
    <PageContainer>
      <PageHeader
        title="Compare two interviews"
        description={description}
        actions={
          <Button asChild variant="outline">
            <Link href="/dashboard/sessions">
              <ArrowLeft /> Past interviews
            </Link>
          </Button>
        }
      />
      {children}
    </PageContainer>
  );
}

/** Two sessions side by side: what changed between attempts. */
export function CompareSessions() {
  const params = useSearchParams();
  const a = params.get("a");
  const b = params.get("b");
  const [pair, setPair] = useState<[ComparedSession, ComparedSession] | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!a || !b) return;
    let cancelled = false;
    queueMicrotask(async () => {
      try {
        const next = await Promise.all([fetchSession(a), fetchSession(b)]);
        if (!cancelled) setPair(next);
      } catch (err) {
        if (!cancelled) setError(toUserMessage(err, GENERIC_ERROR_MESSAGE));
      }
    });
    return () => {
      cancelled = true;
    };
  }, [a, b, attempt]);

  if (!a || !b) {
    return (
      <Frame description="Tick two of your past interviews, then choose Compare." />
    );
  }

  if (error) {
    return (
      <Frame>
        <ErrorStateCard
          title="Couldn't load those interviews"
          description={error}
          onRetry={() => {
            setError(null);
            setAttempt((count) => count + 1);
          }}
        />
      </Frame>
    );
  }

  if (!pair) {
    return (
      <Frame>
        <LoadingRegion className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <Skeleton className="h-64 rounded-xl" />
          <Skeleton className="h-64 rounded-xl" />
        </LoadingRegion>
      </Frame>
    );
  }

  const [first, second] = pair;
  return (
    <Frame description="What changed between two attempts.">
      <ComparisonTable first={first} second={second} />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <SessionColumn label="First" {...first} />
        <SessionColumn label="Second" {...second} />
      </div>
    </Frame>
  );
}
