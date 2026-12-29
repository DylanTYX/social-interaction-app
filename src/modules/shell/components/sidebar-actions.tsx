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
    <div className="space-y-2 border-b border-sidebar-border p-2 pb-3">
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
          "w-full rounded-lg border border-sidebar-border bg-sidebar-accent/50 px-3 font-normal text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
          isCollapsed && "px-2",
        )}
      >
        <Search className="shrink-0" />
        {!isCollapsed && (
          <>
            <span className="flex-1 text-left">Search…</span>
            <Kbd className="border-sidebar-border bg-sidebar-accent text-[10px] text-sidebar-foreground">
              ⌘K
            </Kbd>
          </>
        )}
      </Button>
    </div>
  );
}
