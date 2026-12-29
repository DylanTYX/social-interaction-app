"use client";

import { LogOut } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  getDisplayName,
  useCurrentUser,
} from "@/modules/auth/hooks/use-current-user";
import { InitialsAvatar } from "@/shared/components/initials-avatar";
import { Button } from "@/shared/components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/shared/components/ui/tooltip";
import { cn } from "@/shared/lib/utils";
import { getSupabaseBrowserClient } from "@/shared/supabase/client";

/** The signed-in user, with a link to settings and a sign-out button. */
export function SidebarAccount({ isCollapsed }: { isCollapsed: boolean }) {
  const router = useRouter();
  const { user } = useCurrentUser();
  const displayName = getDisplayName(user);

  const handleSignOut = async () => {
    await getSupabaseBrowserClient().auth.signOut();
    router.replace("/auth/login");
    router.refresh();
  };

  return (
    <div className="border-t border-sidebar-border p-2">
      <div
        className={cn(
          "flex items-center gap-3 rounded-lg p-2",
          isCollapsed && "justify-center",
        )}
      >
        <Link
          href="/dashboard/settings"
          className="shrink-0 rounded-full transition-opacity hover:opacity-90"
          aria-label="Account settings"
        >
          {/* The avatar's usual navy would vanish against the sidebar. */}
          <InitialsAvatar
            name={displayName}
            size="sm"
            tone="you"
            className="bg-white text-navy"
          />
        </Link>
        {!isCollapsed && (
          <>
            <Link
              href="/dashboard/settings"
              className="min-w-0 flex-1 transition-opacity hover:opacity-80"
            >
              <p className="truncate text-sm font-medium text-sidebar-accent-foreground">
                {displayName}
              </p>
              <p className="truncate text-xs text-sidebar-muted">
                {user?.email ?? "Signed in"}
              </p>
            </Link>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => void handleSignOut()}
                  aria-label="Sign out"
                  className="size-7 text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
                >
                  <LogOut />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right">Sign out</TooltipContent>
            </Tooltip>
          </>
        )}
      </div>
    </div>
  );
}
