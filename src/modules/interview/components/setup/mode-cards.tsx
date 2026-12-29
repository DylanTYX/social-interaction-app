import { type LucideIcon, MessageSquare, Mic } from "lucide-react";

import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

import { RadioMark } from "./radio-mark";

interface ModeSpec {
  value: PracticeMode;
  title: string;
  description: string;
  detail: string;
  icon: LucideIcon;
  recommended?: boolean;
}

const MODES: ModeSpec[] = [
  {
    value: "voice",
    title: "Voice interview",
    description:
      "Speak your answers and hear the interviewer reply. Closest to the real thing.",
    detail:
      "Your microphone is checked when you start. Technical rounds still have a code editor for the code.",
    icon: Mic,
    recommended: true,
  },
  {
    value: "text",
    title: "Text interview",
    description:
      "Type your answers and read the replies. More time to think before you commit.",
    detail: "Technical rounds open straight into a code editor.",
    icon: MessageSquare,
  },
];

/** Voice or text. */
export function ModeCards({
  value,
  onChange,
}: {
  value: PracticeMode;
  onChange: (mode: PracticeMode) => void;
}) {
  return (
    <div role="radiogroup" aria-label="How you'll answer" className="space-y-2">
      {MODES.map((mode) => (
        <ModeCard
          key={mode.value}
          mode={mode}
          isActive={value === mode.value}
          onSelect={() => onChange(mode.value)}
        />
      ))}
    </div>
  );
}

function ModeCard({
  mode: { title, description, detail, icon: Icon, recommended },
  isActive,
  onSelect,
}: {
  mode: ModeSpec;
  isActive: boolean;
  onSelect: () => void;
}) {
  return (
    <Button
      type="button"
      role="radio"
      aria-checked={isActive}
      variant="outline"
      size="inline"
      onClick={onSelect}
      className={cn(
        "w-full items-start justify-start gap-3 rounded-xl p-4 text-left font-normal whitespace-normal shadow-none",
        isActive
          ? "border-primary-border bg-primary-subtle hover:bg-primary-subtle"
          : "border-border bg-card hover:bg-muted/50",
      )}
    >
      <RadioMark checked={isActive} className="mt-1" />
      <span className="min-w-0 flex-1 space-y-1">
        <span className="flex flex-wrap items-center gap-2">
          <Icon
            className={isActive ? "text-primary" : "text-muted-foreground"}
            aria-hidden
          />
          <span className="font-display text-base font-semibold text-foreground">
            {title}
          </span>
          {recommended && (
            <Badge variant="outline" className="bg-card">
              Recommended
            </Badge>
          )}
        </span>
        <span className="block text-sm leading-6 text-muted-foreground">
          {description}
        </span>
        <span className="block text-xs leading-5 text-muted-foreground">
          {detail}
        </span>
      </span>
    </Button>
  );
}
