"use client";

import { ArrowLeft, Settings2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ReactNode } from "react";

import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { Badge } from "@/shared/components/ui/badge";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

import { JobDescriptionChip } from "./job-description-chip";

/** The bar across the top of both interview screens. */
export function InterviewHeader({
  screen: { mode, bootstrap, scenario, turn },
  note,
  actions,
  menuItems,
  editSetupHref,
  onLeave,
  onShowState,
  onEnd,
  endDisabled,
}: {
  screen: InterviewScreen;
  /** Added after the scenario and interviewer. */
  note?: string;
  actions?: ReactNode;
  menuItems?: ReactNode;
  editSetupHref: string;
  /** Called before navigating away from a running interview. */
  onLeave?: () => void;
  onShowState: () => void;
  onEnd: () => void;
  endDisabled: boolean;
}) {
  const router = useRouter();

  return (
    <header className="flex h-16 items-center gap-3 border-b border-border bg-card px-4 sm:gap-4 sm:px-6">
      <Button variant="ghost" size="icon" asChild>
        <Link
          href="/dashboard"
          onClick={onLeave}
          aria-label="Back to dashboard"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
      </Button>
      <div className="min-w-0 flex-1">
        <h1 className="truncate font-display text-base font-semibold tracking-tight text-foreground sm:text-lg">
          {mode === "voice" ? "Voice interview" : "Text interview"}
        </h1>
        <p className="truncate text-sm text-muted-foreground">
          {scenario.title} · {bootstrap.personaConfig.name}
          {note}
        </p>
      </div>
      <div className="flex items-center gap-3">
        <Badge variant="outline" className="hidden tabular-nums sm:inline-flex">
          Question {Math.min(turn.scoredTurns + 1, turn.targetTurns)} of ~
          {turn.targetTurns}
        </Badge>
        <JobDescriptionChip
          title={bootstrap.jobDescriptionTitle}
          missing={bootstrap.jobDescriptionMissing}
        />
        {actions}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" aria-label="Open settings">
              <Settings2 />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            <DropdownMenuItem
              onSelect={() => {
                onLeave?.();
                router.push(editSetupHref);
              }}
            >
              Edit setup
            </DropdownMenuItem>
            {menuItems}
            <DropdownMenuItem onSelect={onShowState}>
              Advanced system state
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Button
          type="button"
          variant="destructive"
          onClick={onEnd}
          disabled={endDisabled}
        >
          <span className="hidden sm:inline">End interview</span>
          <span className="sm:hidden">End</span>
        </Button>
      </div>
    </header>
  );
}
