import { PANEL_LABEL } from "@/shared/components/page-header";

const NOT_TRACKED = [
  {
    title: "Quick drills",
    body: "Drill answers are coached as you go but not saved, so they are not counted here.",
  },
  {
    title: "Comparisons across round types",
    body: "Behavioural and technical scores use different rubrics, so they are never compared.",
  },
  {
    title: "Interviewer difficulty",
    body: "Supportive interviewers ask easier questions. Scores are not adjusted for who asked.",
  },
];

/** What the page leaves out, said rather than implied. */
export function NotTrackedSection() {
  return (
    <section
      className="border-t border-border pt-6"
      aria-labelledby="not-tracked-heading"
    >
      <h2 id="not-tracked-heading" className={PANEL_LABEL}>
        Not tracked here
      </h2>
      <ul className="mt-3 grid grid-cols-1 gap-x-8 gap-y-4 text-sm text-muted-foreground md:grid-cols-3">
        {NOT_TRACKED.map((item) => (
          <li key={item.title}>
            <p className="font-medium text-foreground">{item.title}</p>
            <p className="mt-1 text-pretty">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
