import { RotateCw } from "lucide-react";

import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";

/** A turn that failed, in the transcript where it failed. */
export function TurnErrorCard({
  message,
  unsentAnswer,
  isSending = false,
  onSendAgain,
}: {
  message: string;
  /** The answer to offer again, verbatim. */
  unsentAnswer?: string | null;
  isSending?: boolean;
  onSendAgain?: () => void;
}) {
  const canResend = Boolean(unsentAnswer && onSendAgain);

  return (
    <Alert variant="destructive" className="px-3">
      <AlertTitle className="tracking-normal">
        {canResend ? "Your answer wasn't sent" : "Something went wrong"}
      </AlertTitle>
      <AlertDescription>
        {message}
        {canResend && (
          <>
            <p className="mt-1 line-clamp-2 text-destructive-emphasis/80 italic">
              &ldquo;{unsentAnswer}&rdquo;
            </p>
            <Button
              variant="outline"
              size="sm"
              className="mt-1.5 border-destructive-border bg-card text-destructive-emphasis hover:bg-destructive-muted hover:text-destructive-emphasis"
              isPending={isSending}
              pendingLabel="Sending…"
              onClick={onSendAgain}
            >
              <RotateCw />
              Send again
            </Button>
          </>
        )}
      </AlertDescription>
    </Alert>
  );
}
