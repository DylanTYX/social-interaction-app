"use client";

import { useCallback, useEffect, useState } from "react";

import {
  isOnboardingComplete,
  isTourDone,
  markTourDone,
  START_TOUR_EVENT,
} from "@/modules/onboarding/client/onboarding";
import { findTourTarget } from "@/modules/onboarding/client/tour-target";
import {
  TOUR_STEPS,
  type TourStep,
} from "@/modules/onboarding/domain/tour-steps";

const DESKTOP_QUERY = "(min-width: 1024px)";
const FIRST_CHECK_MS = 400;
const RECHECK_MS = 250;
const GIVE_UP_MS = 5000;

const isTourRequested = () =>
  new URLSearchParams(window.location.search).get("tour") === "1";

/** Removes `?tour=1`, so a refresh doesn't run the tour again. */
function clearTourRequest(): void {
  const url = new URL(window.location.href);
  url.searchParams.delete("tour");
  window.history.replaceState(window.history.state, "", url);
}

/** Starts the tour when asked to, and steps through what is on the page. */
export function useTourSteps() {
  const [steps, setSteps] = useState<TourStep[]>([]);
  const [index, setIndex] = useState(0);

  useEffect(() => {
    let timer: number | undefined;

    const start = () => {
      if (!window.matchMedia(DESKTOP_QUERY).matches) return;
      window.clearTimeout(timer);
      const startedAt = Date.now();
      // The dashboard loads in parts, so wait for every target to appear.
      const check = () => {
        const available = TOUR_STEPS.filter(findTourTarget);
        const complete = available.length === TOUR_STEPS.length;
        if (!complete && Date.now() - startedAt < GIVE_UP_MS) {
          timer = window.setTimeout(check, RECHECK_MS);
          return;
        }
        clearTourRequest();
        setIndex(0);
        setSteps(available);
      };
      timer = window.setTimeout(check, FIRST_CHECK_MS);
    };

    // A new user sees the goal picker first, which then starts the tour.
    if (isTourRequested() || (!isTourDone() && isOnboardingComplete())) start();

    window.addEventListener(START_TOUR_EVENT, start);
    return () => {
      window.clearTimeout(timer);
      window.removeEventListener(START_TOUR_EVENT, start);
    };
  }, []);

  const isLast = index >= steps.length - 1;
  const finish = useCallback(() => {
    markTourDone();
    setSteps([]);
  }, []);
  const next = useCallback(() => {
    if (isLast) finish();
    else setIndex((current) => current + 1);
  }, [isLast, finish]);
  const back = useCallback(
    () => setIndex((current) => Math.max(0, current - 1)),
    [],
  );

  return {
    step: steps[index] ?? null,
    index,
    count: steps.length,
    isLast,
    next,
    back,
    finish,
  };
}
