"use client";

import { Link2, MoreHorizontal, Pin, PinOff, Printer } from "lucide-react";
import { toast } from "sonner";

import { patchSessionRequest } from "@/modules/sessions/client/session-actions";
import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { toUserMessage } from "@/shared/lib/user-facing-error";

/** Pin, share or print a report. */
export function ReportActionsMenu({
  sessionId,
  pinned,
  onPinnedChange,
}: {
  sessionId: string;
  pinned: boolean;
  onPinnedChange: (pinned: boolean) => void;
}) {
  const togglePin = async () => {
    const next = !pinned;
    onPinnedChange(next);
    try {
      await patchSessionRequest(sessionId, { pinned: next });
      toast.success(next ? "Pinned to the top of your interviews" : "Unpinned");
    } catch (err) {
      onPinnedChange(!next);
      toast.error(toUserMessage(err, "Couldn't update this session."));
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Report link copied to clipboard");
    } catch {
      toast.error("Couldn't copy the link");
    }
  };

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="More actions">
          <MoreHorizontal />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuItem onSelect={() => void togglePin()}>
          {pinned ? (
            <PinOff className="h-4 w-4" />
          ) : (
            <Pin className="h-4 w-4" />
          )}
          {pinned
            ? "Unpin from your interviews"
            : "Pin to top of your interviews"}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void copyLink()}>
          <Link2 className="h-4 w-4" />
          Copy link
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={() => window.print()}>
          <Printer className="h-4 w-4" />
          Download PDF
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
