"use client";

import { MoreHorizontal, Plus, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import { openCommandPalette } from "@/modules/shell/client/command-palette-events";
import {
  isNavItemActive,
  NEW_INTERVIEW_HREF,
  PRIMARY_NAVIGATION,
  SECONDARY_NAVIGATION,
  taskPageFor,
} from "@/modules/shell/domain/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";
import { cn } from "@/shared/lib/utils";

const TAB =
  "flex min-w-0 flex-1 flex-col items-center gap-1 px-1 py-2.5 text-center text-xs leading-tight font-medium transition-colors";

/** The bottom tab bar, shown below `lg` in place of the sidebar. */
export function MobileNav() {
  const pathname = usePathname();
  if (taskPageFor(pathname)) return null;
  const moreActive = SECONDARY_NAVIGATION.some((item) =>
    isNavItemActive(pathname, item),
  );

  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] lg:hidden"
      aria-label="Mobile navigation"
    >
      <div className="flex items-stretch justify-around">
        {PRIMARY_NAVIGATION.map((item) => {
          const { name, shortName, href, icon: Icon } = item;
          const active = isNavItemActive(pathname, item);
          return (
            <Link
              key={href}
              href={href}
              className={cn(
                TAB,
                active ? "text-primary" : "text-muted-foreground",
              )}
            >
              <Icon className="size-5" strokeWidth={active ? 2.25 : 1.75} />
              {shortName ?? name}
            </Link>
          );
        })}

        <DropdownMenu>
          <DropdownMenuTrigger
            className={cn(
              TAB,
              "outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50",
              moreActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <MoreHorizontal
              className="size-5"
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
            <DropdownMenuItem asChild>
              <Link href={NEW_INTERVIEW_HREF}>
                <Plus />
                New interview
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem onSelect={openCommandPalette}>
              <Search />
              Search
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            {SECONDARY_NAVIGATION.map(({ name, href, icon: Icon }) => (
              <DropdownMenuItem key={href} asChild>
                <Link href={href}>
                  <Icon />
                  {name}
                </Link>
              </DropdownMenuItem>
            ))}
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </nav>
  );
}
