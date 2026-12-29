"use client";

import { Loader2, MessageSquare } from "lucide-react";
import { useState } from "react";

import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
import { AnswerFormatSwitch } from "@/modules/interview/components/chat/answer-format-switch";
import { ChatInput } from "@/modules/interview/components/chat/chat-input";
import { ChatMessage } from "@/modules/interview/components/chat/chat-message";
import { CodeAnswer } from "@/modules/interview/components/chat/code-answer";
import { InterviewLayout } from "@/modules/interview/components/chat/interview-layout";
import { InterviewLoadError } from "@/modules/interview/components/chat/interview-load-error";
import { TurnErrorCard } from "@/modules/interview/components/chat/turn-error-card";
import { TEXT_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/interview/domain/answer-time-limits";
import { updateInterviewSetup } from "@/modules/interview/domain/interview-setup";
import { useInterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { useTranscriptAutoscroll } from "@/modules/interview/hooks/use-transcript-autoscroll";
import {
  type AnswerFormat,
  resolveAnswerFormat,
} from "@/modules/rounds/domain/interview-rounds";
import { supportsCodeEditor } from "@/modules/rounds/domain/round-types";
import { DropdownMenuItem } from "@/shared/components/ui/dropdown-menu";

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
  const { bootstrap, activeRound } = screen;
  const personaName = bootstrap.personaConfig.name;

  // Null until the user touches the switch, so the saved setup decides.
  const [coachingOverride, setCoachingOverride] = useState<boolean | null>(
    null,
  );
  const [railOverride, setRailOverride] = useState<boolean | null>(null);
  const coachingOn = coachingOverride ?? bootstrap.liveCoachingEnabled;
  const railOpen = railOverride ?? bootstrap.liveCoachingEnabled;

  const interview = useTextInterview(screen, { coachingOn });
  const { messages, isSending, sendAnswer } = interview;
  const transcriptEndRef = useTranscriptAutoscroll(messages);

  const canWriteCode = supportsCodeEditor(activeRound?.type);
  const [formatOverride, setFormatOverride] = useState<AnswerFormat | null>(
    null,
  );
  const writingCode =
    ((canWriteCode && formatOverride) || resolveAnswerFormat(activeRound)) ===
    "code";

  if (bootstrap.status === "error") {
    return (
      <InterviewLoadError
        title="Couldn't open this interview"
        description={bootstrap.error}
        returnTo={{ href: "/dashboard/sessions", label: "Go to sessions" }}
      />
    );
  }

  if (bootstrap.status === "loading" || !interview.isHydrated) {
    return <TextInterviewLoading />;
  }

  const toggleCoaching = () => {
    const next = !coachingOn;
    setCoachingOverride(next);
    setRailOverride(next);
    updateInterviewSetup({ liveCoachingEnabled: next });
  };

  const answerDisabled = isSending || interview.isComplete;

  return (
    <InterviewLayout
      screen={screen}
      isSending={isSending}
      editSetupHref={`/simulate/setup?scenario=${bootstrap.scenarioValue}&stream=${bootstrap.streamResponses ? "1" : "0"}`}
      menuItems={
        <DropdownMenuItem onSelect={toggleCoaching}>
          {coachingOn ? "Turn off live coaching" : "Turn on live coaching"}
        </DropdownMenuItem>
      }
      coachingOpen={railOpen}
      onCoachingOpenChange={setRailOverride}
      answerArea={
        <>
          {canWriteCode && (
            <AnswerFormatSwitch
              wordsLabel="Talk it through"
              wordsIcon={MessageSquare}
              writingCode={writingCode}
              onWritingCodeChange={(code) =>
                setFormatOverride(code ? "code" : "prose")
              }
            />
          )}
          {writingCode ? (
            <CodeAnswer
              screen={screen}
              messages={messages}
              turnKey={interview.answeredTurns}
              onSend={sendAnswer}
              disabled={answerDisabled}
            />
          ) : (
            <ChatInput
              // Remounted every turn to clear the draft and restart the clock.
              key={interview.answeredTurns}
              onSend={sendAnswer}
              disabled={answerDisabled}
              timeLimitSeconds={TEXT_ANSWER_TIME_LIMIT_SECONDS}
            />
          )}
        </>
      }
    >
      {messages.map((message) => (
        <ChatMessage
          key={message.id}
          message={message}
          personaName={personaName}
        />
      ))}
      {interview.error && <TurnErrorCard message={interview.error} />}
      {isSending && <ActivityLine>{personaName} is thinking…</ActivityLine>}
      <div ref={transcriptEndRef} />
    </InterviewLayout>
  );
}
