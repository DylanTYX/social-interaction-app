"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  isLinkActive,
  isNavItemActive,
  PRIMARY_NAVIGATION,
} from "@/modules/shell/domain/navigation";
import { cn } from "@/shared/lib/utils";

/** The pages beside this one, on sections that have more than one. */
export function SectionTabs() {
  const pathname = usePathname();
  const section = PRIMARY_NAVIGATION.find(
    (item) => item.pages && isNavItemActive(pathname, item),
  );
  if (!section?.pages) return null;

  return (
    <nav
      aria-label={section.name}
      className="mx-auto w-full max-w-270 overflow-x-auto px-5 pt-4 sm:px-6 lg:px-10 print:hidden"
    >
      <ul className="flex gap-6 border-b border-border whitespace-nowrap">
        {section.pages.map(({ name, href }) => {
          const active = isLinkActive(pathname, href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "-mb-px block border-b-2 py-3 text-sm font-medium transition-colors",
                  active
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground",
                )}
              >
                {name}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
