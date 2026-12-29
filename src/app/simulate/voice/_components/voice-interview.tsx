"use client";

import { Mic } from "lucide-react";
import { Suspense, useCallback, useState } from "react";

import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
import { ChatMessage } from "@/modules/interview/components/chat/chat-message";
import { CodingSteps } from "@/modules/interview/components/chat/coding-steps";
import { CodingWorkspace } from "@/modules/interview/components/chat/coding-workspace";
import { FinishedScreen } from "@/modules/interview/components/chat/finished-screen";
import { InterviewLoadError } from "@/modules/interview/components/chat/interview-load-error";
import { InterviewTopBar } from "@/modules/interview/components/chat/interview-top-bar";
import { TurnErrorCard } from "@/modules/interview/components/chat/turn-error-card";
import { useInterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { supportsCodeEditor } from "@/modules/rounds/domain/round-types";
import { describeSpeechError } from "@/modules/speech/domain/speech-errors";
import { Button } from "@/shared/components/ui/button";

import { VoiceLoading } from "./voice-loading";
import { VoiceStage } from "./voice-stage";
import { useVoiceInterview } from "../_hooks/use-voice-interview";

const RETURN_TO_SETUP = {
  href: "/simulate/setup?mode=voice",
  label: "Back to setup",
};

export default function VoiceInterviewPage() {
  return (
    <Suspense fallback={<VoiceLoading />}>
      <VoiceInterview />
    </Suspense>
  );
}

function VoiceInterview() {
  const screen = useInterviewScreen("voice");
  const { bootstrap, turn } = screen;
  const personaName = bootstrap.personaConfig.name;

  const [questionShown, setQuestionShown] = useState(true);
  const showQuestion = useCallback(() => setQuestionShown(true), []);
  const interview = useVoiceInterview(screen, showQuestion);
  const { messages, isSending } = interview;

  if (bootstrap.status === "error") {
    return (
      <InterviewLoadError
        title="Couldn't open this interview"
        description={bootstrap.error ?? "This interview could not be resumed."}
        returnTo={RETURN_TO_SETUP}
      />
    );
  }

  if (interview.isLoading) return <VoiceLoading />;

  if (turn.isOver) {
    const last = messages.at(-1);
    return (
      <FinishedScreen
        screen={screen}
        closingLine={last?.role === "ai" ? last.content : null}
      />
    );
  }

  const { tokenError, retryToken } = interview.speech;
  if (tokenError) {
    return (
      <InterviewLoadError
        title="Couldn't set up voice"
        description={describeSpeechError(tokenError)}
        onRetry={() => {
          bootstrap.retry();
          retryToken();
        }}
        returnTo={RETURN_TO_SETUP}
      />
    );
  }

  const canWriteCode = supportsCodeEditor(screen.activeRound?.type);

  if (interview.isWritingCode) {
    return (
      <div className="flex h-dvh flex-col bg-muted/40">
        <h1 className="sr-only">Interview with {personaName}</h1>
        <InterviewTopBar
          screen={screen}
          isSending={isSending}
          onLeave={interview.hangUp}
        >
          <CodingSteps messages={messages} />
        </InterviewTopBar>
        <CodingWorkspace
          screen={screen}
          messages={messages}
          pane="code"
          onPaneChange={(pane) => {
            if (pane === "talk") void interview.setWritingCode(false);
          }}
          onSendCode={(answer) => void interview.sendCode(answer)}
          disabled={isSending}
          footer={
            <Button
              type="button"
              variant="outline"
              onClick={() => void interview.setWritingCode(false)}
              className="w-full"
            >
              <Mic />
              Go back to speaking
            </Button>
          }
        >
          {messages.map((message) => (
            <ChatMessage
              key={message.id}
              message={message}
              personaName={personaName}
              hideProblem
            />
          ))}
          {interview.error && (
            <TurnErrorCard
              message={interview.error}
              unsentAnswer={interview.unsentAnswer?.userMessage}
              isSending={isSending}
              onSendAgain={interview.resendAnswer}
            />
          )}
          {isSending && <ActivityLine>{personaName} is thinking…</ActivityLine>}
        </CodingWorkspace>
      </div>
    );
  }

  const canHideQuestion = bootstrap.voiceConfig.ttsEnabled;
  return (
    <div className="flex h-dvh flex-col bg-navy text-white">
      <InterviewTopBar
        screen={screen}
        isSending={isSending}
        onLeave={interview.hangUp}
        onDark
      />
      <VoiceStage
        interview={interview}
        personaName={personaName}
        questionShown={questionShown || !canHideQuestion}
        onQuestionShownChange={canHideQuestion ? setQuestionShown : undefined}
        canWriteCode={canWriteCode}
      />
    </div>
  );
}
