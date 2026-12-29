"use client";

import { ChevronDown } from "lucide-react";

import { DIAL_LEVELS, type DialLevel } from "@/modules/personas/domain/dials";
import type {
  PersonaConfig,
  PersonaVoiceGender,
} from "@/modules/personas/domain/persona-engine";
import {
  describeResolvedVoice,
  resolveVoiceForPersona,
} from "@/modules/personas/domain/persona-voice";
import { Button } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { SegmentedControl } from "@/shared/components/ui/segmented-control";

import { DialControls, SampleReply } from "./dial-controls";

const VOICE_OPTIONS: Array<{ value: PersonaVoiceGender; label: string }> = [
  { value: "unspecified", label: "Any" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];

const SPEED_LABELS: Record<DialLevel, string> = {
  low: "Slow",
  medium: "Normal",
  high: "Fast",
};

const TEXT_FIELDS = [
  { key: "name", label: "Name", placeholder: "Priya Sharma" },
  { key: "seniority", label: "Job title", placeholder: "Engineering Manager" },
  { key: "industry", label: "Industry", placeholder: "Fintech" },
  { key: "nationality", label: "Nationality", placeholder: "Singaporean" },
] as const;

const LIST_FIELDS = [
  {
    key: "personalityTraits",
    label: "Personality",
    placeholder: "analytical, precise",
  },
  {
    key: "boundaries",
    label: "What they dislike in an answer",
    placeholder: "vague claims, buzzwords",
  },
  {
    key: "interestAreas",
    label: "What they like to ask about",
    placeholder: "incident response, teamwork",
  },
] as const;

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Everything about an interviewer, with the parts few people need closed. */
export function PersonaConfigEditor({
  value,
  onChange,
}: {
  value: PersonaConfig;
  onChange: (patch: Partial<PersonaConfig>) => void;
}) {
  return (
    <div className="space-y-8">
      <div className="grid gap-5 sm:grid-cols-2">
        {TEXT_FIELDS.map(({ key, label, placeholder }) => (
          <Field key={key} label={label} htmlFor={`persona-${key}`}>
            <Input
              id={`persona-${key}`}
              value={value[key]}
              placeholder={`e.g. ${placeholder}`}
              onChange={(event) => onChange({ [key]: event.target.value })}
            />
          </Field>
        ))}
      </div>

      <section className="space-y-5">
        <h3 className="font-display text-base font-semibold">
          How they interview
        </h3>
        <DialControls value={value} onChange={onChange} />
        <SampleReply dials={value} />
      </section>

      <Collapsible className="border-t border-border pt-4">
        <CollapsibleTrigger asChild>
          <Button
            type="button"
            variant="ghost"
            size="inline"
            className="group w-full justify-between hover:bg-transparent"
          >
            Voice and background
            <ChevronDown
              className="text-muted-foreground transition-transform group-data-[state=open]:rotate-180"
              aria-hidden
            />
          </Button>
        </CollapsibleTrigger>
        <CollapsibleContent className="space-y-6 pt-6">
          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              label={<span id="persona-voice">Voice</span>}
              hint={describeResolvedVoice(
                resolveVoiceForPersona(value),
                value.name,
                value.nationality,
              )}
            >
              <SegmentedControl
                aria-labelledby="persona-voice"
                options={VOICE_OPTIONS}
                value={value.voiceGender ?? "unspecified"}
                onValueChange={(voiceGender) => onChange({ voiceGender })}
              />
            </Field>
            <Field label={<span id="persona-speed">Speaking speed</span>}>
              <SegmentedControl
                aria-labelledby="persona-speed"
                options={DIAL_LEVELS.map((level) => ({
                  value: level,
                  label: SPEED_LABELS[level],
                }))}
                value={value.speakingSpeed ?? "medium"}
                onValueChange={(speakingSpeed) => onChange({ speakingSpeed })}
              />
            </Field>
          </div>
          <Field label="Years of experience" htmlFor="persona-years">
            <Input
              id="persona-years"
              type="number"
              min={0}
              max={50}
              className="w-28"
              value={value.yearsExperience}
              onChange={(event) =>
                onChange({
                  yearsExperience: Math.max(
                    0,
                    Math.min(50, Number(event.target.value) || 0),
                  ),
                })
              }
            />
          </Field>
          {LIST_FIELDS.map(({ key, label, placeholder }) => (
            <Field
              key={key}
              label={label}
              htmlFor={`persona-${key}`}
              hint="Separate with commas."
            >
              <Input
                id={`persona-${key}`}
                defaultValue={value[key].join(", ")}
                placeholder={`e.g. ${placeholder}`}
                onChange={(event) =>
                  onChange({ [key]: splitList(event.target.value) })
                }
              />
            </Field>
          ))}
        </CollapsibleContent>
      </Collapsible>
    </div>
  );
}
