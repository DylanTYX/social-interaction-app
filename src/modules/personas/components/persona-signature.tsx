import { personaSignature } from "@/modules/personas/domain/interviewer-behaviour";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import { cn } from "@/shared/lib/utils";

/**
 * "How they interview": the two or three things this persona will do that a
 * typical interviewer will not, in words a candidate can listen for.
 */
export function PersonaSignature({
  config,
  className,
}: {
  config: PersonaConfig;
  className?: string;
}) {
  return (
    <div className={cn("space-y-1", className)}>
      <p className="text-xs font-medium text-foreground">How they interview</p>
      <ul className="list-disc space-y-0.5 pl-4 text-xs leading-5 text-muted-foreground">
        {personaSignature(config).map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </div>
  );
}
