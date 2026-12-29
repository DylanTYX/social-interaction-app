import { describeStyle } from "@/modules/personas/domain/interviewer-behaviour";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { cn } from "@/shared/lib/utils";

/** An interviewer in one line: who they are and what they are like. */
export function PersonaSummary({
  config,
  className,
}: {
  config: PersonaConfig;
  className?: string;
}) {
  return (
    <span className={cn("flex min-w-0 items-center gap-3", className)}>
      <InitialsAvatar name={config.name} />
      <span className="min-w-0">
        <span className="block truncate text-sm font-medium text-foreground">
          {config.name}
        </span>
        <span className="block truncate text-sm text-muted-foreground">
          {describeStyle(config)}
        </span>
      </span>
    </span>
  );
}
