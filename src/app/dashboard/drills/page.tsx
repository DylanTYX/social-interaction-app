"use client";

import { Mic, PenLine } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  type DrillQuestion,
  getQuestionsForCategory,
} from "@/modules/question-bank";
import { ConfirmDeleteDialog } from "@/shared/components/confirm-delete-dialog";
import { PageContainer, PageHeader } from "@/shared/components/page-header";
import { Button } from "@/shared/components/ui/button";
import { Card } from "@/shared/components/ui/card";

import { CoachingCard } from "./_components/coaching-card";
import { DrillQuestionPrompt } from "./_components/drill-question-prompt";
import { DrillToolbar, type DrillTopic } from "./_components/drill-toolbar";
import { SpeakAnswer } from "./_components/speak-answer";
import { TypedAnswer } from "./_components/typed-answer";
import {
  MIN_ANSWER_CHARS,
  useDrillCoaching,
} from "./_hooks/use-drill-coaching";

const SPOKEN_ANSWER_SECONDS = 120;

type InputMode = "type" | "speak";

/** Leaving the current answer: for another way to answer, or another question. */
type Switch = { mode: InputMode } | { topic?: DrillTopic };

/** A random question on a topic, never the one just asked. */
function drawQuestion(topic: DrillTopic, previousId?: string): DrillQuestion {
  const pool = getQuestionsForCategory(topic);
  const others = pool.filter(({ id }) => id !== previousId);
  const candidates = others.length > 0 ? others : pool;
  return candidates[Math.floor(Math.random() * candidates.length)];
}

export default function DrillsPage() {
  const [topic, setTopic] = useState<DrillTopic>("all");
  const [question, setQuestion] = useState(() => drawQuestion("all"));
  const [mode, setMode] = useState<InputMode>("speak");
  const [answer, setAnswer] = useState("");
  const [pendingSwitch, setPendingSwitch] = useState<Switch | null>(null);
  const coaching = useDrillCoaching();

  const answerRef = useRef<HTMLTextAreaElement>(null);
  const focusAnswerOnMount = useRef(false);

  const applySwitch = (next: Switch) => {
    if ("mode" in next) {
      setMode(next.mode);
    } else {
      const nextTopic = next.topic ?? topic;
      setTopic(nextTopic);
      setQuestion(drawQuestion(nextTopic, question.id));
    }
    setAnswer("");
    coaching.clear();
  };

  /** Asks first when there is an answer worth keeping. */
  const requestSwitch = (next: Switch) => {
    if (answer.trim().length >= MIN_ANSWER_CHARS) setPendingSwitch(next);
    else applySwitch(next);
  };

  const focusAnswer = () => {
    answerRef.current?.focus({ preventScroll: true });
    answerRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
  };

  /** Back to the words. A spoken answer is carried into the text box. */
  const handleRevise = () => {
    if (mode === "type") {
      focusAnswer();
      return;
    }
    // The text box does not exist until the next render.
    focusAnswerOnMount.current = true;
    setMode("type");
  };

  useEffect(() => {
    if (mode === "type" && focusAnswerOnMount.current) {
      focusAnswerOnMount.current = false;
      focusAnswer();
    }
  }, [mode]);

  return (
    <PageContainer>
      <PageHeader
        title="Quick drills"
        description="One question, answered out loud, coached in seconds."
      />

      <Card className="gap-0 py-0">
        <DrillToolbar
          topic={topic}
          onTopicChange={(next) => requestSwitch({ topic: next })}
          onNewQuestion={() => requestSwitch({})}
        />

        <div className="space-y-6 px-4 py-6 sm:px-6">
          <DrillQuestionPrompt
            question={question}
            showTopic={topic === "all"}
          />

          <div className="space-y-3">
            {mode === "speak" ? (
              <SpeakAnswer
                timeLimitSeconds={SPOKEN_ANSWER_SECONDS}
                // Biases the recogniser toward the words it is about to hear.
                phraseList={[question.prompt]}
                disabled={coaching.loading}
                lastAnswer={answer}
                onComplete={({ transcript, delivery }) => {
                  setAnswer(transcript);
                  coaching.coachSpoken(question, transcript, delivery);
                }}
              />
            ) : (
              <TypedAnswer
                inputRef={answerRef}
                value={answer}
                onChange={setAnswer}
                isReviewing={coaching.loading}
                onSubmit={() => coaching.coachTyped(question, answer)}
              />
            )}

            <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 text-sm text-muted-foreground">
              <span>
                {mode === "speak"
                  ? "Rather write it?"
                  : "Interviews are spoken."}
              </span>
              <Button
                variant="link"
                size="inline"
                className="gap-1.5 rounded-sm"
                onClick={() =>
                  requestSwitch({ mode: mode === "speak" ? "type" : "speak" })
                }
              >
                {mode === "speak" ? (
                  <>
                    <PenLine className="size-3.5" aria-hidden />
                    Type your answer
                  </>
                ) : (
                  <>
                    <Mic className="size-3.5" aria-hidden />
                    Answer out loud instead
                  </>
                )}
              </Button>
            </p>
          </div>
        </div>
      </Card>

      <CoachingCard
        coaching={coaching}
        answer={answer}
        onRevise={handleRevise}
        onNext={() => applySwitch({})}
      />

      <ConfirmDeleteDialog
        open={pendingSwitch !== null}
        onOpenChange={(open) => {
          if (!open) setPendingSwitch(null);
        }}
        title="Discard your answer?"
        description={
          pendingSwitch && "mode" in pendingSwitch
            ? "Changing how you answer clears what you have written. Get feedback first if you want to keep it."
            : "Moving to a new question clears what you have written. Get feedback first if you want to keep it."
        }
        confirmLabel="Discard and continue"
        onConfirm={() => {
          if (pendingSwitch) applySwitch(pendingSwitch);
        }}
      />
    </PageContainer>
  );
}
