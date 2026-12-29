"use client";

import { type ComponentProps, type ReactNode, useState } from "react";

import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";

import { CoachingRail } from "./coaching-rail";
import { EndInterviewDialog } from "./end-interview-dialog";
import { InterviewHeader } from "./interview-header";
import { InterviewStateDialog } from "./interview-state-dialog";

/** The frame both interview screens share around their transcript. */
export function InterviewLayout({
  screen,
  isSending,
  coachingOpen,
  onCoachingOpenChange,
  answerArea,
  children,
  ...header
}: {
  screen: InterviewScreen;
  /** A turn is in flight. */
  isSending: boolean;
  coachingOpen: boolean;
  onCoachingOpenChange: (open: boolean) => void;
  answerArea: ReactNode;
  /** The transcript. */
  children: ReactNode;
} & Pick<
  ComponentProps<typeof InterviewHeader>,
  "note" | "actions" | "menuItems" | "editSetupHref" | "onLeave"
>) {
  const { mode, turn, goToReport } = screen;
  const [isStateOpen, setIsStateOpen] = useState(false);
  const [isEndOpen, setIsEndOpen] = useState(false);
  const [isEnding, setIsEnding] = useState(false);

  const endInterview = async () => {
    // Ending mid-turn would race the turn's own write to the session row.
    if (isEnding || isSending) return;
    setIsEnding(true);
    await turn.endSession();
    goToReport();
  };

  return (
    <div className="flex h-dvh flex-col bg-muted/50">
      <InterviewHeader
        {...header}
        screen={screen}
        onShowState={() => setIsStateOpen(true)}
        onEnd={() => setIsEndOpen(true)}
        endDisabled={isSending || isEnding}
      />

      <div className="flex flex-1 overflow-hidden bg-muted/50">
        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex-1 overflow-y-auto px-6 py-5">
            <div className="space-y-4">{children}</div>
          </div>
          <div className="border-t border-border bg-card p-4">{answerArea}</div>
        </div>

        <CoachingRail
          open={coachingOpen}
          onOpenChange={onCoachingOpenChange}
          turn={turn}
          mode={mode}
        />
      </div>

      <EndInterviewDialog
        mode={mode}
        open={isEndOpen}
        onOpenChange={setIsEndOpen}
        isEnding={isEnding}
        onConfirm={() => void endInterview()}
      />
      <InterviewStateDialog
        turn={turn}
        open={isStateOpen}
        onOpenChange={setIsStateOpen}
      />
    </div>
  );
}
