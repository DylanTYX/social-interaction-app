import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

/** Out of the wizard, to the page where saved items are managed. */
export function LibraryLink({ href }: { href: string }) {
  return (
    <Button asChild variant="link" size="inline" className="gap-1">
      <Link href={href}>
        Manage in library
        <ArrowUpRight className="size-3.5" aria-hidden />
      </Link>
    </Button>
  );
}
