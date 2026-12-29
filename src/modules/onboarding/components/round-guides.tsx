"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import {
  STAR_ADVICE,
  STAR_KEYS,
  TECHNICAL_AREAS,
} from "@/modules/assessment/domain/report-insights";
import { ROUND_GUIDES } from "@/modules/onboarding/domain/round-guides";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import {
  ROUND_TYPE_SPECS,
  rubricCriteria,
} from "@/modules/rounds/domain/round-types";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Badge } from "@/shared/components/ui/badge";
import { Card } from "@/shared/components/ui/card";
import { UnderlineToggle } from "@/shared/components/underline-toggle";
import { capitalise } from "@/shared/lib/text";
import { cn } from "@/shared/lib/utils";

const ROUND_OPTIONS = (
  Object.keys(ROUND_TYPE_SPECS) as InterviewRoundType[]
).map((value) => ({ value, label: ROUND_TYPE_SPECS[value].label }));

/** The parts the report scores, with the advice it prints beside each. */
function reportBreakdown(
  type: InterviewRoundType,
): { title: string; rows: [string, string][] } | null {
  if (type === "behavioral") {
    return {
      title: "Each STAR part is scored",
      rows: STAR_KEYS.map(([part]) => [part, capitalise(STAR_ADVICE[part])]),
    };
  }
  if (type === "technical_swe") {
    return {
      title: "Each area is scored",
      rows: TECHNICAL_AREAS.map(([, label, advice]) => [
        label,
        capitalise(advice),
      ]),
    };
  }
  return null;
}

/** What a strong answer looks like, one round type at a time. */
export function RoundGuides() {
  const [active, setActive] = useState<InterviewRoundType>("behavioral");
  const spec = ROUND_TYPE_SPECS[active];
  const guide = ROUND_GUIDES[active];
  const breakdown = reportBreakdown(active);

  return (
    <div className="space-y-4">
      <UnderlineToggle
        aria-label="Round type"
        value={active}
        onValueChange={setActive}
        options={ROUND_OPTIONS}
      />

      <Card className="gap-0 py-0">
        <div className="border-b border-border px-5 py-4">
          <p className={PANEL_LABEL}>Scored on</p>
          <div className="mt-2 flex flex-wrap gap-1.5">
            {rubricCriteria(active).map((criterion) => (
              <Badge
                key={criterion}
                variant="secondary"
                className="h-6 font-normal"
              >
                {capitalise(criterion)}
              </Badge>
            ))}
          </div>
          <p className="mt-4 font-display text-lg font-semibold tracking-tight text-balance text-foreground">
            {guide.shape}
          </p>
          {spec.supports.codeEditor && (
            <p className="mt-1 text-sm text-muted-foreground">
              This round has a code editor. The interviewer reads your code; it
              is never run.
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 divide-y divide-border md:grid-cols-2 md:divide-x md:divide-y-0">
          <GuideList title="What scores well" items={guide.good} tone="good" />
          <GuideList
            title="What costs marks"
            items={guide.costly}
            tone="costly"
          />
        </div>

        {breakdown && (
          <div className="border-t border-border px-5 py-4">
            <p className={PANEL_LABEL}>{breakdown.title}</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Your report names the weakest one and prints the line beside it.
            </p>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">
              {breakdown.rows.map(([label, advice]) => (
                <div key={label} className="flex gap-3 text-sm">
                  <dt className="w-24 shrink-0 font-medium text-foreground">
                    {label}
                  </dt>
                  <dd className="text-muted-foreground">{advice}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </Card>
    </div>
  );
}

function GuideList({
  title,
  items,
  tone,
}: {
  title: string;
  items: string[];
  tone: "good" | "costly";
}) {
  const Icon = tone === "good" ? Check : X;
  return (
    <div className="px-5 py-4">
      <p className={PANEL_LABEL}>{title}</p>
      <ul className="mt-3 space-y-2.5">
        {items.map((item) => (
          <li key={item} className="flex gap-2.5 text-sm leading-relaxed">
            <Icon
              className={cn(
                "mt-1 h-3.5 w-3.5 shrink-0",
                tone === "good" ? "text-success" : "text-muted-foreground/70",
              )}
              aria-hidden
            />
            <span className="text-foreground/80">{item}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
