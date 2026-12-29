"use client";

import { MoreHorizontal, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { openCommandPalette } from "@/modules/shell/client/command-palette-events";
import {
  isNavItemActive,
  LIBRARY_NAVIGATION,
  type NavItem,
  NEW_INTERVIEW_HREF,
  PRIMARY_NAVIGATION,
  SECONDARY_NAVIGATION,
} from "@/modules/shell/domain/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";

const [DASHBOARD, DRILLS, SESSIONS, ANALYTICS] = PRIMARY_NAVIGATION;

const TABS: NavItem[] = [
  DASHBOARD,
  SESSIONS,
  { name: "New interview", href: NEW_INTERVIEW_HREF, icon: Plus },
  ANALYTICS,
];

const MORE: NavItem[] = [
  DRILLS,
  ...LIBRARY_NAVIGATION,
  ...SECONDARY_NAVIGATION,
];

const TAB =
  "flex min-w-0 flex-1 flex-col items-center gap-0.5 px-1 py-2.5 text-center text-[10px] leading-tight font-medium transition-colors";

/** The bottom tab bar, shown below `lg` in place of the sidebar. */
export function MobileNav() {
  const pathname = usePathname();
  const moreActive = MORE.some((item) => isNavItemActive(pathname, item.href));

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="flex items-stretch justify-around">
        {TABS.map(({ name, href, icon: Icon }) => {
          const active = isNavItemActive(pathname, href);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                TAB,
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="h-5 w-5" strokeWidth={active ? 2.25 : 1.75} />
              {name}
            </Link>
          );
        })}

        <DropdownMenu>
          <DropdownMenuTrigger
            aria-label="More pages"
            className={cn(
              TAB,
              "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              moreActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal
              className="h-5 w-5"
              strokeWidth={moreActive ? 2.25 : 1.75}
            />
            More
          </DropdownMenuTrigger>
          <DropdownMenuContent
            side="top"
            align="end"
            sideOffset={10}
            className="w-56"
          >
            {MORE.map(({ name, href, icon: Icon }) => {
              const active = isNavItemActive(pathname, href);
              return (
                <DropdownMenuItem key={href} asChild>
                  <Link
                    href={href}
                    className={cn(active && "text-primary")}
                    aria-current={active ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4" />
                    {name}
                  </Link>
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            <DropdownMenuItem onSelect={openCommandPalette}>
              <Search className="h-4 w-4" />
              Search…
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
