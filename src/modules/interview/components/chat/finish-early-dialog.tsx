"use client";

import type { InterviewProgress } from "@/modules/interview/domain/interview-progress";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";

function describeAnswered({ answered, total }: InterviewProgress): string {
  return answered === 0
    ? "You have not answered a question yet, so there would be nothing to score."
    : `You have answered ${answered} of ${total}. Your report will cover those.`;
}

export function FinishEarlyDialog({
  progress,
  open,
  onOpenChange,
  isFinishing,
  canFinish,
  onFinish,
  onLeave,
}: {
  progress: InterviewProgress;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isFinishing: boolean;
  /** False while an answer is being sent. */
  canFinish: boolean;
  onFinish: () => void;
  /** Leave without ending the interview. */
  onLeave: () => void;
}) {
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (!isFinishing) onOpenChange(next);
      }}
    >
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Stop here?</DialogTitle>
          <DialogDescription>
            {describeAnswered(progress)} If you only need a break, leave now and
            carry on later from Home.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter className="gap-2 sm:justify-between">
          <Button variant="ghost" onClick={onLeave} disabled={isFinishing}>
            Carry on later
          </Button>
          <div className="flex flex-col-reverse gap-2 sm:flex-row">
            <Button
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={isFinishing}
            >
              Keep going
            </Button>
            <Button
              onClick={onFinish}
              disabled={!canFinish}
              isPending={isFinishing}
              pendingLabel="Finishing…"
            >
              Finish and see report
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
