"use client";

import type { PracticeMode } from "@/modules/rounds/domain/practice-mode";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

const DESCRIPTION: Record<PracticeMode, string> = {
  voice:
    "We'll stop the interviewer's voice, finalize the transcript and generate the report. Once an interview is ended you can't resume it — start a new one when you're ready.",
  text: "We'll generate the report from the conversation so far. Once an interview is ended you can't resume it — start a new one when you're ready.",
};

export function EndInterviewDialog({
  mode,
  open,
  onOpenChange,
  isEnding,
  onConfirm,
}: {
  mode: PracticeMode;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isEnding: boolean;
  onConfirm: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isEnding) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>End this interview?</DialogTitle>
          <DialogDescription>{DESCRIPTION[mode]}</DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isEnding}
          >
            Keep going
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={isEnding}>
            {isEnding ? "Ending…" : "End and view report"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
