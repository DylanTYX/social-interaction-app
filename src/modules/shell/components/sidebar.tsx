"use client";

import { PanelLeft, PanelLeftClose } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";

import {
  isNavItemActive,
  LIBRARY_NAVIGATION,
  type NavItem,
  PRIMARY_NAVIGATION,
  SECONDARY_NAVIGATION,
} from "@/modules/shell/domain/navigation";
import { PANEL_LABEL } from "@/shared/components/page-header";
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

  const renderItems = (items: NavItem[]) =>
    items.map((item) => (
      <SidebarNavItem
        key={item.href}
        item={item}
        isActive={isNavItemActive(pathname, item.href)}
        isCollapsed={isCollapsed}
      />
    ));

  return (
    <TooltipProvider delayDuration={0}>
      <aside
        aria-label="Main navigation"
        className={cn(
          "relative hidden h-full flex-col bg-sidebar transition-[width] duration-300 ease-out lg:flex",
          isCollapsed ? "w-16" : "w-64",
        )}
      >
        <CollapseToggle
          isCollapsed={isCollapsed}
          onToggle={() => setIsCollapsed((collapsed) => !collapsed)}
        />

        <div
          className={cn(
            "flex h-16 items-center overflow-hidden border-b border-sidebar-border transition-all duration-300",
            isCollapsed ? "justify-center px-2" : "px-5",
          )}
        >
          <Link href="/dashboard" aria-label="ConvoTrainer, go to dashboard">
            <Wordmark
              compact={isCollapsed}
              className="text-xl whitespace-nowrap text-sidebar-accent-foreground"
              accentClassName="text-sidebar-primary"
            />
          </Link>
        </div>

        <SidebarActions isCollapsed={isCollapsed} />

        <nav className="flex-1 overflow-y-auto p-2 pt-3" aria-label="Primary">
          <div className="space-y-1">{renderItems(PRIMARY_NAVIGATION)}</div>

          <div
            role="group"
            aria-labelledby="sidebar-library-label"
            data-tour="library"
            className={cn("space-y-1", isCollapsed ? "mt-3" : "mt-6")}
          >
            <p
              id="sidebar-library-label"
              className={cn(
                PANEL_LABEL,
                "px-3 pb-1 text-sidebar-muted",
                isCollapsed && "sr-only",
              )}
            >
              Library
            </p>
            {isCollapsed && (
              <div
                className="mx-2 mb-3 border-t border-sidebar-border"
                aria-hidden
              />
            )}
            {renderItems(LIBRARY_NAVIGATION)}
          </div>
        </nav>

        <div className="space-y-1 p-2">{renderItems(SECONDARY_NAVIGATION)}</div>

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
          variant="outline"
          size="icon"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!isCollapsed}
          className="absolute top-1/2 -right-3 z-20 size-6 -translate-y-1/2 rounded-full text-muted-foreground shadow-soft duration-200 hover:border-input hover:shadow-soft-md active:scale-95"
        >
          <Icon className="size-3.5" />
        </Button>
      </TooltipTrigger>
      <TooltipContent side="right" sideOffset={8}>
        {label}
      </TooltipContent>
    </Tooltip>
  );
}
