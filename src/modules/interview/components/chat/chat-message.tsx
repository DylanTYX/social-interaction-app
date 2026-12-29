import { memo } from "react";

import { splitProblemStatement } from "@/modules/interview/domain/problem-statement";
import type { TranscriptMessage } from "@/modules/interview/domain/transcript";
import { parseCodeAnswer } from "@/modules/rounds/domain/code-answer";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { cn } from "@/shared/lib/utils";

import { AnswerTipCard } from "./answer-tip-card";
import { MessageMarkdown } from "./message-markdown";
import { ProblemCard } from "./problem-card";

/** One message, with any coaching on it underneath. */
export const ChatMessage = memo(function ChatMessage({
  message: { role, content, tip },
  personaName,
  hideProblem = false,
}: {
  message: TranscriptMessage;
  personaName: string;
  /** The problem is already on screen somewhere else. */
  hideProblem?: boolean;
}) {
  if (role === "user") {
    const answer = parseCodeAnswer(content);
    return (
      <div className="ml-auto flex max-w-[85%] min-w-0 flex-col items-end gap-2 animate-in fade-in-0 slide-in-from-bottom-2 duration-200 sm:max-w-[75%]">
        <div className="rounded-2xl rounded-br-md bg-primary px-4 py-3 text-[15px] leading-relaxed max-w-full whitespace-pre-wrap text-primary-foreground wrap-anywhere">
          <span className="sr-only">You: </span>
          {answer ? answer.note : content}
          {answer && (
            <pre
              className={cn(
                "overflow-x-auto rounded-lg bg-navy p-3 font-mono text-xs leading-relaxed whitespace-pre",
                answer.note && "mt-2",
              )}
            >
              {answer.code}
            </pre>
          )}
        </div>
        {tip && <AnswerTipCard tip={tip} />}
      </div>
    );
  }

  const { spoken, problem } = splitProblemStatement(content);
  if (!content.trim()) return null;
  return (
    <div className="flex max-w-[92%] items-end gap-3 sm:max-w-[80%]">
      <InitialsAvatar name={personaName} size="sm" />
      <div className="min-w-0 space-y-3 rounded-2xl rounded-bl-md border border-border bg-card px-4 py-3 text-[15px] leading-relaxed text-foreground">
        <span className="sr-only">{personaName}: </span>
        {spoken && <MessageMarkdown>{spoken}</MessageMarkdown>}
        {problem !== null && !hideProblem && <ProblemCard problem={problem} />}
      </div>
    </div>
  );
});
