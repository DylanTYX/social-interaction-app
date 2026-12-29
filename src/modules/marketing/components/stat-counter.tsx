"use client";

import { useEffect, useRef } from "react";

import { useInView } from "@/modules/marketing/hooks/use-in-view";
import { useCountUp } from "@/shared/hooks/use-count-up";

interface StatCounterProps {
  value: number;
  label: string;
}

/** Counts up from 0 to `value` the first time it scrolls into view. */
export function StatCounter({ value, label }: StatCounterProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const inView = useInView(ref, { threshold: 0.5 });
  const { value: display, start } = useCountUp();

  useEffect(() => {
    if (inView) start(value);
  }, [inView, value, start]);

  return (
    <div ref={ref} className="flex flex-col items-center gap-1.5 text-center">
      <p className="font-display text-[clamp(1.9rem,2.6vw,2.4rem)] leading-none font-bold tracking-[-0.03em] text-navy tabular-nums">
        {display}
      </p>
      <p className="text-[14.5px] text-muted-foreground">{label}</p>
    </div>
  );
}
