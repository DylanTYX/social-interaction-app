import type { ComponentProps, ReactNode } from "react";

import { SearchInput } from "./search-input";

/**
 * The row above every library list: find things on the left, add things on the
 * right.
 */
export function LibraryToolbar({
  search,
  filters,
  actions,
}: {
  search: ComponentProps<typeof SearchInput>;
  filters?: ReactNode;
  actions?: ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <SearchInput className="min-w-50 flex-1" {...search} />
      {filters}
      {actions && (
        <div className="ml-auto flex flex-wrap items-center gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
