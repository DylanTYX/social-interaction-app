import { ArrowRight, Loader2 } from "lucide-react";
import type { Ref } from "react";

import { MIN_ANSWER_CHARS } from "@/app/dashboard/drills/_hooks/use-drill-coaching";
import {
  TextComposer,
  TextComposerFooter,
  TextComposerInput,
} from "@/shared/components/text-composer";
import { Button } from "@/shared/components/ui/button";

/** Answering a drill in writing. */
export function TypedAnswer({
  inputRef,
  value,
  onChange,
  isReviewing,
  onSubmit,
}: {
  inputRef: Ref<HTMLTextAreaElement>;
  value: string;
  onChange: (value: string) => void;
  isReviewing: boolean;
  onSubmit: () => void;
}) {
  const trimmed = value.trim();
  const isTooShort = trimmed.length < MIN_ANSWER_CHARS;

  return (
    <TextComposer>
      <TextComposerInput
        ref={inputRef}
        aria-label="Your answer"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Write it the way you would say it in the room…"
        rows={8}
        className="min-h-45 resize-none py-4 text-[15px] leading-relaxed sm:px-5 md:text-[15px]"
      />
      <TextComposerFooter>
        <span className="pl-1 text-xs text-muted-foreground tabular-nums sm:pl-2">
          {isTooShort
            ? "Write a bit more to get feedback"
            : `${trimmed.split(/\s+/).length} words`}
        </span>
        <Button
          size="sm"
          onClick={onSubmit}
          disabled={isTooShort || isReviewing}
        >
          {isReviewing ? (
            <>
              <Loader2 className="animate-spin" />
              Reviewing…
            </>
          ) : (
            <>
              Get feedback
              <ArrowRight />
            </>
          )}
        </Button>
      </TextComposerFooter>
    </TextComposer>
  );
}
