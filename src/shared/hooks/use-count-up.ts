"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/** Animates a number up to a target with an ease-out curve. */
export function useCountUp(durationMs = 1200) {
  const [value, setValue] = useState(0);
  const frameRef = useRef<number | null>(null);
  // A ref, so `start` keeps its identity while the value animates.
  const valueRef = useRef(0);

  useEffect(() => {
    return () => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    };
  }, []);

  const start = useCallback(
    (target: number) => {
      if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);

      const prefersReduced =
        typeof window !== "undefined" &&
        window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

      if (prefersReduced || durationMs <= 0) {
        valueRef.current = target;
        setValue(target);
        return;
      }

      const from = valueRef.current;
      const startedAt = performance.now();
      const tick = (now: number) => {
        const progress = Math.min(1, (now - startedAt) / durationMs);
        const eased = 1 - Math.pow(1 - progress, 3);
        const next = Math.round(from + (target - from) * eased);
        valueRef.current = next;
        setValue(next);
        if (progress < 1) {
          frameRef.current = requestAnimationFrame(tick);
        } else {
          frameRef.current = null;
        }
      };
      frameRef.current = requestAnimationFrame(tick);
    },
    [durationMs],
  );

  const reset = useCallback(() => {
    if (frameRef.current !== null) cancelAnimationFrame(frameRef.current);
    frameRef.current = null;
    valueRef.current = 0;
    setValue(0);
  }, []);

  return { value, start, reset };
}
