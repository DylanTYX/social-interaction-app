"use client";

import { Briefcase, Check, Globe, Mic } from "lucide-react";
import type { CSSProperties, ReactNode } from "react";

import { QUESTIONING_STYLE_META } from "@/modules/personas/domain/persona-engine";
import type { PersonaLibraryEntry } from "@/modules/personas/domain/persona-library";
import {
  describeVoiceBriefly,
  resolveVoiceForPersona,
} from "@/modules/personas/domain/persona-voice";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { ProgressBar } from "@/shared/components/progress-bar";
import { Badge } from "@/shared/components/ui/badge";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

import { PERSONA_DIALS } from "./dial-field";
import { PersonaSignature } from "./persona-signature";

const KIND_LABEL: Record<PersonaLibraryEntry["kind"], string> = {
  preset: "Preset",
  user: "Custom",
};

/** Card-width labels for the two long dial names. */
const DIAL_SHORT_LABEL: Partial<
  Record<(typeof PERSONA_DIALS)[number]["key"], string>
> = {
  probingDepth: "Probing",
  unpredictability: "Curveballs",
};

/** A saved interviewer. Give it `onSelect` to make the whole card a button. */
export function PersonaCard({
  entry,
  selected = false,
  onSelect,
  menu,
  className,
  style,
}: {
  entry: PersonaLibraryEntry;
  selected?: boolean;
  onSelect?: () => void;
  /** Rendered top-right, outside the click target. */
  menu?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  const { config } = entry;
  const interactive = Boolean(onSelect);

  return (
    <Card
      role={interactive ? "button" : undefined}
      tabIndex={interactive ? 0 : undefined}
      aria-pressed={interactive && selected ? true : undefined}
      aria-label={interactive ? config.name : undefined}
      onClick={onSelect}
      onKeyDown={
        interactive
          ? (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                onSelect?.();
              }
            }
          : undefined
      }
      className={cn(
        "group relative transition-[transform,box-shadow,border-color] duration-200 ease-soft",
        interactive &&
          "cursor-pointer hover:-translate-y-0.5 hover:shadow-soft-md motion-reduce:hover:translate-y-0 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary-muted",
        selected && "border-primary-border bg-primary-subtle",
        className,
      )}
      style={style}
    >
      {menu && <div className="absolute right-2 top-2">{menu}</div>}
      <CardHeader>
        <div className="flex items-start gap-4 pr-8">
          <div className="relative shrink-0">
            <InitialsAvatar name={config.name} size="lg" shape="square" />
            {selected && (
              <span
                className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-primary ring-2 ring-white"
                aria-hidden
              >
                <Check className="h-3 w-3 text-white" />
              </span>
            )}
          </div>
          <div className="min-w-0 flex-1">
            <CardTitle className="truncate text-lg">
              {config.name}
              {selected && <span className="sr-only"> (selected)</span>}
            </CardTitle>
            <p className="mt-0.5 truncate text-sm text-muted-foreground">
              {config.seniority}
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              <Badge className="bg-primary-subtle text-primary hover:bg-primary-subtle">
                {
                  QUESTIONING_STYLE_META[
                    config.questioningStyle ?? "conversational"
                  ].label
                }
              </Badge>
              <Badge variant="outline">{KIND_LABEL[entry.kind]}</Badge>
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="space-y-1.5 text-sm text-foreground/80">
          <div className="flex items-center gap-2">
            <Globe className="h-4 w-4 shrink-0 text-muted-foreground/70" />
            <span className="truncate">
              {config.nationality} · {config.industry}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Briefcase className="h-4 w-4 shrink-0 text-muted-foreground/70" />
            <span className="truncate capitalize">
              {config.communicationStyle} · {config.yearsExperience} yrs
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Mic className="h-4 w-4 shrink-0 text-muted-foreground/70" />
            <span className="truncate">
              {describeVoiceBriefly(
                resolveVoiceForPersona({
                  nationality: config.nationality,
                  voiceGender: config.voiceGender,
                }),
                config.nationality,
                config.voiceGender,
              )}
            </span>
          </div>
        </div>

        <PersonaSignature config={config} />

        {(config.personalityTraits.length > 0 ||
          config.boundaries.length > 0) && (
          <div className="space-y-1">
            {config.personalityTraits.length > 0 && (
              <p className="text-xs leading-5 text-muted-foreground">
                <span className="font-medium text-foreground">Traits:</span>{" "}
                {config.personalityTraits.slice(0, 3).join(", ")}
              </p>
            )}
            {config.boundaries.length > 0 && (
              <p className="text-xs leading-5 text-muted-foreground">
                <span className="font-medium text-foreground">Dislikes:</span>{" "}
                {config.boundaries.slice(0, 3).join(", ")}
              </p>
            )}
          </div>
        )}

        <dl className="grid grid-cols-1 gap-x-4 gap-y-2 border-t border-border pt-3 text-xs sm:grid-cols-2">
          {PERSONA_DIALS.map((dial) => {
            const value = config[dial.key] ?? 5;
            return (
              <div
                key={dial.key}
                className="grid grid-cols-[minmax(0,1fr)_44px_16px] items-center gap-2"
              >
                <dt className="truncate text-muted-foreground">
                  {DIAL_SHORT_LABEL[dial.key] ?? dial.label}
                </dt>
                <dd>
                  <ProgressBar
                    className="h-1.5"
                    percent={Math.max(0, Math.min(10, value)) * 10}
                  />
                </dd>
                <dd className="text-right font-semibold text-foreground tabular-nums">
                  {value}
                </dd>
              </div>
            );
          })}
        </dl>
      </CardContent>
    </Card>
  );
}
