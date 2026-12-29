export interface TourStep {
  /** The `data-tour` value of the element to point at. */
  target: string;
  title: string;
  body: string;
}

/** The page top to bottom, then the sidebar, so the spotlight never jumps back. */
export const TOUR_STEPS: TourStep[] = [
  {
    target: "new-interview",
    title: "Start an interview",
    body: "Describe the role, pick your rounds and an interviewer, then answer out loud. Every answer is scored.",
  },
  {
    target: "next-step",
    title: "Your next step",
    body: "A suggestion for what to practise next. If you leave an interview unfinished, you resume it from here.",
  },
  {
    target: "progress",
    title: "See whether you're improving",
    body: "Your numbers at a glance. Analytics breaks them down by round type and says what to practise next.",
  },
  {
    target: "goals",
    title: "Set a weekly goal",
    body: "Choose how many sessions to aim for each week. The strip shows the days you practised.",
  },
  {
    target: "drills",
    title: "Warm up with a quick drill",
    body: "One question, a short answer and instant feedback, spoken or typed. It takes a couple of minutes.",
  },
  {
    target: "library",
    title: "Save your documents once",
    body: "Add job descriptions, resumes and interviewers here, then pick them when you set up an interview.",
  },
  {
    target: "search",
    title: "Jump anywhere with ⌘K",
    body: "Press ⌘K, or click here, to open any page or start an interview without clicking around.",
  },
];
