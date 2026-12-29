"use client";

import { useEffect, useState } from "react";

import { SCRIPT } from "@/modules/marketing/domain/demo-script";

const START_DELAY_MS = 400;
const TYPING_SPEED_MS = 22;
const CHARS_PER_STEP = 2;
const PAUSE_AFTER_MESSAGE_MS = 700;
const REVIEW_MS = 1100;
const PAUSE_AFTER_SCORE_MS = 1500;
const LOOP_RESTART_MS = 3200;

interface DemoPlayback {
  /** How many turns are on screen. */
  shown: number;
  /** How much of the newest interviewer turn has been typed. */
  typedChars: number;
  /** How many answers have been scored. */
  scored: number;
}

const START: DemoPlayback = { shown: 0, typedChars: 0, scored: 0 };

/** Plays the demo script on a loop. */
export function useDemoPlayback(): DemoPlayback {
  const [playback, setPlayback] = useState(START);

  useEffect(() => {
    const reduceMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;
    let timer: ReturnType<typeof setTimeout>;
    let cancelled = false;
    const wait = (ms: number) =>
      new Promise<void>((resolve) => {
        timer = setTimeout(resolve, ms);
      });

    const play = async () => {
      while (!cancelled) {
        setPlayback(START);
        await wait(START_DELAY_MS);

        for (const [index, turn] of SCRIPT.entries()) {
          const shown = index + 1;
          if (turn.role === "user") {
            setPlayback((current) => ({ ...current, shown }));
            await wait(REVIEW_MS);
            setPlayback((current) => ({
              ...current,
              scored: current.scored + 1,
            }));
            await wait(PAUSE_AFTER_SCORE_MS);
            continue;
          }

          const { length } = turn.content;
          let typedChars = reduceMotion ? length : CHARS_PER_STEP;
          setPlayback((current) => ({ ...current, shown, typedChars }));
          while (typedChars < length) {
            await wait(TYPING_SPEED_MS);
            typedChars = Math.min(typedChars + CHARS_PER_STEP, length);
            setPlayback((current) => ({ ...current, typedChars }));
          }
          await wait(PAUSE_AFTER_MESSAGE_MS);
        }
        await wait(LOOP_RESTART_MS);
      }
    };
    void play();

    // Clearing the pending timer leaves the loop parked on it for good.
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, []);

  return playback;
}
