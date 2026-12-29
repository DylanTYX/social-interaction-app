import type { aggregateCoverage } from "@/modules/assessment/domain/competencies";
import { PageSection } from "@/shared/components/page-section";

/** The competencies no interview has asked about yet. */
export function UntouchedTopicsCard({
  coverage,
}: {
  coverage: ReturnType<typeof aggregateCoverage>;
}) {
  const untouched = coverage.filter(({ sessions }) => sessions === 0);
  if (untouched.length === 0) return null;

  return (
    <PageSection
      title="Not asked about yet"
      description="Interviewers often ask about these too, and none of your practice interviews have."
    >
      <ul className="grid gap-x-8 gap-y-3 text-sm sm:grid-cols-2">
        {untouched.map(({ competency }) => (
          <li key={competency.id}>
            <p className="font-medium text-foreground">{competency.label}</p>
            <p className="text-muted-foreground">{competency.summary}</p>
          </li>
        ))}
      </ul>
    </PageSection>
  );
}
