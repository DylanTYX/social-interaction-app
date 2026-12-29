import { describe, expect, it } from "vitest";

import {
  isLinkActive,
  isNavItemActive,
  PRIMARY_NAVIGATION,
  SECONDARY_NAVIGATION,
  taskPageFor,
} from "./navigation";

const ITEMS = [...PRIMARY_NAVIGATION, ...SECONDARY_NAVIGATION];
const PAGES = ITEMS.flatMap(({ href, pages }) =>
  pages ? pages.map((page) => page.href) : [href],
);

describe("isNavItemActive", () => {
  it.each(PAGES)("lights exactly one section on %s", (pathname) => {
    expect(
      ITEMS.filter((item) => isNavItemActive(pathname, item)),
    ).toHaveLength(1);
  });

  it("lights a section on any of its pages", () => {
    const lit = (pathname: string) =>
      ITEMS.find((item) => isNavItemActive(pathname, item))?.name;
    expect(lit("/dashboard/sessions")).toBe("Progress");
    expect(lit("/dashboard/sessions/compare")).toBe("Progress");
    expect(lit("/dashboard/resumes")).toBe("Library");
  });

  it("does not light Home on every page under it", () => {
    expect(isLinkActive("/dashboard/drills", "/dashboard")).toBe(false);
  });

  it("does not match a sibling that merely starts the same way", () => {
    expect(
      isLinkActive("/dashboard/resumes-archive", "/dashboard/resumes"),
    ).toBe(false);
  });

  it("lights nothing during an interview", () => {
    expect(ITEMS.some((item) => isNavItemActive("/simulate/chat", item))).toBe(
      false,
    );
  });
});

describe("sections", () => {
  it("open on their first page", () => {
    for (const { href, pages } of ITEMS) {
      if (pages) expect(pages[0].href).toBe(href);
    }
  });
});

describe("taskPageFor", () => {
  it("gives a page reached for one task a way back", () => {
    expect(taskPageFor("/simulate/report/abc")).toMatchObject({
      title: "Report",
      backHref: "/dashboard/sessions",
    });
    expect(taskPageFor("/simulate/setup")?.backHref).toBe("/dashboard");
  });

  it("leaves the main pages alone", () => {
    for (const pathname of PAGES) expect(taskPageFor(pathname)).toBeNull();
  });
});
