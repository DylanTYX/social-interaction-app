import {
  TEXT_ANSWER_TIME_LIMIT_SECONDS,
  VOICE_ANSWER_TIME_LIMIT_SECONDS,
} from "@/modules/interview/domain/answer-time-limits";
import { CODE_ANSWER_TIME_LIMIT_SECONDS } from "@/modules/rounds/domain/code-answer";
import {
  FILLER_BANDS,
  FILLER_WORDS,
  LONG_PAUSE_SECONDS,
  PACE_BANDS,
} from "@/modules/speech/domain/speech-metrics";
import { Card } from "@/shared/components/ui/card";

import { GuideRow, GuideSection } from "./guide-layout";

const VOICE_ANSWER_MINUTES = VOICE_ANSWER_TIME_LIMIT_SECONDS / 60;
const TEXT_ANSWER_MINUTES = TEXT_ANSWER_TIME_LIMIT_SECONDS / 60;
const CODE_ANSWER_MINUTES = CODE_ANSWER_TIME_LIMIT_SECONDS / 60;

/** ["um", "uh", "i mean"] → "“um”, “uh” and “I mean”" */
function listWords(words: readonly string[]): string {
  const shown = words.map((word) => `“${word === "i mean" ? "I mean" : word}”`);
  if (shown.length <= 1) return shown.join("");
  return `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

const ALWAYS_COUNTED = FILLER_WORDS.filter(
  (word) => !word.onlyBesideHesitation,
).map((word) => word.label);
const COUNTED_BESIDE_HESITATION = FILLER_WORDS.filter(
  (word) => word.onlyBesideHesitation,
).map((word) => word.label);

export function SpeakingGuide() {
  return (
    <GuideSection
      title="Speaking out loud"
      description="A voice interview also measures how you sound. That is feedback only: your score comes from what you said."
    >
      <Card className="gap-0 py-0">
        <dl className="divide-y divide-border">
          <GuideRow term="Pace">
            {PACE_BANDS.measured}–{PACE_BANDS.fastAbove} words a minute reads as
            measured or conversational. Slower or faster is flagged.
          </GuideRow>
          <GuideRow term="Filler words">
            {listWords(ALWAYS_COUNTED)} are counted, and{" "}
            {listWords(COUNTED_BESIDE_HESITATION)} only when next to a
            hesitation. Fewer than {FILLER_BANDS.cleanBelow} in every 100 words
            is clean. A short pause beats a filler.
          </GuideRow>
          <GuideRow term="Pauses">
            A gap of {LONG_PAUSE_SECONDS} seconds or more in the middle of an
            answer is counted. Taking a moment before you start is not.
          </GuideRow>
          <GuideRow term="Time">
            Each answer gets {VOICE_ANSWER_MINUTES} minutes out loud, or{" "}
            {TEXT_ANSWER_MINUTES} typed, and a code answer gets{" "}
            {CODE_ANSWER_MINUTES}. Aim to finish well inside it.
          </GuideRow>
          <GuideRow term="Cutting in">
            Tap the microphone while the interviewer is talking to answer
            straight away. Otherwise it opens by itself when they finish.
          </GuideRow>
        </dl>
      </Card>
    </GuideSection>
  );
}
