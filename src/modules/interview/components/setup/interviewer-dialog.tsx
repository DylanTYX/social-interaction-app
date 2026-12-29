"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

import {
  DialControls,
  SampleReply,
} from "@/modules/personas/components/dial-controls";
import { PersonaSummary } from "@/modules/personas/components/persona-summary";
import type { PersonaConfig } from "@/modules/personas/domain/persona-engine";
import {
  findEntryMatchingConfig,
  sortPersonaLibrary,
} from "@/modules/personas/domain/persona-library";
import type { UsePersonaLibrary } from "@/modules/personas/hooks/use-persona-library";
import { ErrorStateCard } from "@/shared/components/error-state-card";
import { Button } from "@/shared/components/ui/button";
import { ChoiceCard, ChoiceCards } from "@/shared/components/ui/choice-cards";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Skeleton } from "@/shared/components/ui/skeleton";

interface Choice {
  config: PersonaConfig;
  /** The library entry it started from. */
  libraryId: string | undefined;
}

/** Pick an interviewer and, if wanted, adjust how they behave. */
export function InterviewerDialog({
  open,
  onOpenChange,
  current,
  library,
  onChoose,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  current: Choice;
  library: UsePersonaLibrary;
  onChoose: (choice: Choice) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[90dvh] flex-col gap-0 p-0 sm:max-w-3xl">
        <DialogHeader className="border-b border-border p-6 text-left">
          <DialogTitle className="text-xl">Choose your interviewer</DialogTitle>
          <DialogDescription>
            Changes here are for this interview. Your{" "}
            <Link
              href="/dashboard/personas"
              className="font-medium text-primary underline-offset-4 hover:underline"
            >
              saved interviewers
            </Link>{" "}
            stay as they are.
          </DialogDescription>
        </DialogHeader>
        {open && (
          <InterviewerChooser
            current={current}
            library={library}
            onChoose={(choice) => {
              onChoose(choice);
              onOpenChange(false);
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function InterviewerChooser({
  current,
  library: { library, status, error, refresh },
  onChoose,
}: {
  current: Choice;
  library: UsePersonaLibrary;
  onChoose: (choice: Choice) => void;
}) {
  const [choice, setChoice] = useState(current);
  const entries = useMemo(() => sortPersonaLibrary(library), [library]);
  const selectedId =
    choice.libraryId ??
    findEntryMatchingConfig(choice.config, library)?.id ??
    null;

  return (
    <>
      <div className="min-h-0 flex-1 space-y-8 overflow-y-auto p-6">
        {status === "error" ? (
          <ErrorStateCard
            title="Couldn't load your interviewers"
            description={error ?? "Something went wrong."}
            onRetry={() => void refresh()}
          />
        ) : status === "loading" && entries.length === 0 ? (
          <Skeleton className="h-40 rounded-xl" />
        ) : (
          <ChoiceCards
            aria-label="Interviewer"
            value={selectedId}
            onValueChange={(id) => {
              const entry = entries.find((candidate) => candidate.id === id);
              if (entry) setChoice({ config: entry.config, libraryId: id });
            }}
            className="sm:grid-cols-2 lg:grid-cols-3"
          >
            {entries.map(({ id, config }) => (
              <ChoiceCard key={id} value={id} className="p-3">
                <PersonaSummary config={config} />
              </ChoiceCard>
            ))}
          </ChoiceCards>
        )}

        <section className="space-y-5">
          <h3 className="font-display text-lg font-semibold tracking-tight">
            Adjust the style
          </h3>
          <DialControls
            value={choice.config}
            onChange={(patch) =>
              setChoice(({ config, libraryId }) => ({
                config: { ...config, ...patch },
                libraryId,
              }))
            }
          />
          <SampleReply dials={choice.config} />
        </section>
      </div>
      <DialogFooter className="border-t border-border p-4 sm:px-6">
        <Button size="lg" onClick={() => onChoose(choice)}>
          Use this interviewer
        </Button>
      </DialogFooter>
    </>
  );
}
