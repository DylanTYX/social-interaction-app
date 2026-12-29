"use client";

import { java } from "@codemirror/lang-java";
import { javascript } from "@codemirror/lang-javascript";
import { python } from "@codemirror/lang-python";
import { sql } from "@codemirror/lang-sql";
import CodeMirror from "@uiw/react-codemirror";
import { useMemo, useState } from "react";

import {
  CODE_TIME_UP_NOTE,
  NO_RESPONSE_MESSAGE,
} from "@/modules/interview/domain/chat-contract";
import {
  CODE_ANSWER_TIME_LIMIT_SECONDS,
  CODE_LANGUAGES,
  type CodeLanguage,
  formatCodeAnswer,
} from "@/modules/rounds/domain/code-answer";
import { Button } from "@/shared/components/ui/button";
import { Input } from "@/shared/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

import { AnswerTimer } from "./answer-timer";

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

/** The code editor. The code stays in it after each submission. */
export function CodeInput({
  code,
  onCodeChange,
  onSend,
  disabled,
  language,
  onLanguageChange,
  personaName,
  turnKey,
}: {
  code: string;
  onCodeChange: (code: string) => void;
  onSend: (message: string) => void;
  disabled: boolean;
  language: CodeLanguage;
  onLanguageChange: (next: CodeLanguage) => void;
  personaName: string;
  /** Changes with every answer, to restart the clock. */
  turnKey: number;
}) {
  const [note, setNote] = useState("");
  const extensions = useMemo(() => languageExtension(language), [language]);
  const canSend = !disabled && code.trim() !== "";

  const send = (message: string) => {
    onSend(message);
    setNote("");
  };

  return (
    <section
      aria-label="Your code"
      className="flex h-full min-h-0 flex-col bg-navy text-white"
    >
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <Select
          value={language}
          onValueChange={(value) => onLanguageChange(value as CodeLanguage)}
          disabled={disabled}
        >
          <SelectTrigger
            className="w-40 border-white/20 bg-white/5 text-white [&_svg]:text-white/70!"
            aria-label="Programming language"
          >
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
        <AnswerTimer
          key={turnKey}
          timeLimitSeconds={CODE_ANSWER_TIME_LIMIT_SECONDS}
          disabled={disabled}
          // Half-written code is still an answer.
          onExpire={() =>
            send(
              code.trim()
                ? `${formatCodeAnswer(code, language, note)}\n\n${CODE_TIME_UP_NOTE}`
                : NO_RESPONSE_MESSAGE,
            )
          }
          className="text-white/70"
        />
      </div>

      <div className="min-h-60 flex-1 overflow-hidden border-y border-white/10 py-2">
        <CodeMirror
          value={code}
          height="100%"
          theme="dark"
          // The editor sits on the panel, instead of bringing a second dark.
          className="h-full text-sm [&_.cm-activeLine]:bg-white/5! [&_.cm-activeLineGutter]:bg-white/5! [&_.cm-editor]:h-full [&_.cm-editor]:bg-transparent! [&_.cm-gutters]:bg-transparent! [&_.cm-gutters]:text-white/50!"
          extensions={extensions}
          editable={!disabled}
          onChange={onCodeChange}
          aria-label="Code editor"
          basicSetup={{
            lineNumbers: true,
            foldGutter: false,
            highlightActiveLine: true,
            autocompletion: false,
          }}
        />
      </div>

      <div className="flex flex-col gap-2 p-4 sm:flex-row">
        <Input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          disabled={disabled}
          placeholder={`Add a note for ${personaName} (optional)`}
          aria-label={`Note for ${personaName}`}
          className="border-white/20 bg-white/5 text-white placeholder:text-white/60"
        />
        <Button
          onClick={() => {
            if (canSend) send(formatCodeAnswer(code, language, note));
          }}
          disabled={!canSend}
          className="bg-white text-navy hover:bg-white/90"
        >
          Submit code
        </Button>
      </div>
    </section>
  );
}
