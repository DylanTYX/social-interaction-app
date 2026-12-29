import type { TourStep } from "@/modules/onboarding/domain/tour-steps";

/** The step's element, skipping copies hidden at this screen size. */
export function findTourTarget({ target }: TourStep): HTMLElement | null {
  const matches = document.querySelectorAll<HTMLElement>(
    `[data-tour="${target}"]`,
  );
  return (
    [...matches].find((node) => {
      const { width, height } = node.getBoundingClientRect();
      return width > 0 && height > 0;
    }) ?? null
  );
}
