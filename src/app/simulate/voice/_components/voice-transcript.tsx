import { ActivityLine } from "@/modules/interview/components/chat/activity-line";
import { ChatMessage } from "@/modules/interview/components/chat/chat-message";
import { TurnErrorCard } from "@/modules/interview/components/chat/turn-error-card";

import { UnheardAlert } from "./unheard-alert";
import type { TranscriptVisibility } from "../_hooks/use-transcript-visibility";
import type { VoiceInterview } from "../_hooks/use-voice-interview";

export function VoiceTranscript({
  interview,
  transcript,
  personaName,
}: {
  interview: VoiceInterview;
  transcript: TranscriptVisibility;
  personaName: string;
}) {
  const { messages, error, voice, isSending } = interview;

  return (
    <>
      {messages.length === 0 && !error && !voice.unheardMessage && (
        <ActivityLine>{personaName} is joining the interview…</ActivityLine>
      )}

      {messages.map((message) => {
        const { id, role } = message;
        const isShown = role === "user" || transcript.isShown(id);
        const canHide = role === "ai" && isShown && !transcript.forced;
        return (
          <ChatMessage
            key={id}
            message={message}
            personaName={personaName}
            spokenOnly={!isShown}
            onShowTranscript={() => transcript.setShown(id, true)}
            onHideTranscript={
              canHide ? () => transcript.setShown(id, false) : undefined
            }
          />
        );
      })}

      {error && (
        <TurnErrorCard
          message={error}
          unsentAnswer={interview.unsentAnswer?.userMessage}
          isSending={isSending}
          onSendAgain={interview.resendAnswer}
        />
      )}

      {voice.unheardMessage && (
        <UnheardAlert
          issue={voice.audioIssue}
          disabled={voice.isSpeaking}
          onPlay={() => void interview.replayUnheard()}
        />
      )}

      {interview.isRetryingOpening && (
        <ActivityLine role="status">Getting the first question…</ActivityLine>
      )}

      {isSending && <ActivityLine>{personaName} is thinking…</ActivityLine>}
    </>
  );
}
