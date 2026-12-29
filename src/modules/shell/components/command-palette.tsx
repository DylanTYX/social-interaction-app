"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

import { OPEN_COMMAND_PALETTE_EVENT } from "@/modules/shell/client/command-palette-events";
import {
  PALETTE_COMMANDS,
  PALETTE_GROUPS,
  type PaletteCommand,
} from "@/modules/shell/client/palette-commands";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/shared/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Kbd } from "@/shared/components/ui/kbd";

/** Plain substring matching: cmdk's fuzzy default finds "Sessions" for "ss". */
function matches(value: string, search: string, keywords?: string[]): number {
  const haystack = [value, ...(keywords ?? [])].join(" ").toLowerCase();
  return haystack.includes(search.trim().toLowerCase()) ? 1 : 0;
}

function isTypingInto(target: EventTarget | null): boolean {
  return (
    target instanceof HTMLElement &&
    (target.tagName === "INPUT" ||
      target.tagName === "TEXTAREA" ||
      target.isContentEditable)
  );
}

/** Jump to any page or action. Opens with ⌘K, Ctrl+K or `/`. */
export function CommandPalette() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const isCmdK =
        (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k";
      const isSlash = event.key === "/" && !isTypingInto(event.target);
      if (!isCmdK && !isSlash) return;
      event.preventDefault();
      setQuery("");
      setOpen((current) => !current);
    };
    const onOpenEvent = () => {
      setQuery("");
      setOpen(true);
    };

    window.addEventListener("keydown", onKeyDown);
    window.addEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener(OPEN_COMMAND_PALETTE_EVENT, onOpenEvent);
    };
  }, []);

  const run = (command: PaletteCommand) => {
    setOpen(false);
    router.push(command.href);
    if (command.event) window.dispatchEvent(new Event(command.event));
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent
        showCloseButton={false}
        aria-describedby={undefined}
        className="top-[14vh] translate-y-0 gap-0 overflow-hidden p-0 sm:max-w-xl"
      >
        <DialogTitle className="sr-only">Search pages and actions</DialogTitle>
        <Command filter={matches} loop={false} label="Pages and actions">
          <CommandInput
            value={query}
            onValueChange={setQuery}
            placeholder="Search pages and actions…"
            className="h-14 text-base sm:text-sm"
            wrapperClassName="h-14 gap-3 px-4"
          />
          <CommandList className="max-h-[min(24rem,56vh)] p-1">
            <CommandEmpty className="px-6 py-10">
              <p className="font-medium text-foreground">
                Nothing matches &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-muted-foreground">
                Try a page name, such as Sessions or Resumes.
              </p>
            </CommandEmpty>
            {PALETTE_GROUPS.map((group) => (
              <CommandGroup key={group.id} heading={group.label}>
                {PALETTE_COMMANDS.filter(
                  (command) => command.group === group.id,
                ).map((command) => (
                  <PaletteItem
                    key={command.id}
                    command={command}
                    onRun={() => run(command)}
                  />
                ))}
              </CommandGroup>
            ))}
          </CommandList>
        </Command>
        <ShortcutHints />
      </DialogContent>
    </Dialog>
  );
}

function PaletteItem({
  command,
  onRun,
}: {
  command: PaletteCommand;
  onRun: () => void;
}) {
  const Icon = command.icon;
  return (
    <CommandItem
      value={command.label}
      keywords={command.keywords ? [command.keywords] : undefined}
      onSelect={onRun}
      className="group gap-3 rounded-lg px-3 py-2 text-foreground/80 data-[selected=true]:bg-primary-subtle data-[selected=true]:text-primary-emphasis"
    >
      <Icon className="text-muted-foreground/70 group-data-[selected=true]:text-primary" />
      <span className="min-w-0 flex-1 truncate font-medium">
        {command.label}
      </span>
      {command.hint && (
        <span className="text-xs text-muted-foreground">{command.hint}</span>
      )}
      <Kbd aria-hidden className="invisible group-data-[selected=true]:visible">
        ↵
      </Kbd>
    </CommandItem>
  );
}

function ShortcutHints() {
  return (
    <div className="flex items-center justify-between gap-4 border-t border-border bg-muted/50 px-4 py-2.5 text-xs text-muted-foreground">
      <div className="flex items-center gap-4">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd>
          Move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>↵</Kbd>
          Open
        </span>
        <span className="hidden items-center gap-1.5 sm:flex">
          <Kbd>esc</Kbd>
          Close
        </span>
      </div>
      <span className="hidden items-center gap-1.5 sm:flex">
        Open anywhere with
        <Kbd>⌘K</Kbd>
        or
        <Kbd>/</Kbd>
      </span>
    </div>
  );
}
