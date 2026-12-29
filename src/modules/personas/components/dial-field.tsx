"use client";

import { HelpCircle } from "lucide-react";

import {
  describeDial,
  type PersonaDialKey,
} from "@/modules/personas/domain/persona-dials";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { Label } from "@/shared/components/ui/label";
import { Slider } from "@/shared/components/ui/slider";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";

/** One persona dial: a 1-10 range, with a tooltip on what it changes. */
export function DialField({
  dial,
  label,
  value,
  helper,
  onChange,
}: {
  dial: PersonaDialKey;
  label: string;
  value: number;
  helper: string;
  onChange: (next: number) => void;
}) {
  const band = describeDial(dial, value);
  const id = `dial-${label.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5">
          <Label id={`${id}-label`}>{label}</Label>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                type="button"
                variant="ghost"
                size="inline"
                aria-label={`What does ${label.toLowerCase()} do?`}
                className="text-muted-foreground/70 hover:bg-transparent hover:text-muted-foreground"
              >
                <HelpCircle className="size-3.5" />
              </Button>
            </TooltipTrigger>
            <TooltipContent className="max-w-56">{helper}</TooltipContent>
          </Tooltip>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-muted-foreground">{band.label}</span>
          <Badge variant="secondary" className="tabular-nums">
            {value}/10
          </Badge>
        </div>
      </div>
      <Slider
        className="h-4"
        min={1}
        max={10}
        value={[value]}
        onValueChange={([next]) => onChange(next)}
        thumbProps={{
          "aria-labelledby": `${id}-label`,
          "aria-valuetext": `${value} out of 10, ${band.label}`,
          "aria-describedby": `${id}-help`,
        }}
      />
      <span id={`${id}-help`} className="sr-only">
        {helper} Currently {value} out of 10, {band.label.toLowerCase()}.
      </span>
    </div>
  );
}

/** The six dials, in the order they are shown. */
export const PERSONA_DIALS = [
  {
    key: "strictness",
    label: "Strictness",
    helper: "Higher means more demanding and less forgiving.",
  },
  {
    key: "warmth",
    label: "Warmth",
    helper: "Higher means more encouraging and supportive.",
  },
  {
    key: "pace",
    label: "Pace",
    helper: "Higher means faster, less breathing room between questions.",
  },
  {
    key: "pushback",
    label: "Pushback",
    helper:
      "Higher means more skepticism — challenges claims and probes for evidence.",
  },
  {
    key: "probingDepth",
    label: "Probing depth",
    helper:
      "Higher means every vague claim — 'helped with', 'we decided' — gets a follow-up.",
  },
  {
    key: "unpredictability",
    label: "Unpredictability",
    helper:
      "Higher means more curveballs — topic pivots and what-if twists on your own scenario.",
  },
] as const;
