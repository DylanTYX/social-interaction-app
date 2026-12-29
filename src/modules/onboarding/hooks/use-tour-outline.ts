"use client";

import { useLayoutEffect, useState } from "react";

import { findTourTarget } from "@/modules/onboarding/client/tour-target";
import { type Box, outlineBox } from "@/modules/onboarding/domain/tour-layout";
import type { TourStep } from "@/modules/onboarding/domain/tour-steps";

/** Scrolls to the step's target and follows it as the page moves. */
export function useTourOutline(step: TourStep | null): Box | null {
  const [box, setBox] = useState<Box | null>(null);

  useLayoutEffect(() => {
    if (!step) return;
    const node = findTourTarget(step);

    const measure = () => {
      setBox(
        node &&
          outlineBox(node.getBoundingClientRect(), {
            width: window.innerWidth,
            height: window.innerHeight,
          }),
      );
    };

    if (node) {
      const { top, bottom } = node.getBoundingClientRect();
      if (top < 0 || bottom > window.innerHeight) {
        node.scrollIntoView({ behavior: "smooth", block: "center" });
      }
    }

    const frame = requestAnimationFrame(measure);
    const observer = new ResizeObserver(measure);
    if (node) observer.observe(node);
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [step]);

  return box;
}
