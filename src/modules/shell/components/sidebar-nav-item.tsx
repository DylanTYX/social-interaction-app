"use client";

import Link from "next/link";

import type { NavItem } from "@/modules/shell/domain/navigation";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/lib/utils";

interface SidebarNavItemProps {
  item: NavItem;
  isActive: boolean;
  isCollapsed: boolean;
}

/** A sidebar link. Collapsed, its label moves into a tooltip. */
export function SidebarNavItem({
  item,
  isActive,
  isCollapsed,
}: SidebarNavItemProps) {
  const Icon = item.icon;

  const link = (
    <Link
      href={item.href}
      data-tour={item.tour}
      className={cn(
        "flex items-center overflow-hidden rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-150",
        isCollapsed ? "justify-center gap-0 px-2" : "gap-3",
        isActive
          ? "bg-sidebar-accent text-sidebar-accent-foreground"
          : "text-sidebar-foreground hover:bg-sidebar-accent/50 hover:text-sidebar-accent-foreground",
      )}
    >
      <Icon
        className={cn(
          "h-5 w-5 shrink-0 transition-colors duration-150",
          isActive ? "text-sidebar-primary" : "text-sidebar-muted",
        )}
        strokeWidth={isActive ? 2.25 : 1.75}
      />
      {/* Stays mounted when collapsed, so the link keeps its accessible name. */}
      <SidebarLabel isCollapsed={isCollapsed}>{item.name}</SidebarLabel>
    </Link>
  );

  if (!isCollapsed) return link;

  return (
    <Tooltip>
      <TooltipTrigger asChild>{link}</TooltipTrigger>
      <TooltipContent side="right" sideOffset={8} className="font-medium">
        {item.name}
      </TooltipContent>
    </Tooltip>
  );
}

/** Text that shrinks away as the sidebar collapses. */
export function SidebarLabel({
  isCollapsed,
  children,
}: {
  isCollapsed: boolean;
  children: React.ReactNode;
}) {
  return (
    <span
      className={cn(
        "truncate transition-[max-width,opacity] duration-300 ease-soft",
        isCollapsed ? "max-w-0 opacity-0" : "max-w-48 opacity-100",
      )}
    >
      {children}
    </span>
  );
}
