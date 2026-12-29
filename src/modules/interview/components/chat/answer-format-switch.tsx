import { Code2, type LucideIcon } from "lucide-react";

import { ChoiceChip } from "@/shared/components/ui/choice-chip";

/** Choose between answering in words and writing code, per question. */
export function AnswerFormatSwitch({
  wordsLabel,
  wordsIcon: WordsIcon,
  writingCode,
  onWritingCodeChange,
}: {
  wordsLabel: string;
  wordsIcon: LucideIcon;
  writingCode: boolean;
  onWritingCodeChange: (writingCode: boolean) => void;
}) {
  return (
    <div className="mb-3 flex items-center gap-2">
      <ChoiceChip
        selected={!writingCode}
        onClick={() => onWritingCodeChange(false)}
        icon={<WordsIcon className="h-3.5 w-3.5 shrink-0" />}
      >
        {wordsLabel}
      </ChoiceChip>
      <ChoiceChip
        selected={writingCode}
        onClick={() => onWritingCodeChange(true)}
        icon={<Code2 className="h-3.5 w-3.5 shrink-0" />}
      >
        Write code
      </ChoiceChip>
    </div>
  );
}
