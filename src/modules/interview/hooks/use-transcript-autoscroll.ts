"use client";

import { useEffect, useRef } from "react";

/** Keeps the newest transcript entry in view. */
export function useTranscriptAutoscroll(messages: ReadonlyArray<unknown>) {
  const endRef = useRef<HTMLDivElement>(null);
  const previousCountRef = useRef(0);

  const count = messages.length;
  // A dependency below, so streamed text scrolls as it grows.
  const last = messages[count - 1];
  const lastLength =
    last && typeof last === "object" && "content" in last
      ? String((last as { content: unknown }).content ?? "").length
      : 0;

  useEffect(() => {
    const isNewMessage = count !== previousCountRef.current;
    previousCountRef.current = count;
    endRef.current?.scrollIntoView({
      behavior: isNewMessage ? "smooth" : "auto",
    });
  }, [count, lastLength]);

  return endRef;
}
