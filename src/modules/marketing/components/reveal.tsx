"use client";

import { useRef } from "react";

import { useInView } from "@/modules/marketing/hooks/use-in-view";
import { cn } from "@/shared/lib/utils";

interface RevealProps {
  children: React.ReactNode;
  className?: string;
  /** Milliseconds to wait before the transition, for staggered groups. */
  delay?: number;
}

/** Fades its content in the first time it scrolls into view. */
export function Reveal({ children, className, delay = 0 }: RevealProps) {
  const ref = useRef<HTMLDivElement | null>(null);
  const visible = useInView(ref, {
    threshold: 0.15,
    rootMargin: "0px 0px -10% 0px",
  });

  return (
    <div
      ref={ref}
      className={cn(
        "transition-[opacity,transform] duration-600 ease-soft will-change-[opacity,transform] motion-reduce:transition-none",
        visible
          ? "translate-y-0 opacity-100"
          : "translate-y-6 opacity-0 motion-reduce:translate-y-0 motion-reduce:opacity-100",
        className,
      )}
      style={delay ? { transitionDelay: `${delay}ms` } : undefined}
    >
      {children}
    </div>
  );
}
