"use client";

import { PanelLeft, PanelLeftClose } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  isNavItemActive,
  type NavItem,
  PRIMARY_NAVIGATION,
  SECONDARY_NAVIGATION,
} from "@/modules/shell/domain/navigation";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { Wordmark } from "@/shared/components/wordmark";
import { cn } from "@/shared/lib/utils";

import { SidebarAccount } from "./sidebar-account";
import { SidebarActions } from "./sidebar-actions";
import { SidebarNavItem } from "./sidebar-nav-item";

/** Desktop navigation. Below `lg`, `MobileNav` takes over. */
export function Sidebar() {
  const pathname = usePathname();
  const [isCollapsed, setIsCollapsed] = useState(false);

  const renderItems = (items: readonly NavItem[]) =>
    items.map((item) => (
      <SidebarNavItem
        key={item.href}
        item={item}
        isActive={isNavItemActive(pathname, item)}
        isCollapsed={isCollapsed}
      />
    ));

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        aria-label="Main navigation"
        className={cn(
          "hidden h-full flex-col border-r border-sidebar-border bg-sidebar transition-[width] duration-300 ease-soft lg:flex",
          isCollapsed ? "w-17" : "w-62",
        )}
      >
        <div
          className={cn(
            "flex items-center gap-2",
            isCollapsed ? "flex-col px-2 pt-5 pb-2" : "h-18 pr-3 pl-5",
          )}
        >
          <Link
            href="/dashboard"
            aria-label="ConvoTrainer, go to home"
            className="min-w-0 overflow-hidden"
          >
            <Wordmark
              compact={isCollapsed}
              className="text-xl whitespace-nowrap text-sidebar-accent-foreground"
              accentClassName="text-sidebar-primary"
            />
          </Link>
          <CollapseToggle
            isCollapsed={isCollapsed}
            onToggle={() => setIsCollapsed((collapsed) => !collapsed)}
          />
        </div>

        <SidebarActions isCollapsed={isCollapsed} />

        <nav className="flex-1 overflow-y-auto px-3 pt-4" aria-label="Primary">
          <div className="space-y-1">{renderItems(PRIMARY_NAVIGATION)}</div>
        </nav>

        <div className="space-y-1 px-3 pb-2">
          {renderItems(SECONDARY_NAVIGATION)}
        </div>

        <SidebarAccount isCollapsed={isCollapsed} />
      </aside>
    </TooltipProvider>
  );
}

function CollapseToggle({
  isCollapsed,
  onToggle,
}: {
  isCollapsed: boolean;
  onToggle: () => void;
}) {
  const Icon = isCollapsed ? PanelLeft : PanelLeftClose;
  const label = isCollapsed ? "Expand sidebar" : "Collapse sidebar";

  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!isCollapsed}
          className="ml-auto text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
        >
          <Icon />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
