import { expect, test } from "@playwright/test";
import { fixture as intakeSession } from "../fixtures/intake-register";
import { registerVisualSession } from "../fixtures/register-visual-session";

for (const width of [1440, 1920, 2560]) {
  test(`desktop register uses the available width at ${width}px`, async ({ page, context }) => {
    await registerVisualSession(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/people/members");
    await expect(page.locator("[data-unified-register] tbody td").first()).toBeVisible();
    const bounds = await page.locator("#main-content").evaluate(main => {
      const rect = main.getBoundingClientRect();
      const parentElement = main.parentElement!;
      const parent = parentElement.getBoundingClientRect();
      const style = getComputedStyle(parentElement);
      const leftPadding = parseFloat(style.paddingLeft);
      const rightPadding = parseFloat(style.paddingRight);
      return { ratio: rect.width / (parent.width - leftPadding - rightPadding), left: rect.left - parent.left - leftPadding, right: parent.right - rect.right - rightPadding };
    });
    expect(bounds.ratio).toBeGreaterThan(.89);
    expect(bounds.ratio).toBeLessThan(.91);
    expect(Math.abs(bounds.left - bounds.right)).toBeLessThan(2);
    await expect(page.locator("[data-unified-register] table")).toHaveCSS("font-size", "14px");
    await page.screenshot({ path: `/tmp/register-audit/readability-members-${width}.png`, fullPage: true });
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

for (const width of [1440, 390]) {
  for (const route of ["/gatherings/events/list", "/gatherings/attendance/records", "/giving/donations"]) {
    test(`date filter matches other filters on ${route} at ${width}px`, async ({ page, context }) => {
      await registerVisualSession(context);
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(route);
      const date = page.getByRole("button", { name: "Date range", exact: true });
      await expect(date).toBeVisible();
      const filter = page.locator('[data-register-controls] select, [data-register-controls] [data-slot="select-trigger"]').first();
      for (const property of ["height", "border-radius", "border-top-color", "background-color", "font-size", "font-family"]) {
        const value = await filter.evaluate((el, prop) => getComputedStyle(el).getPropertyValue(prop), property);
        await expect(date).toHaveCSS(property, value);
      }
      await date.click();
      await expect(page.getByRole("button", { name: "Apply dates", exact: true })).toBeVisible();
      await page.screenshot({ path: `/tmp/register-audit/readability-date-${route.replaceAll("/", "-")}-${width}.png`, fullPage: true });
      await page.getByRole("button", { name: "Clear dates", exact: true }).click();
      await expect(date).toHaveAttribute("data-register-filter-active", "false");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}

for (const width of [1440, 390]) {
  for (const kind of ["members", "visitors"]) {
    test(`intake switch for ${kind} at ${width}px`, async ({ page, context }) => {
      await intakeSession(context);
      await page.setViewportSize({ width, height: 1000 });
      await page.goto(`/people/${kind}`);
      const tabs = page.getByRole("tablist", { name: "Records and pending registrations" });
      const records = tabs.getByRole("tab", { name: "Records", exact: true });
      const pending = tabs.getByRole("tab", { name: /^Pending registrations/ });
      await expect(records).toHaveAttribute("aria-selected", "true");
      await expect(tabs).toHaveCSS("border-radius", "8px");
      await expect(records).toHaveCSS("background-color", "rgb(255, 255, 255)");
      const bounds = await tabs.boundingBox();
      const main = await page.locator("#main-content").boundingBox();
      expect(bounds!.width).toBeLessThan(main!.width);
      await records.focus();
      await records.press("ArrowRight");
      await expect(pending).toHaveAttribute("aria-selected", "true");
      await expect(pending).toHaveCSS("background-color", "rgb(255, 255, 255)");
      await expect(page.locator("[data-unified-register] table")).toBeVisible();
      await page.screenshot({ path: `/tmp/register-audit/readability-intake-${kind}-${width}.png`, fullPage: true });
      await records.click();
      await expect(records).toHaveAttribute("aria-selected", "true");
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    });
  }
}

test("mobile Actions heading stays within its pinned column", async ({ page, context }) => {
  await registerVisualSession(context);
  await page.setViewportSize({ width: 390, height: 1000 });
  await page.goto("/admin/permissions");
  const heading = page.locator('th[data-register-pin="actions"]');
  await expect(heading).toBeVisible();
  const bounds = await heading.evaluate(cell => {
    const outer = cell.getBoundingClientRect();
    const label = cell.querySelector(".register-actions-heading")!.getBoundingClientRect();
    return { left: label.left - outer.left, right: outer.right - label.right };
  });
  expect(bounds.left).toBeGreaterThanOrEqual(7);
  expect(bounds.right).toBeGreaterThanOrEqual(7);
});
