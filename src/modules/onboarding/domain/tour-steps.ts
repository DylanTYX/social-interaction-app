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
    body: "Say what role you want and pick a level. Everything else is filled in, and you can change it.",
  },
  {
    target: "next-step",
    title: "Your next step",
    body: "A suggestion for what to practise next. If you leave an interview unfinished, you resume it from here.",
  },
  {
    target: "progress",
    title: "See whether you are improving",
    body: "Your scores over time. Progress shows what they are made of, and keeps your past interviews.",
  },
  {
    target: "goals",
    title: "Set a weekly goal",
    body: "Choose how many interviews to aim for each week.",
  },
  {
    target: "drills",
    title: "Warm up with a quick drill",
    body: "One question, a short answer and feedback straight away. It takes a couple of minutes.",
  },
  {
    target: "library",
    title: "Keep your documents here",
    body: "Save job descriptions, resumes and your own interviewers, then pick them when you set up an interview.",
  },
  {
    target: "search",
    title: "Jump anywhere with ⌘K",
    body: "Press ⌘K, or click here, to open any page or start an interview without clicking around.",
  },
];
