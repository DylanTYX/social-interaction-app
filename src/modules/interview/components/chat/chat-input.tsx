"use client";

import { Send } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { NO_RESPONSE_MESSAGE } from "@/modules/interview/domain/chat-contract";
import { AnswerCountdown } from "@/shared/components/answer-countdown";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";
import { useAnswerTimer } from "@/shared/hooks/use-answer-timer";

/** The timed text box for a typed answer. */
export function ChatInput({
  onSend,
  disabled,
  timeLimitSeconds,
}: {
  onSend: (message: string) => void;
  disabled: boolean;
  timeLimitSeconds: number;
}) {
  const [message, setMessage] = useState("");

  const { deadlineMs } = useAnswerTimer({
    timeLimitSeconds,
    disabled,
    onExpire: () => {
      if (disabled) return false;
      onSend(message.trim() || NO_RESPONSE_MESSAGE);
      setMessage("");
      return true;
    },
  });

  const handleSend = () => {
    const answer = message.trim();
    if (answer && !disabled) onSend(answer);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-2">
      <AnswerCountdown
        deadlineMs={deadlineMs}
        timeLimitSeconds={timeLimitSeconds}
        paused={disabled}
      />
      <div className="flex gap-3 items-end">
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Your answer…"
          disabled={disabled}
          aria-label="Your answer"
          className="max-h-32 min-h-15 resize-none"
          rows={2}
        />
        <Button
          onClick={handleSend}
          disabled={disabled || !message.trim()}
          size="icon"
          aria-label="Send answer"
          className="size-15 shrink-0"
        >
          <Send className="h-5 w-5" />
        </Button>
      </div>
    </div>
  );
}
