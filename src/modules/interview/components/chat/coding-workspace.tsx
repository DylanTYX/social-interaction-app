"use client";

import { type ReactNode, useMemo } from "react";

import { latestProblemStatement } from "@/modules/interview/domain/problem-statement";
import type { TranscriptMessage } from "@/modules/interview/domain/transcript";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { SegmentedControl } from "@/shared/components/ui/segmented-control";
import { cn } from "@/shared/lib/utils";

import { CodeInput } from "./code-input";
import { ProblemCard } from "./problem-card";

const PANES = [
  { value: "talk", label: "Problem and chat" },
  { value: "code", label: "Code" },
] as const;

export type CodingPane = (typeof PANES)[number]["value"];

/**
 * The problem and conversation beside the editor. A phone shows one at a time.
 */
export function CodingWorkspace({
  screen,
  messages,
  pane,
  onPaneChange,
  onSendCode,
  disabled,
  children,
  footer,
}: {
  screen: InterviewScreen;
  messages: readonly TranscriptMessage[];
  pane: CodingPane;
  onPaneChange: (pane: CodingPane) => void;
  onSendCode: (answer: string) => void;
  disabled: boolean;
  /** The conversation. */
  children: ReactNode;
  /** How to answer in words. */
  footer: ReactNode;
}) {
  const { codeDraft, setCodeDraft } = screen;
  const problem = useMemo(() => latestProblemStatement(messages), [messages]);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="border-b border-border bg-card px-4 py-2 lg:hidden">
        <SegmentedControl
          aria-label="What to show"
          options={PANES}
          value={pane}
          onValueChange={onPaneChange}
        />
      </div>
      <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(20rem,2fr)_3fr]">
        <div
          className={cn(
            "min-h-0 flex-col bg-background lg:flex",
            pane === "talk" ? "flex" : "hidden",
          )}
        >
          <div className="min-h-0 flex-1 space-y-6 overflow-y-auto p-4 sm:p-6">
            {problem && <ProblemCard problem={problem} />}
            {children}
          </div>
          <div className="border-t border-border bg-card p-4">{footer}</div>
        </div>
        <div
          className={cn(
            "min-h-0 lg:block",
            pane === "code" ? "block" : "hidden",
          )}
        >
          <CodeInput
            // A new problem starts from an empty editor.
            code={codeDraft.problem === problem ? codeDraft.code : ""}
            onCodeChange={(code) => setCodeDraft({ problem, code })}
            language={screen.codeLanguage}
            onLanguageChange={screen.setCodeLanguage}
            onSend={onSendCode}
            disabled={disabled}
            personaName={screen.bootstrap.personaConfig.name}
            turnKey={screen.turn.progress.answered}
          />
        </div>
      </div>
    </div>
  );
}
