"use client";

import { Check, X } from "lucide-react";
import { useState } from "react";

import { rubricFor } from "@/modules/assessment/domain/rubrics";
import { ROUND_GUIDES } from "@/modules/onboarding/domain/round-guides";
import type { InterviewRoundType } from "@/modules/rounds/domain/interview-rounds";
import { ROUND_TYPE_SPECS } from "@/modules/rounds/domain/round-types";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Card } from "@/shared/components/ui/card";
import { UnderlineToggle } from "@/shared/components/underline-toggle";
import { cn } from "@/shared/lib/utils";

const ROUND_OPTIONS = (
  Object.keys(ROUND_TYPE_SPECS) as InterviewRoundType[]
).map((value) => ({ value, label: ROUND_TYPE_SPECS[value].label }));

/** What a strong answer looks like, one round type at a time. */
export function RoundGuides() {
  const [active, setActive] = useState<InterviewRoundType>("behavioral");
  const spec = ROUND_TYPE_SPECS[active];
  const guide = ROUND_GUIDES[active];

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
          <p className="font-display text-lg font-semibold tracking-tight text-balance text-foreground">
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

        <div className="border-t border-border px-5 py-4">
          <p className={PANEL_LABEL}>How each answer is marked</p>
          <p className="mt-1 text-sm text-muted-foreground">
            Every part is marked from 1 to 5. Your score is their average.
          </p>
          <dl className="mt-3 divide-y divide-border">
            {rubricFor(active).map(({ key, label, anchors }) => (
              <div
                key={key}
                className="grid gap-x-6 gap-y-1 py-3 text-sm sm:grid-cols-[10rem_1fr_1fr]"
              >
                <dt className="font-medium text-foreground">{label}</dt>
                <dd className="text-muted-foreground">
                  <span className="font-medium text-foreground">1</span>{" "}
                  {anchors[0]}
                </dd>
                <dd className="text-muted-foreground">
                  <span className="font-medium text-foreground">5</span>{" "}
                  {anchors[4]}
                </dd>
              </div>
            ))}
          </dl>
        </div>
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
