import { Mic } from "lucide-react";

import { AnswerFormatSwitch } from "@/modules/interview/components/chat/answer-format-switch";
import { CodeAnswer } from "@/modules/interview/components/chat/code-answer";
import { VoiceInput } from "@/modules/interview/components/chat/voice-input";
import { VOICE_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/interview/domain/answer-time-limits";
import type { InterviewScreen } from "@/modules/interview/hooks/use-interview-screen";
import { supportsCodeEditor } from "@/modules/rounds/domain/round-types";

import type { VoiceInterview } from "../_hooks/use-voice-interview";

/** Where the candidate answers: the microphone, or the code editor. */
export function VoiceAnswerArea({
  screen,
  interview,
}: {
  screen: InterviewScreen;
  interview: VoiceInterview;
}) {
  const { speech, voice, messages, isSending, isWritingCode } = interview;

  return (
    <>
      {supportsCodeEditor(screen.activeRound?.type) && (
        <AnswerFormatSwitch
          wordsLabel="Speak"
          wordsIcon={Mic}
          writingCode={isWritingCode}
          onWritingCodeChange={(code) => void interview.setWritingCode(code)}
        />
      )}
      {isWritingCode ? (
        <CodeAnswer
          screen={screen}
          messages={messages}
          turnKey={messages.length}
          onSend={(answer) => void interview.sendCode(answer)}
          disabled={isSending || screen.turn.stage === "report"}
        />
      ) : (
        <VoiceInput
          isRecording={speech.isRecording}
          isProcessing={isSending}
          isSpeakingTts={voice.isSpeaking}
          interimTranscript={speech.interimTranscript}
          finalTranscript={speech.finalTranscript}
          recordingError={speech.recordingError}
          timeLimitSeconds={VOICE_ANSWER_TIME_LIMIT_SECONDS}
          deadlineMs={speech.answerDeadlineMs}
          silenceDeadline={speech.silenceDeadline}
          onStart={() => void interview.startAnswering()}
          onStop={() => void speech.stop()}
          onStopTts={voice.stop}
        />
      )}
    </>
  );
}
