import { ArrowRight } from "lucide-react";
import Link from "next/link";

import { aggregateCoverage } from "@/modules/assessment/domain/competencies";
import type { getSuggestedNextSession } from "@/modules/progress/domain/recommendations";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { SectionCard } from "@/shared/components/section-card";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";

type Suggestion = ReturnType<typeof getSuggestedNextSession>;

function actionLabel(suggestion: Suggestion): string {
  if (suggestion?.id === "resume") return "Resume interview";
  if (suggestion?.id === "weakest-scenario") return "Open last attempt";
  return "Start interview";
}

/** The suggested next session, and the competencies no interview has covered. */
export function NextPracticeCard({
  suggestion,
  coverage,
}: {
  suggestion: Suggestion;
  coverage: ReturnType<typeof aggregateCoverage>;
}) {
  const notAskedYet = coverage.filter((entry) => entry.sessions === 0);

  return (
    <SectionCard
      className="border-primary-border bg-primary-subtle"
      title="What to practise next"
      description={
        suggestion?.reason ?? "Set up a round, pick an interviewer, and go."
      }
      action={
        <Button asChild>
          <Link href={suggestion?.href ?? "/simulate/setup"}>
            {actionLabel(suggestion)}
            <ArrowRight />
          </Link>
        </Button>
      }
      contentClassName="space-y-5"
    >
      <div>
        <p className="font-medium text-foreground">
          {suggestion?.title ?? "Start a practice interview"}
        </p>
        {suggestion?.description && (
          <p className="mt-1 max-w-3xl text-sm text-muted-foreground">
            {suggestion.description}
          </p>
        )}
      </div>
      {notAskedYet.length > 0 && (
        <div className="border-t border-primary-border pt-4">
          <h3 className={PANEL_LABEL}>
            Not asked about yet · {notAskedYet.length} of {coverage.length}
          </h3>
          <ul className="mt-2.5 flex flex-wrap gap-2">
            {notAskedYet.map(({ competency }) => (
              <li key={competency.id}>
                <Badge
                  variant="warning"
                  className="h-6"
                  title={competency.summary}
                >
                  {competency.label}
                </Badge>
              </li>
            ))}
          </ul>
          <p className="mt-2.5 text-xs text-muted-foreground">
            No interview so far has asked about these. Being asked about a
            competency says nothing about how well you answered it.
          </p>
        </div>
      )}
    </SectionCard>
  );
}
