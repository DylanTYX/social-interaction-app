import {
  BarChart3,
  BookOpen,
  Dumbbell,
  FileText,
  FileUser,
  History,
  LayoutDashboard,
  type LucideIcon,
  Settings,
  Users,
} from "lucide-react";

export interface NavItem {
  name: string;
  href: string;
  icon: LucideIcon;
  /** Marks the link as a stop in the dashboard tour. */
  tour?: string;
}

export const NEW_INTERVIEW_HREF = "/simulate/setup";

export const PRIMARY_NAVIGATION: NavItem[] = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
  {
    name: "Quick drills",
    href: "/dashboard/drills",
    icon: Dumbbell,
    tour: "drills",
  },
  { name: "Sessions", href: "/dashboard/sessions", icon: History },
  { name: "Analytics", href: "/dashboard/analytics", icon: BarChart3 },
];

export const LIBRARY_NAVIGATION: NavItem[] = [
  { name: "Personas", href: "/dashboard/personas", icon: Users },
  {
    name: "Job descriptions",
    href: "/dashboard/job-descriptions",
    icon: FileText,
  },
  { name: "Resumes", href: "/dashboard/resumes", icon: FileUser },
];

export const SECONDARY_NAVIGATION: NavItem[] = [
  { name: "Tips & guides", href: "/dashboard/help", icon: BookOpen },
  { name: "Settings", href: "/dashboard/settings", icon: Settings },
];

/** Hrefs that prefix their siblings, so they must match exactly. */
const EXACT_MATCH_ONLY = new Set(["/", "/dashboard"]);

export function isNavItemActive(pathname: string, href: string): boolean {
  if (pathname === href) return true;
  if (EXACT_MATCH_ONLY.has(href)) return false;
  return pathname.startsWith(`${href}/`);
}
