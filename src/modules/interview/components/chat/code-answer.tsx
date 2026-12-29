import { useMemo } from "react";

import { latestProblemStatement } from "@/modules/interview/domain/problem-statement";
import type { TranscriptMessage } from "@/modules/interview/domain/transcript";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";

import { CodeInput } from "./code-input";
import { ProblemCard } from "./problem-card";

/** The code editor, with the problem it answers pinned above it. */
export function CodeAnswer({
  screen,
  messages,
  turnKey,
  onSend,
  disabled,
}: {
  screen: InterviewScreen;
  messages: readonly TranscriptMessage[];
  /** Changes every turn, to clear the editor and restart its clock. */
  turnKey: number;
  onSend: (answer: string) => void;
  disabled: boolean;
}) {
  const problem = useMemo(() => latestProblemStatement(messages), [messages]);

  return (
    <div className="space-y-3">
      {problem && (
        <ProblemCard problem={problem} className="max-h-48 overflow-y-auto" />
      )}
      <CodeInput
        key={turnKey}
        language={screen.codeLanguage}
        onLanguageChange={screen.setCodeLanguage}
        onSend={onSend}
        disabled={disabled}
      />
    </div>
  );
}
