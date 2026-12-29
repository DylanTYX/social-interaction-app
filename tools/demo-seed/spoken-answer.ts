/** Makes a written demo answer look spoken: filler words and phrase timings. */

import type { PhraseTiming } from "@/modules/speech/domain/speech-metrics";

/** Inserts `count` filler words at random places. */
export function withFillers(
  text: string,
  count: number,
  random: () => number,
): string {
  if (count <= 0) return text;
  const fillers = ["um,", "uh,", "you know,", "um,", "sort of", "I mean,"];
  const words = text.split(" ");
  for (let i = 0; i < count; i += 1) {
    const at = 1 + Math.floor(random() * Math.max(1, words.length - 2));
    words.splice(at, 0, fillers[Math.floor(random() * fillers.length)]);
  }
  return words.join(" ");
}

/** Times each sentence at the given pace, with a long gap after the first few. */
export function phraseTimings(
  transcript: string,
  wpm: number,
  longPauses: number,
): PhraseTiming[] {
  const sentences = transcript
    .replace(/```[\s\S]*?```/g, " ")
    .split(/(?<=[.?!])\s+/)
    .map((sentence) => sentence.trim())
    .filter(Boolean);
  const phrases: PhraseTiming[] = [];
  let offset = 0.5;
  sentences.forEach((sentence, index) => {
    const words = sentence.split(/\s+/).length;
    const duration = (words / wpm) * 60;
    phrases.push({
      text: sentence,
      offsetSeconds: offset,
      durationSeconds: duration,
    });
    const pause = index > 0 && index <= longPauses ? 1.9 : 0.35;
    offset += duration + pause;
  });
  return phrases;
}
