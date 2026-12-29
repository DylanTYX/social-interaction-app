"use client";

import { Loader2 } from "lucide-react";
import { useState } from "react";

import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
import { ChatInput } from "@/modules/interview/components/chat/chat-input";
import { ChatMessage } from "@/modules/interview/components/chat/chat-message";
import { CodingSteps } from "@/modules/interview/components/chat/coding-steps";
import {
  type CodingPane,
  CodingWorkspace,
} from "@/modules/interview/components/chat/coding-workspace";
import { FinishedScreen } from "@/modules/interview/components/chat/finished-screen";
import { InterviewLoadError } from "@/modules/interview/components/chat/interview-load-error";
import { InterviewTopBar } from "@/modules/interview/components/chat/interview-top-bar";
import { TurnErrorCard } from "@/modules/interview/components/chat/turn-error-card";
import { TEXT_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/interview/domain/answer-time-limits";
import { useInterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { useTranscriptAutoscroll } from "@/modules/interview/hooks/use-transcript-autoscroll";
import { supportsCodeEditor } from "@/modules/rounds/domain/round-types";

import { useTextInterview } from "../_hooks/use-text-interview";

export function TextInterviewLoading() {
  return (
    <div className="flex h-dvh items-center justify-center bg-muted/50">
      <div className="flex items-center gap-3 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin text-primary" aria-hidden />
        Preparing your interview…
      </div>
    </div>
  );
}

export function TextInterview() {
  const screen = useInterviewScreen("text");
  const { bootstrap, turn } = screen;
  const personaName = bootstrap.personaConfig.name;

  const interview = useTextInterview(screen);
  const { messages, isSending, sendAnswer } = interview;
  const transcriptEndRef = useTranscriptAutoscroll(messages);
  const [pane, setPane] = useState<CodingPane>("talk");

  if (bootstrap.status === "error") {
    return (
      <InterviewLoadError
        title="Couldn't open this interview"
        description={bootstrap.error}
        returnTo={{
          href: "/dashboard/sessions",
          label: "Go to your interviews",
        }}
      />
    );
  }

  if (bootstrap.status !== "ready" || !interview.isHydrated) {
    return <TextInterviewLoading />;
  }

  if (turn.isOver) {
    const last = messages.at(-1);
    return (
      <FinishedScreen
        screen={screen}
        closingLine={last?.role === "ai" ? last.content : null}
      />
    );
  }

  const isCoding = supportsCodeEditor(screen.activeRound?.type);
  const transcript = (
    <>
      {messages.map((message) => (
        <ChatMessage
          key={message.id}
          message={message}
          personaName={personaName}
          hideProblem={isCoding}
        />
      ))}
      {interview.error && <TurnErrorCard message={interview.error} />}
      {isSending && !messages.at(-1)?.content.trim() && (
        <ActivityLine>{personaName} is thinking…</ActivityLine>
      )}
      <div ref={transcriptEndRef} />
    </>
  );

  return (
    <div className="flex h-dvh flex-col bg-muted/40">
      <h1 className="sr-only">Interview with {personaName}</h1>
      <InterviewTopBar screen={screen} isSending={isSending}>
        {isCoding && <CodingSteps messages={messages} />}
      </InterviewTopBar>
      {isCoding ? (
        <CodingWorkspace
          screen={screen}
          messages={messages}
          pane={pane}
          onPaneChange={setPane}
          onSendCode={(answer) => {
            setPane("talk");
            void sendAnswer(answer);
          }}
          disabled={isSending}
          footer={
            <ChatInput
              key={interview.replyCount}
              onSend={(answer) => void sendAnswer(answer)}
              disabled={isSending}
              placeholder="Talk through your thinking…"
            />
          }
        >
          {transcript}
        </CodingWorkspace>
      ) : (
        <>
          <div className="flex-1 overflow-y-auto">
            <div className="mx-auto max-w-3xl space-y-5 px-4 py-6">
              {transcript}
            </div>
          </div>
          <div className="border-t border-border bg-card">
            <div className="mx-auto max-w-3xl p-4">
              <ChatInput
                // Remounted after every reply to clear the draft and the clock.
                key={interview.replyCount}
                onSend={(answer) => void sendAnswer(answer)}
                disabled={isSending}
                timeLimitSeconds={TEXT_ANSWER_TIME_LIMIT_SECONDS}
              />
            </div>
          </div>
        </>
      )}
    </div>
  );
}
