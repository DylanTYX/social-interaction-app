"use client";

import {
  COMMUNICATION_STYLE_META,
  COMMUNICATION_STYLES,
  type CommunicationStyle,
  isQuestioningStyle,
  type PersonaConfig,
  type PersonaVoiceGender,
  QUESTIONING_STYLE_META,
  QUESTIONING_STYLES,
} from "@/modules/personas/domain/persona-engine";
import {
  describeResolvedVoice,
  resolveVoiceForPersona,
} from "@/modules/personas/domain/persona-voice";
import { Field, FieldSection } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

import { DialField, PERSONA_DIALS } from "./dial-field";
import { PersonaSignature } from "./persona-signature";

const VOICE_GENDERS: Array<{ value: PersonaVoiceGender; label: string }> = [
  { value: "unspecified", label: "No preference" },
  { value: "female", label: "Female" },
  { value: "male", label: "Male" },
];

function splitList(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

/** Every field of an interviewer, in sections. */
export function PersonaConfigEditor({
  value,
  onChange,
}: {
  value: PersonaConfig;
  onChange: (patch: Partial<PersonaConfig>) => void;
}) {
  return (
    <div className="space-y-8">
      <FieldSection title="Identity">
        <Field label="Display name" htmlFor="persona-name">
          <Input
            id="persona-name"
            value={value.name}
            placeholder="e.g. Priya Sharma"
            onChange={(event) => onChange({ name: event.target.value })}
          />
        </Field>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field label="Nationality" htmlFor="persona-nationality">
            <Input
              id="persona-nationality"
              value={value.nationality}
              placeholder="e.g. Singaporean"
              onChange={(event) =>
                onChange({ nationality: event.target.value })
              }
            />
          </Field>
          <Field
            label="Voice"
            htmlFor="persona-voice"
            hint={describeResolvedVoice(
              resolveVoiceForPersona({
                nationality: value.nationality,
                voiceGender: value.voiceGender,
              }),
              value.name,
              value.nationality,
            )}
          >
            <Select
              value={value.voiceGender ?? "unspecified"}
              onValueChange={(next) =>
                onChange({ voiceGender: next as PersonaVoiceGender })
              }
            >
              <SelectTrigger id="persona-voice" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {VOICE_GENDERS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field label="Industry" htmlFor="persona-industry">
            <Input
              id="persona-industry"
              value={value.industry}
              placeholder="e.g. Fintech"
              onChange={(event) => onChange({ industry: event.target.value })}
            />
          </Field>
          <Field label="Seniority" htmlFor="persona-seniority">
            <Input
              id="persona-seniority"
              value={value.seniority}
              placeholder="e.g. Engineering Manager"
              onChange={(event) => onChange({ seniority: event.target.value })}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field label="Years of experience" htmlFor="persona-years">
            <Input
              id="persona-years"
              type="number"
              min={0}
              max={50}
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
          <Field
            label="Communication style"
            htmlFor="persona-communication"
            hint={
              COMMUNICATION_STYLE_META[value.communicationStyle].description
            }
          >
            <Select
              value={value.communicationStyle}
              onValueChange={(next) =>
                onChange({ communicationStyle: next as CommunicationStyle })
              }
            >
              <SelectTrigger id="persona-communication" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {COMMUNICATION_STYLES.map((style) => (
                  <SelectItem key={style} value={style}>
                    {COMMUNICATION_STYLE_META[style].label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        </div>
      </FieldSection>

      <FieldSection title="How they interview">
        <Field
          label="Questioning style"
          htmlFor="persona-questioning-style"
          hint={
            QUESTIONING_STYLE_META[value.questioningStyle ?? "conversational"]
              .blurb
          }
        >
          <Select
            value={value.questioningStyle ?? "conversational"}
            onValueChange={(next) =>
              onChange({
                questioningStyle: isQuestioningStyle(next)
                  ? next
                  : "conversational",
              })
            }
          >
            <SelectTrigger id="persona-questioning-style" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUESTIONING_STYLES.map((style) => (
                <SelectItem key={style} value={style}>
                  {QUESTIONING_STYLE_META[style].label} —{" "}
                  {QUESTIONING_STYLE_META[style].blurb}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>
      </FieldSection>

      <FieldSection title="Dials">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {PERSONA_DIALS.map((dial) => (
            <DialField
              key={dial.key}
              dial={dial.key}
              label={dial.label}
              value={value[dial.key] ?? 5}
              helper={dial.helper}
              onChange={(next) =>
                onChange({ [dial.key]: next } as Partial<PersonaConfig>)
              }
            />
          ))}
        </div>
        <PersonaSignature
          config={value}
          className="rounded-lg border border-border bg-muted/50 p-3"
        />
      </FieldSection>

      <FieldSection title="Character">
        <Field
          label="Personality traits"
          htmlFor="persona-traits"
          hint="Comma-separated. Shown on the card and read by the interviewer."
        >
          <Input
            id="persona-traits"
            value={value.personalityTraits.join(", ")}
            placeholder="e.g. analytical, impatient, precise"
            onChange={(event) =>
              onChange({ personalityTraits: splitList(event.target.value) })
            }
          />
        </Field>
        <Field
          label="Dislikes"
          htmlFor="persona-boundaries"
          hint="What they push back on hard. Comma-separated."
        >
          <Input
            id="persona-boundaries"
            value={value.boundaries.join(", ")}
            placeholder="e.g. vague answers, buzzwords"
            onChange={(event) =>
              onChange({ boundaries: splitList(event.target.value) })
            }
          />
        </Field>
        <Field
          label="Interest areas"
          htmlFor="persona-interests"
          hint="Where they like to dig in. Comma-separated."
        >
          <Input
            id="persona-interests"
            value={value.interestAreas.join(", ")}
            placeholder="e.g. system design, incident response"
            onChange={(event) =>
              onChange({ interestAreas: splitList(event.target.value) })
            }
          />
        </Field>
      </FieldSection>
    </div>
  );
}
