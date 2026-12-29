import { Shuffle } from "lucide-react";

import {
  DRILL_CATEGORIES,
  DRILL_GROUPS,
  type DrillCategory,
} from "@/modules/question-bank";
import { Button } from "@/shared/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from "@/shared/components/ui/select";

export type DrillTopic = DrillCategory | "all";

/** Which topic to draw from, and a way to draw again. */
export function DrillToolbar({
  topic,
  onTopicChange,
  onNewQuestion,
}: {
  topic: DrillTopic;
  onTopicChange: (topic: DrillTopic) => void;
  onNewQuestion: () => void;
}) {
  return (
    <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-3 sm:px-6">
      <Select
        value={topic}
        onValueChange={(next) => onTopicChange(next as DrillTopic)}
      >
        <SelectTrigger
          size="sm"
          aria-label="Drill topic"
          className="w-auto min-w-0 font-medium sm:min-w-56"
        >
          <SelectValue />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">All topics</SelectItem>
          {DRILL_GROUPS.map((group) => (
            <SelectGroup key={group.id}>
              <SelectSeparator />
              <SelectLabel>{group.label}</SelectLabel>
              {DRILL_CATEGORIES.filter(
                (category) => category.group === group.id,
              ).map((category) => (
                <SelectItem key={category.id} value={category.id}>
                  {category.label}
                </SelectItem>
              ))}
            </SelectGroup>
          ))}
        </SelectContent>
      </Select>
      <Button
        variant="ghost"
        size="sm"
        onClick={onNewQuestion}
        className="shrink-0 text-muted-foreground"
      >
        <Shuffle />
        New question
      </Button>
    </div>
  );
}
