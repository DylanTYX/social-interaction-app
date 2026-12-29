import {
  BarChart3,
  CircleHelp,
  Home,
  LibraryBig,
  type LucideIcon,
  Settings,
  Target,
} from "lucide-react";

export interface NavLink {
  name: string;
  href: string;
}

export interface NavItem extends NavLink {
  icon: LucideIcon;
  /** For the tab bar on phones, where there is less room. */
  shortName?: string;
  /** Marks the link as a stop in the tour. */
  tour?: string;
  /** The pages in this section, shown as tabs above each of them. */
  pages?: readonly NavLink[];
}

export const NEW_INTERVIEW_HREF = "/simulate/setup";

export const PRIMARY_NAVIGATION: readonly NavItem[] = [
  { name: "Home", href: "/dashboard", icon: Home },
  {
    name: "Quick drills",
    shortName: "Drills",
    href: "/dashboard/drills",
    icon: Target,
    tour: "drills",
  },
  {
    name: "Progress",
    href: "/dashboard/analytics",
    icon: BarChart3,
    pages: [
      { name: "Your scores", href: "/dashboard/analytics" },
      { name: "Past interviews", href: "/dashboard/sessions" },
    ],
  },
  {
    name: "Library",
    href: "/dashboard/personas",
    icon: LibraryBig,
    tour: "library",
    pages: [
      { name: "Interviewers", href: "/dashboard/personas" },
      { name: "Job descriptions", href: "/dashboard/job-descriptions" },
      { name: "Resumes", href: "/dashboard/resumes" },
    ],
  },
];

export const SECONDARY_NAVIGATION: readonly NavItem[] = [
  { name: "Help", href: "/dashboard/help", icon: CircleHelp },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

/** Hrefs that prefix their siblings, so they must match exactly. */
const EXACT_MATCH_ONLY = new Set(["/", "/dashboard"]);

export function isLinkActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (EXACT_MATCH_ONLY.has(href)) return false;
  return pathname.startsWith(`${href}/`);
}

/** A section is active on any of its pages. */
export function isNavItemActive(
  pathname: string,
  { href, pages }: Pick<NavItem, "href" | "pages">,
): boolean {
  return (pages ?? [{ href }]).some((page) =>
    isLinkActive(pathname, page.href),
  );
}

export interface TaskPage {
  title: string;
  backHref: string;
}

/** Pages reached for one task, which show a way back in place of the tabs. */
const TASK_PAGES: readonly (TaskPage & { href: string })[] = [
  { href: NEW_INTERVIEW_HREF, title: "New interview", backHref: "/dashboard" },
  {
    href: "/simulate/report",
    title: "Report",
    backHref: "/dashboard/sessions",
  },
  {
    href: "/simulate/loop",
    title: "Full day",
    backHref: "/dashboard/sessions",
  },
];

export function taskPageFor(pathname: string): TaskPage | null {
  return TASK_PAGES.find(({ href }) => isLinkActive(pathname, href)) ?? null;
}
