import { Dice5, MoreHorizontal, Plus, RotateCcw } from "lucide-react";

import { Button } from "@/shared/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/shared/components/ui/dropdown-menu";

/** What can be done to the library as a whole. */
export function PersonaLibraryActions({
  isAddingRandom,
  onCreate,
  onAddRandom,
  onRestorePresets,
}: {
  isAddingRandom: boolean;
  onCreate: () => void;
  onAddRandom: () => void;
  onRestorePresets: () => void;
}) {
  return (
    <>
      <Button onClick={onCreate}>
        <Plus />
        New interviewer
      </Button>
      <Button
        variant="outline"
        onClick={onAddRandom}
        isPending={isAddingRandom}
        pendingLabel="Adding…"
      >
        <Dice5 />
        Random interviewer
      </Button>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="outline"
            size="icon"
            aria-label="More library actions"
          >
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem onSelect={onRestorePresets}>
            <RotateCcw />
            Restore presets
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
