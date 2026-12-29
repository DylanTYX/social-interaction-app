"use client";

import { ArrowUp } from "lucide-react";
import { type KeyboardEvent, useState } from "react";

import { NO_RESPONSE_MESSAGE } from "@/modules/interview/domain/chat-contract";
import { Button } from "@/shared/components/ui/button";
import { Textarea } from "@/shared/components/ui/textarea";

import { AnswerTimer } from "./answer-timer";

/** The box for a typed answer. */
export function ChatInput({
  onSend,
  disabled,
  timeLimitSeconds,
  placeholder = "Type your answer…",
}: {
  onSend: (message: string) => void;
  disabled: boolean;
  /** Left out when something else on screen keeps the time. */
  timeLimitSeconds?: number;
  placeholder?: string;
}) {
  const [message, setMessage] = useState("");
  const answer = message.trim();
  const canSend = !disabled && answer !== "";

  const handleSend = () => {
    if (canSend) onSend(answer);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-end gap-2">
        <Textarea
          value={message}
          onChange={(event) => setMessage(event.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          disabled={disabled}
          aria-label="Your answer"
          className="max-h-40 min-h-12 resize-none rounded-2xl px-4 py-3 text-base"
          rows={1}
        />
        <Button
          onClick={handleSend}
          disabled={!canSend}
          size="icon"
          aria-label="Send answer"
          className="size-12 shrink-0 rounded-full"
        >
          <ArrowUp className="size-5" />
        </Button>
      </div>
      {timeLimitSeconds !== undefined && (
        <div className="flex justify-between gap-3 px-1 text-xs text-muted-foreground">
          <span className="hidden sm:inline">
            Enter to send, Shift and Enter for a new line
          </span>
          <AnswerTimer
            timeLimitSeconds={timeLimitSeconds}
            disabled={disabled}
            onExpire={() => onSend(answer || NO_RESPONSE_MESSAGE)}
          />
        </div>
      )}
    </div>
  );
}
