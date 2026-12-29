"use client";

import { Eye, EyeOff } from "lucide-react";
import { Suspense, useState } from "react";

import { InterviewLayout } from "@/modules/interview/components/chat/interview-layout";
import { InterviewLoadError } from "@/modules/interview/components/chat/interview-load-error";
import { useInterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { useTranscriptAutoscroll } from "@/modules/interview/hooks/use-transcript-autoscroll";
import { describeSpeechError } from "@/modules/speech/domain/speech-errors";
import { Button } from "@/shared/components/ui/button";
import { DropdownMenuItem } from "@/shared/components/ui/dropdown-menu";

import { VoiceAnswerArea } from "./voice-answer-area";
import { VoiceLoading } from "./voice-loading";
import { VoiceTranscript } from "./voice-transcript";
import { useTranscriptVisibility } from "../_hooks/use-transcript-visibility";
import { useVoiceInterview } from "../_hooks/use-voice-interview";

const RETURN_TO_SETUP = {
  href: "/simulate/setup?mode=voice",
  label: "Return to setup",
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
  const { bootstrap } = screen;

  const transcript = useTranscriptVisibility({
    forced: !bootstrap.voiceConfig.ttsEnabled,
  });
  const interview = useVoiceInterview(screen, transcript);
  const transcriptEndRef = useTranscriptAutoscroll(interview.messages);
  const [coachingOpen, setCoachingOpen] = useState(true);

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

  return (
    <InterviewLayout
      screen={screen}
      isSending={interview.isSending}
      note={transcript.forced ? " · Interviewer text only" : ""}
      editSetupHref={`/simulate/setup?scenario=${bootstrap.scenarioValue}&mode=voice`}
      onLeave={interview.hangUp}
      actions={
        !transcript.forced && (
          <Button
            type="button"
            variant="outline"
            onClick={transcript.toggleAll}
            aria-pressed={transcript.allShown}
            className="hidden sm:inline-flex"
          >
            {transcript.allShown ? <EyeOff /> : <Eye />}
            {transcript.allShown ? "Hide all" : "Show all"}
          </Button>
        )
      }
      menuItems={
        !transcript.forced && (
          <DropdownMenuItem
            className="sm:hidden"
            onSelect={transcript.toggleAll}
          >
            {transcript.allShown
              ? "Hide all transcripts"
              : "Show all transcripts"}
          </DropdownMenuItem>
        )
      }
      coachingOpen={coachingOpen}
      onCoachingOpenChange={setCoachingOpen}
      answerArea={<VoiceAnswerArea screen={screen} interview={interview} />}
    >
      <VoiceTranscript
        interview={interview}
        transcript={transcript}
        personaName={bootstrap.personaConfig.name}
      />
      <div ref={transcriptEndRef} />
    </InterviewLayout>
  );
}
