"use client";

import type { CSSProperties, ReactNode } from "react";

import {
  DIAL_KEYS,
  DIAL_LEVEL_LABELS,
  DIALS,
} from "@/modules/personas/domain/dials";
import type { PersonaLibraryEntry } from "@/modules/personas/domain/persona-library";
import { Card } from "@/shared/components/ui/card";
import { cn } from "@/shared/lib/utils";

import { PersonaSummary } from "./persona-summary";

/** A saved interviewer in the library. */
export function PersonaCard({
  entry: { config, kind },
  onOpen,
  menu,
  className,
  style,
}: {
  entry: PersonaLibraryEntry;
  onOpen: () => void;
  /** Rendered top-right, outside the click target. */
  menu?: ReactNode;
  className?: string;
  style?: CSSProperties;
}) {
  return (
    <Card
      className={cn(
        "group relative gap-4 p-5 transition-colors duration-150 hover:border-primary/40",
        className,
      )}
      style={style}
    >
      <button
        type="button"
        onClick={onOpen}
        aria-label={`Edit ${config.name}`}
        // Covers the card, so all of it can be clicked.
        className="absolute inset-0 rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <div className="absolute top-3 right-3">{menu}</div>
      <PersonaSummary config={config} className="pr-8" />
      <p className="text-sm text-muted-foreground">
        {config.seniority}, {config.industry}
        {kind === "user" && " · Yours"}
      </p>
      <dl className="grid grid-cols-2 gap-x-5 gap-y-2 border-t border-border pt-4 text-sm">
        {DIAL_KEYS.map((key) => (
          <div key={key} className="flex justify-between gap-2">
            <dt className="whitespace-nowrap text-muted-foreground">
              {DIALS[key].label}
            </dt>
            <dd className="font-medium text-foreground">
              {DIAL_LEVEL_LABELS[config[key]]}
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
}
