import {
  BarChart3,
  CircleHelp,
  Compass,
  Database,
  FileText,
  FileUser,
  History,
  Home,
  type LucideIcon,
  MessageSquare,
  Mic,
  Plus,
  Settings,
  ShieldCheck,
  Target,
  Users,
} from "lucide-react";

import {
  START_TOUR_EVENT,
  TOUR_HREF,
} from "@/modules/onboarding/client/onboarding";

export type PaletteGroup = "start" | "pages" | "library" | "help";

export interface PaletteCommand {
  id: string;
  label: string;
  hint?: string;
  icon: LucideIcon;
  href: string;
  /** Also dispatched on run, for a page that is already open. */
  event?: string;
  group: PaletteGroup;
  keywords?: string;
}

export const PALETTE_GROUPS: { id: PaletteGroup; label: string }[] = [
  { id: "start", label: "Start" },
  { id: "pages", label: "Go to" },
  { id: "library", label: "Library" },
  { id: "help", label: "Help and settings" },
];

export const PALETTE_COMMANDS: PaletteCommand[] = [
  {
    id: "setup",
    label: "New interview",
    icon: Plus,
    href: "/simulate/setup",
    group: "start",
    keywords: "configure setup start practice",
  },
  {
    id: "voice",
    label: "Spoken interview",
    icon: Mic,
    href: "/simulate/setup?mode=voice",
    group: "start",
    keywords: "start new practice speak voice",
  },
  {
    id: "text",
    label: "Typed interview",
    icon: MessageSquare,
    href: "/simulate/setup?mode=text",
    group: "start",
    keywords: "start new practice chat type text",
  },
  {
    id: "drill",
    label: "Quick drill",
    hint: "One question",
    icon: Target,
    href: "/dashboard/drills",
    group: "start",
    keywords: "practice question drills",
  },
  {
    id: "home",
    label: "Home",
    icon: Home,
    href: "/dashboard",
    group: "pages",
    keywords: "dashboard start",
  },
  {
    id: "sessions",
    label: "Past interviews",
    icon: History,
    href: "/dashboard/sessions",
    group: "pages",
    keywords: "sessions history transcripts reports",
  },
  {
    id: "analytics",
    label: "Your scores",
    icon: BarChart3,
    href: "/dashboard/analytics",
    group: "pages",
    keywords: "analytics progress stats trends",
  },
  {
    id: "personas",
    label: "Interviewers",
    icon: Users,
    href: "/dashboard/personas",
    group: "library",
    keywords: "personas style",
  },
  {
    id: "jds",
    label: "Job descriptions",
    icon: FileText,
    href: "/dashboard/job-descriptions",
    group: "library",
    keywords: "jd role upload",
  },
  {
    id: "resumes",
    label: "Resumes",
    icon: FileUser,
    href: "/dashboard/resumes",
    group: "library",
    keywords: "resume cv upload experience background",
  },
  {
    id: "help",
    label: "Help",
    icon: CircleHelp,
    href: "/dashboard/help",
    group: "help",
    keywords: "tips guides star framework learn",
  },
  {
    id: "tour",
    label: "Take the tour",
    icon: Compass,
    href: TOUR_HREF,
    event: START_TOUR_EVENT,
    group: "help",
    keywords: "walkthrough onboarding introduction help getting started",
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    href: "/dashboard/settings",
    group: "help",
    keywords: "account preferences",
  },
  // `?section=` scrolls the settings page to that section.
  {
    id: "account",
    label: "Account & security",
    icon: ShieldCheck,
    href: "/dashboard/settings?section=security",
    group: "help",
    keywords: "password sign out session",
  },
  {
    id: "data",
    label: "Export or delete your data",
    icon: Database,
    href: "/dashboard/settings?section=data",
    group: "help",
    keywords: "download backup wipe sessions",
  },
];
