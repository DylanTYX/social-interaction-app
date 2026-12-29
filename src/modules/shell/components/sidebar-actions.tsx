"use client";

import { Plus, Search } from "lucide-react";
import Link from "next/link";

import { openCommandPalette } from "@/modules/shell/client/command-palette-events";
import { NEW_INTERVIEW_HREF } from "@/modules/shell/domain/navigation";
import { Button } from "@/shared/components/ui/button";
import { Kbd } from "@/shared/components/ui/kbd";
import { cn } from "@/shared/lib/utils";

import { SidebarLabel } from "./sidebar-nav-item";

/** Start an interview, and search. */
export function SidebarActions({ isCollapsed }: { isCollapsed: boolean }) {
  return (
    <div className="space-y-1 px-3">
      <Button
        asChild
        data-tour="new-interview"
        size={isCollapsed ? "icon" : "default"}
        className={cn(
          "w-full transition-[gap,background-color] duration-300 ease-soft",
          isCollapsed && "gap-0",
        )}
      >
        <Link
          href={NEW_INTERVIEW_HREF}
          aria-label="Start a new interview"
          className="overflow-hidden"
        >
          <Plus className="shrink-0" />
          <SidebarLabel isCollapsed={isCollapsed}>New interview</SidebarLabel>
        </Link>
      </Button>

      <Button
        type="button"
        variant="ghost"
        data-tour="search"
        onClick={openCommandPalette}
        aria-label="Open command palette"
        className={cn(
          "mt-2 w-full gap-3 rounded-lg px-3 text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          isCollapsed && "px-2",
        )}
      >
        <Search
          className="size-5 shrink-0 text-sidebar-muted"
          strokeWidth={1.75}
        />
        {!isCollapsed && (
          <>
            <span className="flex-1 text-left">Search</span>
            <Kbd>⌘K</Kbd>
          </>
        )}
      </Button>
    </div>
  );
}
