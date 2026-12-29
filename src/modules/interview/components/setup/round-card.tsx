"use client";

import { MoreHorizontal } from "lucide-react";

import { describeRoundLength } from "@/modules/interview/domain/interview-progress";
import { selectRoundPlaybook } from "@/modules/interview/domain/interviewer-playbooks";
import type { PersonaLibraryEntry } from "@/modules/personas/domain/persona-library";
import { exampleQuestionForRoundType } from "@/modules/question-bank";
import { RoundTag } from "@/modules/rounds/components/round-tag";
import {
  applyRoundType,
  type InterviewRoundConfig,
  type InterviewRoundType,
  resolveAnswerFormat,
  ROUND_TYPE_LABELS,
} from "@/modules/rounds/domain/interview-rounds";
import {
  rubricCriteria,
  supportsCodeEditor,
} from "@/modules/rounds/domain/round-types";
import { PANEL_LABEL } from "@/shared/components/page-header";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  Card,
  CardAction,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { Field } from "@/shared/components/ui/field";
import { Input } from "@/shared/components/ui/input";
import { Label } from "@/shared/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Slider } from "@/shared/components/ui/slider";
import { Switch } from "@/shared/components/ui/switch";

import { DetailsSection } from "./details-section";

/** The settings of one round. */
export function RoundCard({
  round,
  index,
  total,
  personaLibrary,
  onChange,
  onRemove,
}: {
  round: InterviewRoundConfig;
  index: number;
  total: number;
  personaLibrary: PersonaLibraryEntry[];
  onChange: (patch: Partial<InterviewRoundConfig>) => void;
  onRemove: (() => void) | null;
}) {
  const isLoop = total > 1;
  const idFor = (field: string) => `round-${round.id}-${field}`;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex flex-wrap items-center gap-2.5 text-lg">
          {isLoop ? `Round ${index + 1} of ${total}` : "Your round"}
          <RoundTag type={round.type} />
        </CardTitle>
        {onRemove && (
          <CardAction>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  aria-label={`Actions for round ${index + 1}`}
                >
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end">
                <DropdownMenuItem variant="destructive" onSelect={onRemove}>
                  Remove round
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </CardAction>
        )}
      </CardHeader>

      <CardContent className="space-y-6">
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field
            label="Type"
            htmlFor={idFor("type")}
            hint={
              <div className="flex flex-wrap gap-1.5">
                {rubricCriteria(round.type).map((criterion) => (
                  <Badge
                    key={criterion}
                    variant="secondary"
                    className="font-normal"
                  >
                    {criterion}
                  </Badge>
                ))}
              </div>
            }
          >
            <Select
              value={round.type}
              onValueChange={(next) =>
                onChange(applyRoundType(round, next as InterviewRoundType))
              }
            >
              <SelectTrigger id={idFor("type")} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {Object.entries(ROUND_TYPE_LABELS).map(([type, label]) => (
                  <SelectItem key={type} value={type}>
                    {label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>

          <Field
            label={<span id={idFor("length")}>Length</span>}
            aside={
              <span className="text-xs text-muted-foreground tabular-nums">
                {describeRoundLength(round.durationMinutes, round.type)}
              </span>
            }
          >
            <Slider
              className="h-9"
              min={5}
              max={90}
              step={5}
              value={[round.durationMinutes]}
              onValueChange={([minutes]) =>
                onChange({ durationMinutes: minutes })
              }
              thumbProps={{ "aria-labelledby": idFor("length") }}
            />
          </Field>
        </div>

        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          <Field label="Focus" htmlFor={idFor("focus")}>
            <Input
              id={idFor("focus")}
              value={round.focus}
              onChange={(event) => onChange({ focus: event.target.value })}
              placeholder="What this round should dig into"
            />
          </Field>
          <Field label="Title" htmlFor={idFor("title")}>
            <Input
              id={idFor("title")}
              value={round.title}
              onChange={(event) => onChange({ title: event.target.value })}
            />
          </Field>
        </div>

        {isLoop && (
          <Field label="Asked by" htmlFor={idFor("persona")}>
            <Select
              value={round.personaLibraryId ?? "default"}
              onValueChange={(next) =>
                onChange({
                  personaLibraryId: next === "default" ? undefined : next,
                })
              }
            >
              <SelectTrigger id={idFor("persona")} className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="default">Same as default</SelectItem>
                {personaLibrary.map((entry) => (
                  <SelectItem key={entry.id} value={entry.id}>
                    {entry.config.name} · {entry.config.seniority}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {supportsCodeEditor(round.type) && (
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border p-3">
            <div>
              <Label htmlFor={idFor("code")}>Answer in a code editor</Label>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {round.practiceMode === "voice"
                  ? "You still speak; the editor is there for the code."
                  : "Technical answers open in the editor."}
              </p>
            </div>
            <Switch
              id={idFor("code")}
              checked={resolveAnswerFormat(round) === "code"}
              onCheckedChange={(checked) =>
                onChange({ answerFormat: checked ? "code" : "prose" })
              }
            />
          </div>
        )}

        <RoundPreview type={round.type} index={index} />
      </CardContent>
    </Card>
  );
}

/** An example question, and the instructions this round's interviewer follows. */
function RoundPreview({
  type,
  index,
}: {
  type: InterviewRoundType;
  index: number;
}) {
  // Picked by position, so each round in a loop shows a different example.
  const example = exampleQuestionForRoundType(type, index);
  const playbook = selectRoundPlaybook(type);
  if (!example && !playbook) return null;

  return (
    <DetailsSection title="What this round is like">
      <div className="mt-2 space-y-4">
        {example && (
          <div className="space-y-1">
            <p className={PANEL_LABEL}>A question it might ask</p>
            <p className="text-sm leading-6 text-foreground">
              &ldquo;{example}&rdquo;
            </p>
          </div>
        )}
        {playbook && (
          <div className="space-y-1">
            <p className={PANEL_LABEL}>How the interviewer runs it</p>
            <p className="text-sm leading-6 text-muted-foreground">
              {playbook.content}
            </p>
          </div>
        )}
      </div>
    </DetailsSection>
  );
}
