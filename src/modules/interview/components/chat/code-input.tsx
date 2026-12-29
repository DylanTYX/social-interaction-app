"use client";

import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import CodeMirror from "@uiw/react-codemirror";
import { Send } from "lucide-react";
import { useCallback, useMemo, useState } from "react";

import {
  CODE_TIME_UP_NOTE,
  NO_RESPONSE_MESSAGE,
} from "@/modules/interview/domain/chat-contract";
import {
  CODE_ANSWER_TIME_LIMIT_SECONDS,
  CODE_LANGUAGES,
  type CodeLanguage,
  describeCode,
  formatCodeAnswer,
} from "@/modules/rounds/domain/code-answer";
import { AnswerCountdown } from "@/shared/components/answer-countdown";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";
import { Textarea } from "@/shared/components/ui/textarea";
import { useAnswerTimer } from "@/shared/hooks/use-answer-timer";

function languageExtension(language: CodeLanguage) {
  switch (language) {
    case "python":
      return [python()];
    case "javascript":
      return [javascript()];
    case "typescript":
      return [javascript({ typescript: true })];
    case "java":
      return [java()];
    case "sql":
      return [sql()];
    default:
      return [];
  }
}

/** The timed code editor for technical answers. */
export function CodeInput({
  onSend,
  disabled,
  language,
  onLanguageChange,
}: {
  onSend: (message: string) => void;
  disabled?: boolean;
  /** Owned by the caller so it survives the remount between turns. */
  language: CodeLanguage;
  onLanguageChange: (next: CodeLanguage) => void;
}) {
  const [code, setCode] = useState("");
  const [note, setNote] = useState("");

  const extensions = useMemo(() => languageExtension(language), [language]);
  const canSend = !disabled && code.trim().length > 0;

  const handleSend = useCallback(() => {
    if (!canSend) return;
    onSend(formatCodeAnswer(code, language, note));
    setCode("");
    setNote("");
  }, [canSend, code, language, note, onSend]);

  const { deadlineMs } = useAnswerTimer({
    timeLimitSeconds: CODE_ANSWER_TIME_LIMIT_SECONDS,
    disabled,
    onExpire: () => {
      if (disabled) return false;
      // Half-written code is still an answer.
      onSend(
        code.trim()
          ? `${formatCodeAnswer(code, language, note)}\n\n${CODE_TIME_UP_NOTE}`
          : NO_RESPONSE_MESSAGE,
      );
      setCode("");
      setNote("");
      return true;
    },
  });

  return (
    <div className="space-y-2">
      <AnswerCountdown
        deadlineMs={deadlineMs}
        timeLimitSeconds={CODE_ANSWER_TIME_LIMIT_SECONDS}
        paused={disabled}
      />
      <div className="flex items-center justify-between gap-2">
        <Select
          value={language}
          onValueChange={(value) => onLanguageChange(value as CodeLanguage)}
          disabled={disabled}
        >
          <SelectTrigger className="h-8 w-40" aria-label="Answer language">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {CODE_LANGUAGES.map((option) => (
              <SelectItem key={option.id} value={option.id}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground" aria-live="polite">
          {code.trim() ? describeCode(code) : "Write your solution"}
        </span>
      </div>

      <div className="overflow-hidden rounded-xl border border-border">
        <CodeMirror
          value={code}
          height="240px"
          extensions={extensions}
          editable={!disabled}
          onChange={setCode}
          basicSetup={{
            lineNumbers: true,
            foldGutter: false,
            highlightActiveLine: true,
            autocompletion: false,
          }}
        />
      </div>

      <Textarea
        value={note}
        onChange={(event) => setNote(event.target.value)}
        disabled={disabled}
        rows={2}
        placeholder="Optional: talk through your approach, assumptions, or complexity…"
        aria-label="Notes on your approach"
        className="resize-none"
      />

      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Reviewed by the interviewer, not executed.
        </p>
        <Button onClick={handleSend} disabled={!canSend}>
          Submit answer
          <Send />
        </Button>
      </div>
    </div>
  );
}
