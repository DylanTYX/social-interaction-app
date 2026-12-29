"use client";

import type { InterviewTurnState } from "@/modules/interview/hooks/use-interview-turn-state";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

import { InterviewStatePanel } from "./interview-state-panel";

export function InterviewStateDialog({
  turn,
  open,
  onOpenChange,
}: {
  turn: InterviewTurnState;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-3xl">
        <DialogHeader className="text-left">
          <DialogTitle>Advanced system state</DialogTitle>
          <DialogDescription>
            What the engine decided on your last scored answer, and why. This is
            the record of the choice, not the instruction &mdash; none of it is
            shown to the interviewer as text.
          </DialogDescription>
        </DialogHeader>
        <div className="max-h-[70vh] overflow-y-auto pr-1 pb-1">
          <InterviewStatePanel turn={turn} />
        </div>
      </DialogContent>
    </Dialog>
  );
}
