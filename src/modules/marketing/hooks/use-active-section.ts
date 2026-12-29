"use client";

import { useEffect, useState } from "react";

/** How far down the viewport a section must reach to count as current. */
const READING_LINE = 0.35;

/** Follows the page scroll: which section is current, and whether it moved. */
export function useActiveSection<Id extends string>(
  sections: ReadonlyArray<{ id: Id }>,
): { active: Id | null; scrolled: boolean } {
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<Id | null>(null);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      setScrolled(window.scrollY > 8);
      const line = window.innerHeight * READING_LINE;
      const current = sections.find(({ id }) => {
        const rect = document.getElementById(id)?.getBoundingClientRect();
        return rect && rect.top <= line && rect.bottom > line;
      });
      setActive(current?.id ?? null);
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [sections]);

  return { active, scrolled };
}
