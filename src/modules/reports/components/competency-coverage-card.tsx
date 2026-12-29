import { Check, Circle } from "lucide-react";

import {
  COMPETENCIES,
  type CompetencyCoverage,
  coveragePercent,
} from "@/modules/assessment/domain/competencies";
import { ProgressBar } from "@/shared/components/progress-bar";
import { SectionCard } from "@/shared/components/section-card";
import { cn } from "@/shared/lib/utils";

/** Which competencies this interview actually explored. */
export function CompetencyCoverageCard({
  coverage,
}: {
  coverage: CompetencyCoverage;
}) {
  const total = COMPETENCIES.length;
  const coveredCount = Object.keys(coverage.covered).length;

  // Older sessions recorded no coverage, which is not the same as missing it all.
  if (coveredCount === 0) return null;

  const percent = coveragePercent(coverage);

  return (
    <SectionCard
      title="Competency coverage"
      description={`${coveredCount} of ${total} competencies were explored in this interview. The untouched ones are what to practise next.`}
      contentClassName="space-y-4"
    >
      <div>
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Explored</span>
          <span className="font-semibold tabular-nums text-foreground">
            {percent}%
          </span>
        </div>
        <ProgressBar
          percent={Math.max(2, percent)}
          className="mt-1.5"
          role="img"
          aria-label={`${coveredCount} of ${total} competencies explored`}
        />
      </div>

      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
        {COMPETENCIES.map((competency) => {
          const isCovered = competency.id in coverage.covered;
          return (
            <li
              key={competency.id}
              className={cn(
                "flex items-start gap-2 text-sm",
                isCovered ? "text-foreground" : "text-muted-foreground",
              )}
              title={competency.summary}
            >
              {isCovered ? (
                <Check
                  className="mt-0.5 h-4 w-4 shrink-0 text-success"
                  aria-hidden="true"
                />
              ) : (
                <Circle
                  className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground/70"
                  aria-hidden="true"
                />
              )}
              <span>
                {competency.label}
                <span className="sr-only">
                  {isCovered ? " — explored" : " — not explored"}
                </span>
              </span>
            </li>
          );
        })}
      </ul>
    </SectionCard>
  );
}
