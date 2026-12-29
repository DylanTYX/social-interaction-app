import {
  readLocalStorage,
  writeLocalStorage,
} from "@/shared/lib/local-storage";

const ONBOARDING_KEY = "convotrainer.onboardingComplete";
const TOUR_KEY = "convotrainer.tourDone";

/** Fired to start the dashboard tour when the dashboard is already open. */
export const START_TOUR_EVENT = "start-onboarding-tour";

/** Opens the dashboard with the tour running. */
export const TOUR_HREF = "/dashboard?tour=1";

// With storage blocked both read as done, so neither reopens on every visit.
export const isOnboardingComplete = () =>
  readLocalStorage(ONBOARDING_KEY) !== null;
export const isTourDone = () => readLocalStorage(TOUR_KEY) !== null;

export const markOnboardingComplete = () =>
  writeLocalStorage(ONBOARDING_KEY, "1");
export const markTourDone = () => writeLocalStorage(TOUR_KEY, "1");
