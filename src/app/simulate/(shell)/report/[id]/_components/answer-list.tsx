import { ChevronDown } from "lucide-react";

import { formatScore } from "@/modules/assessment/domain/score-display";
import { splitProblemStatement } from "@/modules/interview/domain/problem-statement";
import {
  askedPart,
  type ReportAnswer,
  type ReportFigures,
} from "@/modules/reports/domain/session-report";
import { parseCodeAnswer } from "@/modules/rounds/domain/code-answer";
import { SectionHeader } from "@/shared/components/page-header";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";

import { TurnCoaching } from "./turn-coaching";

function Quote({ answer }: { answer: string }) {
  const code = parseCodeAnswer(answer);
  const words = code ? code.note : answer;
  return (
    <>
      {words && (
        <blockquote className="whitespace-pre-line text-muted-foreground">
          “{words}”
        </blockquote>
      )}
      {code && (
        <pre className="overflow-x-auto rounded-lg bg-navy p-4 font-mono text-xs leading-relaxed text-white">
          {code.code}
        </pre>
      )}
    </>
  );
}

function Notes({ title, notes }: { title: string; notes: string[] }) {
  if (notes.length === 0) return null;
  return (
    <div>
      <h3 className="font-medium text-foreground">{title}</h3>
      <ul className="mt-1 list-disc space-y-1 pl-4 text-muted-foreground marker:text-input">
        {notes.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

function AnswerRow({
  answer: {
    turnIndex,
    question,
    answer,
    score,
    strengths,
    gaps,
    nextStep,
    languageNotes,
  },
  roundType,
  practiceMode,
  sessionId,
}: {
  answer: ReportAnswer;
  roundType: ReportFigures["roundType"];
  practiceMode: "text" | "voice";
  sessionId: string;
}) {
  const { spoken, problem } = splitProblemStatement(question);
  const asked = askedPart(spoken);

  return (
    <li>
      <Collapsible className="group/answer">
        <CollapsibleTrigger className="flex w-full cursor-pointer items-start gap-4 rounded-md py-4 text-left outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50">
          <span className="line-clamp-2 min-w-0 flex-1 font-medium text-foreground group-data-[state=open]/answer:line-clamp-none print:line-clamp-none">
            {asked || "Your answer"}
          </span>
          <span className="shrink-0 font-semibold text-foreground tabular-nums">
            {formatScore(score)}
            <span className="sr-only">
              {score === null ? "Not marked" : " out of 5"}
            </span>
          </span>
          <ChevronDown
            className="mt-1 size-4 shrink-0 text-muted-foreground transition-transform group-data-[state=open]/answer:rotate-180 motion-reduce:transition-none print:hidden"
            aria-hidden
          />
        </CollapsibleTrigger>
        {/* Kept in the page while closed, so that printing includes it. */}
        <CollapsibleContent
          forceMount
          className="space-y-4 pb-5 text-sm leading-relaxed data-[state=closed]:hidden print:data-[state=closed]:block"
        >
          {asked !== spoken && <p className="text-foreground">{spoken}</p>}
          {problem && (
            <p className="whitespace-pre-line text-foreground">{problem}</p>
          )}
          <Quote answer={answer} />
          {score === null && (
            <p className="text-muted-foreground">
              Too short to mark, so it does not count towards your score.
            </p>
          )}
          <Notes title="What worked" notes={strengths} />
          <Notes
            title="What was missing"
            notes={[
              ...gaps,
              ...languageNotes.map(
                ({ marker, reading }) => `“${marker}”: ${reading}.`,
              ),
            ]}
          />
          {nextStep && (
            <p className="rounded-lg border border-success-border bg-success-subtle px-4 py-3 text-success-emphasis">
              <strong className="font-semibold">Next time.</strong> {nextStep}
            </p>
          )}
          {question && (
            <TurnCoaching
              question={question}
              answer={answer}
              roundType={roundType}
              practiceMode={practiceMode}
              sessionId={sessionId}
              turnIndex={turnIndex}
            />
          )}
        </CollapsibleContent>
      </Collapsible>
    </li>
  );
}

/** Every question and answer, opened one at a time. */
export function AnswerList({
  figures: { answers, roundType },
  practiceMode,
  sessionId,
}: {
  figures: ReportFigures;
  practiceMode: "text" | "voice";
  sessionId: string;
}) {
  return (
    <section className="space-y-3">
      <SectionHeader title="Your answers" />
      {answers.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          You left before answering a question.
        </p>
      ) : (
        <ul className="divide-y divide-border border-y border-border">
          {answers.map((answer) => (
            <AnswerRow
              key={answer.turnIndex}
              answer={answer}
              roundType={roundType}
              practiceMode={practiceMode}
              sessionId={sessionId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
