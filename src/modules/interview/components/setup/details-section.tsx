"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

import { Button } from "@/shared/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/shared/components/ui/collapsible";

/** The closed-by-default last part of a card. */
export function DetailsSection({
  title,
  children,
}: {
  title: ReactNode;
  children: ReactNode;
}) {
  return (
    <Collapsible className="border-t border-border pt-4">
      <CollapsibleTrigger asChild>
        <Button
          type="button"
          variant="ghost"
          size="inline"
          className="group flex w-full justify-between rounded-sm text-left whitespace-normal hover:bg-transparent"
        >
          {title}
          <ChevronDown
            className="text-muted-foreground transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
            aria-hidden
          />
        </Button>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
