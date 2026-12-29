import { AppShell } from "@/modules/shell/components/app-shell";

/** The interview pages that keep the sidebar; the live interview does not. */
export default function SimulateShellLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AppShell>{children}</AppShell>;
}
