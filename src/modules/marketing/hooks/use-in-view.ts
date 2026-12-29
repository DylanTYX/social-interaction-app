"use client";

import { type RefObject, useEffect, useState } from "react";

/** Turns true the first time the element scrolls into view, and stays true. */
export function useInView(
  ref: RefObject<Element | null>,
  { threshold, rootMargin }: { threshold: number; rootMargin?: string },
): boolean {
  const [inView, setInView] = useState(false);

  useEffect(() => {
    const node = ref.current;
    if (!node) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { threshold, rootMargin },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [ref, threshold, rootMargin]);

  return inView;
}
