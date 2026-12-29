/** For content that replaces a loading, error or empty state. */
export const CONTENT_ENTER =
  "animate-in fade-in-0 slide-in-from-bottom-1 duration-300 ease-soft";

export const ROW_ENTER =
  "animate-in fade-in-0 slide-in-from-bottom-2 duration-300 ease-soft fill-mode-both";

export const ROW_EXIT =
  "pointer-events-none scale-[0.98] opacity-0 transition-all duration-150 ease-soft";

/** Animation delay for each row of a list. */
export function staggerDelay(index: number, stepMs = 40, maxSteps = 8) {
  return { animationDelay: `${Math.min(index, maxSteps) * stepMs}ms` };
}
