import { Plus } from "lucide-react";
import Link from "next/link";

import { Button } from "@/shared/components/ui/button";

/** The action in the header of every page that leads to an interview. */
export function NewInterviewButton() {
  return (
    <Button asChild>
      <Link href="/simulate/setup">
        <Plus />
        New interview
      </Link>
    </Button>
  );
}
