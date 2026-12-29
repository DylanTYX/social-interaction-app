import { Volume2 } from "lucide-react";

import { Alert } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";

/** Offers to play a question the candidate did not hear. */
export function UnheardAlert({
  issue,
  disabled,
  onPlay,
}: {
  issue: "blocked" | "failed" | null;
  disabled: boolean;
  onPlay: () => void;
}) {
  const failed = issue === "failed";
  return (
    <Alert
      variant="warning"
      className="flex flex-wrap items-center gap-3 rounded-xl px-6 py-4 [&>svg]:size-5 [&>svg]:translate-y-0"
    >
      <Volume2 className="shrink-0" aria-hidden />
      <p className="min-w-48 flex-1">
        {failed
          ? "The interviewer's voice cut out. The question is on screen."
          : "Your browser blocked the interviewer's audio until you interact with the page."}
      </p>
      <Button size="sm" onClick={onPlay} disabled={disabled}>
        {failed ? "Play the question" : "Tap to hear the interviewer"}
      </Button>
    </Alert>
  );
}
