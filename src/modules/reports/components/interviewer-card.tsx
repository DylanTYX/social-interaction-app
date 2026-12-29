import { PersonaSignature } from "@/modules/personas/components/persona-signature";
import {
  describeMoves,
  summariseMoves,
} from "@/modules/personas/domain/interviewer-behaviour";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import { SectionCard } from "@/shared/components/section-card";

/**
 * What the interviewer actually did this round, beside what it was set to do.
 */
export function InterviewerCard({
  personaName,
  personaConfig,
  strategies,
}: {
  personaName: string;
  personaConfig: PersonaConfig | null | undefined;
  strategies: readonly (string | null)[];
}) {
  const moves = describeMoves(summariseMoves(strategies));
  if (!personaConfig && !moves) return null;

  return (
    <SectionCard
      title={`How ${personaName} interviewed you`}
      description={
        moves ?? "No scored answers this round, so there are no moves to count."
      }
    >
      {personaConfig && <PersonaSignature config={personaConfig} />}
    </SectionCard>
  );
}
