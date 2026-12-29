"use client";

import {
  DIAL_KEYS,
  DIAL_LEVEL_LABELS,
  DIAL_LEVELS,
  DIALS,
  type InterviewerDials,
} from "@/modules/personas/domain/dials";
import {
  SAMPLE_ANSWER,
  sampleReply,
} from "@/modules/personas/domain/sample-reply";
import { SegmentedControl } from "@/shared/components/ui/segmented-control";

const LEVEL_OPTIONS = DIAL_LEVELS.map((level) => ({
  value: level,
  label: DIAL_LEVEL_LABELS[level],
}));

/** The four things that can be changed about how an interviewer behaves. */
export function DialControls({
  value,
  onChange,
}: {
  value: InterviewerDials;
  onChange: (patch: Partial<InterviewerDials>) => void;
}) {
  return (
    <div className="divide-y divide-border">
      {DIAL_KEYS.map((key) => {
        const { label, levels } = DIALS[key];
        return (
          <div
            key={key}
            className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
          >
            <div className="min-w-0">
              <p
                id={`dial-${key}`}
                className="text-sm font-medium text-foreground"
              >
                {label}
              </p>
              <p
                id={`dial-${key}-now`}
                className="mt-0.5 text-sm text-muted-foreground"
              >
                {levels[value[key]]}
              </p>
            </div>
            <SegmentedControl
              aria-labelledby={`dial-${key}`}
              aria-describedby={`dial-${key}-now`}
              options={LEVEL_OPTIONS}
              value={value[key]}
              onValueChange={(level) => onChange({ [key]: level })}
              className="shrink-0 sm:w-64"
            />
          </div>
        );
      })}
    </div>
  );
}

/** The same answer, and what this interviewer would say to it. */
export function SampleReply({ dials }: { dials: InterviewerDials }) {
  return (
    <div className="rounded-xl bg-navy p-5 text-sm leading-relaxed text-white">
      <p className="font-medium">How they would reply</p>
      <p className="mt-3 text-white/70">
        <span className="font-medium text-white/90">You:</span> &ldquo;
        {SAMPLE_ANSWER}&rdquo;
      </p>
      <p className="mt-2 text-base" aria-live="polite">
        <span className="font-medium">Them:</span> &ldquo;{sampleReply(dials)}
        &rdquo;
      </p>
    </div>
  );
}
