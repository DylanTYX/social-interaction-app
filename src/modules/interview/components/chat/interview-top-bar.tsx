"use client";

import { AlertCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { type ReactNode, useState } from "react";

import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { Button } from "@/shared/components/ui/button";
import { cn } from "@/shared/lib/utils";

import { FinishEarlyDialog } from "./finish-early-dialog";
import { QuestionProgress } from "./question-progress";

/** Progress on the left and the way out on the right. */
export function InterviewTopBar({
  screen: { bootstrap, turn, goToReport },
  isSending,
  onLeave,
  onDark = false,
  children,
}: {
  screen: InterviewScreen;
  /** An answer is on its way, so the session cannot be closed yet. */
  isSending: boolean;
  /** Called before the interview is left. */
  onLeave?: () => void;
  onDark?: boolean;
  children?: ReactNode;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isFinishing, setIsFinishing] = useState(false);

  const finish = async () => {
    if (isFinishing || isSending) return;
    setIsFinishing(true);
    onLeave?.();
    await turn.endSession();
    goToReport();
  };

  return (
    <header
      className={cn(
        "shrink-0",
        onDark ? "text-white" : "border-b border-border bg-card",
      )}
    >
      <div className="flex min-h-18 items-center justify-between gap-4 px-4 py-3 sm:px-6">
        <QuestionProgress progress={turn.progress} onDark={onDark} />
        {children}
        <Button
          type="button"
          variant="outline"
          onClick={() => setIsOpen(true)}
          disabled={isFinishing}
          className={cn(
            onDark &&
              "border-white/30 bg-transparent text-white hover:bg-white/10 hover:text-white",
          )}
        >
          Finish early
        </Button>
      </div>
      {bootstrap.jobDescriptionMissing && (
        <p
          className={cn(
            "flex items-center gap-2 px-4 pb-3 text-xs sm:px-6",
            onDark ? "text-white/80" : "text-warning-emphasis",
          )}
        >
          <AlertCircle className="size-3.5 shrink-0" aria-hidden />
          The job post for this interview was deleted, so questions no longer
          draw on it.
        </p>
      )}
      <FinishEarlyDialog
        progress={turn.progress}
        open={isOpen}
        onOpenChange={setIsOpen}
        isFinishing={isFinishing}
        canFinish={!isSending}
        onFinish={() => void finish()}
        onLeave={() => {
          onLeave?.();
          router.push("/dashboard");
        }}
      />
    </header>
  );
}
