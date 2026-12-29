"use client";

import { ChevronRight } from "lucide-react";

import type { SuggestedAnswerResult } from "@/modules/coaching/domain/coach-contract";
import { PANEL_LABEL } from "@/shared/components/page-header";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

const BODY = "whitespace-pre-line text-sm leading-relaxed";
const LABEL = cn("flex items-center gap-1.5", PANEL_LABEL);

/** Two columns once the container, not the viewport, is wide. */
const SPLIT = "grid @3xl/coaching:grid-cols-2";

/** The answer beside its rewrite, or the rewrite alone. */
function Diff({
  originalAnswer,
  rewrite,
}: {
  originalAnswer?: string;
  rewrite: string;
}) {
  return (
    <div className="overflow-hidden rounded-xl border border-border">
      <div className={SPLIT}>
        {originalAnswer && (
          <div className="p-4">
            <h3 className={LABEL}>Your answer</h3>
            <p className={cn(BODY, "mt-2 text-muted-foreground")}>
              {originalAnswer}
            </p>
          </div>
        )}
        <div
          className={cn(
            "bg-muted/50 p-4",
            originalAnswer &&
              "border-t border-border @3xl/coaching:border-l @3xl/coaching:border-t-0",
          )}
        >
          <h3 className={cn(LABEL, "text-foreground/80")}>
            A stronger version
          </h3>
          <p className="mt-1 text-xs text-muted-foreground">
            Built from what you said. Check that every detail is true before you
            use it.
          </p>
          <p className={cn(BODY, "mt-2 text-foreground/80")}>{rewrite}</p>
        </div>
      </div>
    </div>
  );
}

/** The suggested answer, collapsed. */
function Exemplar({ text }: { text: string }) {
  return (
    <Collapsible className="rounded-xl border border-border bg-card">
      <CollapsibleTrigger
        className={cn(
          LABEL,
          "group/exemplar w-full cursor-pointer rounded-xl px-4 py-3 text-left text-foreground/80",
          "outline-none focus-visible:ring-[3px] focus-visible:ring-primary-muted",
        )}
      >
        See a full example answer
        <ChevronRight className="ml-auto h-4 w-4 transition-transform group-data-[state=open]/exemplar:rotate-90 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsibleContent className="border-t border-border px-4 pb-4 pt-3">
        <p className="text-xs text-muted-foreground">
          An invented example, so the details are not yours to use. Copy how it
          is built, not what it says.
        </p>
        <p className={cn(BODY, "mt-2 text-foreground/80")}>{text}</p>
      </CollapsibleContent>
    </Collapsible>
  );
}

/** The coach's rewrite, tips and example answer. */
export function CoachingResult({
  result,
  originalAnswer,
}: {
  result: SuggestedAnswerResult;
  /** The answer that produced `result`; omit it where it is already shown. */
  originalAnswer?: string;
}) {
  const original = originalAnswer?.trim() ? originalAnswer : undefined;

  return (
    <div className="@container/coaching">
      <div className={cn("space-y-5", CONTENT_ENTER)}>
        {result.rewrite && (
          <Diff originalAnswer={original} rewrite={result.rewrite} />
        )}

        {result.tips.length > 0 && (
          <section>
            <h3 className={LABEL}>What to improve</h3>
            <ol
              className={cn(
                SPLIT,
                "mt-3 list-decimal gap-x-8 gap-y-2.5 pl-5 marker:text-muted-foreground/70",
              )}
            >
              {result.tips.map((tip, index) => (
                <li
                  key={index}
                  className="pl-1 text-sm leading-relaxed text-foreground/80"
                >
                  {tip}
                </li>
              ))}
            </ol>
          </section>
        )}

        {result.suggestedAnswer && <Exemplar text={result.suggestedAnswer} />}
      </div>
    </div>
  );
}

export function CoachingResultSkeleton() {
  return (
    <div className="@container/coaching">
      <div className="space-y-5">
        <div className="overflow-hidden rounded-xl border border-border">
          <div className={SPLIT}>
            <div className="p-4">
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="mt-3 h-28" />
            </div>
            <div className="border-t border-border bg-muted/50 p-4 @3xl/coaching:border-t-0 @3xl/coaching:border-l">
              <Skeleton className="h-3.5 w-36" />
              <Skeleton className="mt-1.5 h-3 w-52" />
              <Skeleton className="mt-3 h-28" />
            </div>
          </div>
        </div>

        <section>
          <Skeleton className="h-3.5 w-32" />
          <div className={cn(SPLIT, "mt-3 gap-x-8 gap-y-2.5")}>
            <Skeleton className="h-5" />
            <Skeleton className="h-5" />
            <Skeleton className="h-5" />
            <Skeleton className="h-5" />
          </div>
        </section>

        <div className="rounded-xl border border-border bg-card px-4 py-3">
          <Skeleton className="h-3.5 w-44" />
        </div>
      </div>
    </div>
  );
}
