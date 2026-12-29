import { useSyncExternalStore } from "react";

import { type DrillQuestion, getCategoryMeta } from "@/modules/question-bank";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { CONTENT_ENTER } from "@/shared/lib/motion";
import { cn } from "@/shared/lib/utils";

const subscribeToNothing = () => () => {};

/** False while the server render is being hydrated, true from then on. */
function useHydrated(): boolean {
  return useSyncExternalStore(
    subscribeToNothing,
    () => true,
    () => false,
  );
}

/** The question being drilled. */
export function DrillQuestionPrompt({
  question,
  showTopic,
}: {
  question: DrillQuestion;
  showTopic: boolean;
}) {
  // The question is drawn at random, so the server's pick is never shown: it
  // would not match the browser's.
  if (!useHydrated()) {
    return (
      <div className="space-y-2" aria-hidden>
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-8 w-full max-w-4xl" />
        <Skeleton className="h-4 w-64 max-w-full" />
      </div>
    );
  }

  const { label, blurb } = getCategoryMeta(question.category);
  return (
    // Keyed, so a new question is seen to replace the last one.
    <div key={question.id} className={cn("space-y-2", CONTENT_ENTER)}>
      {showTopic && <p className={PANEL_LABEL}>{label}</p>}
      <h2 className="font-display text-2xl leading-snug font-semibold tracking-tight text-pretty text-foreground">
        {question.prompt}
      </h2>
      <p className="text-sm text-muted-foreground">{blurb}</p>
    </div>
  );
}
