import { CommandPalette } from "./command-palette";
import { MobileNav } from "./mobile-nav";
import { Sidebar } from "./sidebar";

/** The application chrome. `main` is the only element that scrolls. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div
      data-app-shell
      className="relative flex h-dvh overflow-hidden bg-background"
    >
      <Sidebar />
      {/* The bottom padding clears the fixed mobile bar. */}
      <main className="h-dvh min-h-0 flex-1 overflow-y-auto overscroll-contain pb-20 lg:pb-0">
        {children}
      </main>
      <MobileNav />
      <CommandPalette />
    </div>
  );
}
