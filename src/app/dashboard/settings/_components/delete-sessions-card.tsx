"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { useInterviewHistory } from "@/modules/sessions/hooks/use-interview-history";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";
import { apiErrorFrom } from "@/shared/lib/fetch-json";
import { toUserMessage } from "@/shared/lib/user-facing-error";

import { SettingsRow } from "./settings-layout";

/** Deletes every session at once, after asking. */
export function DeleteSessionsCard() {
  const router = useRouter();
  // One row is enough: only the total is needed.
  const { total, status, refresh } = useInterviewHistory(1);
  const [isConfirming, setIsConfirming] = useState(false);

  const isKnown = status === "ready";
  const nothingToDelete = isKnown && total === 0;
  const which = isKnown
    ? `all ${total} ${total === 1 ? "interview" : "interviews"}`
    : "every interview";
  const what = `${which} with ${total === 1 ? "its transcript" : "their transcripts"} and scores`;

  // Never rejects, so the dialog closes either way.
  const handleDelete = async () => {
    try {
      const response = await fetch("/api/me/sessions", { method: "DELETE" });
      if (!response.ok) throw await apiErrorFrom(response);
      toast.success("All interviews deleted");
      void refresh();
      router.refresh();
    } catch (error) {
      toast.error(
        toUserMessage(error, "Couldn't delete your interviews. Try again."),
      );
    }
  };

  return (
    <>
      <Card className="gap-0 border-destructive-border py-0">
        <SettingsRow
          title="Delete all interviews"
          description={
            nothingToDelete
              ? "You have no interviews to delete."
              : `Deletes ${what}. Interviewers, job descriptions and resumes are kept.`
          }
        >
          <Button
            variant="outline"
            className="border-destructive-border text-destructive-emphasis hover:bg-destructive-subtle hover:text-destructive-emphasis"
            onClick={() => setIsConfirming(true)}
            disabled={nothingToDelete}
          >
            <Trash2 />
            Delete all interviews
          </Button>
        </SettingsRow>
      </Card>

      <ConfirmDeleteDialog
        open={isConfirming}
        onOpenChange={setIsConfirming}
        title="Delete all interviews?"
        description={`This permanently deletes ${what}. You can't undo this. Interviewers, job descriptions and resumes are kept.`}
        confirmLabel="Delete interviews"
        onConfirm={handleDelete}
      />
    </>
  );
}
