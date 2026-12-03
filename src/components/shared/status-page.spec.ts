import { expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { StatusPage } from "./status-page";
import { PageError } from "./page-error";

it("provides distinct, actionable recovery for actual application failure states", () => {
  for (const [kind, heading] of [["missing", "We couldn’t find that page"], ["forbidden", "Access denied"], ["offline", "Offline access is temporarily unavailable"], ["error", "Let’s get you back on track"]] as const) {
    const html = renderToStaticMarkup(createElement(StatusPage, { kind }));
    expect(html).toContain(heading);
    expect(html).toContain(`aria-labelledby="status-${kind}-title"`);
    expect(html).toContain('href="/help/contact-support"');
  }
});
it("keeps root-layout failure details private and supplies an actionable recovery", () => {
  const html = renderToStaticMarkup(createElement(PageError, { error: new Error("private database connection value") }));
  expect(html).toContain("Try again");
  expect(html).not.toContain("private database");
  expect(html).not.toContain("We have been notified");
});
