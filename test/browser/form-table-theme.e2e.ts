import { test, expect, type Locator } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";

async function expectDarkSurface(locator: Locator, dark: boolean) {
  const rgb = await locator.evaluate(el => getComputedStyle(el).backgroundColor);
  const channels = rgb.match(/[\d.]+/g)!.slice(0, 3).map(Number);
  expect(channels.every(value => dark ? value < 100 : value > 200), rgb).toBe(true);
}

for (const mode of ["light", "dark"] as const) {
  for (const accent of [
    { name: "Terracotta", light: "rgb(194, 84, 45)", dark: "rgb(224, 122, 82)" },
    { name: "Sky", light: "rgb(61, 107, 125)", dark: "rgb(127, 176, 194)" },
  ]) {
    test(`${mode} tables, forms and recurrence use ${accent.name}`, async ({ page, context }, testInfo) => {
      await registerVisualSession(context);
      page.on("dialog", dialog => dialog.accept());
      await context.addInitScript(theme => localStorage.setItem("theme", theme), mode);
      await context.route("**/api/backend/events/event-a", route => route.fulfill({ json: { success: true, data: {
        eventId: "event-a", title: "Community Sunday", recurrence: "weekly", type: "service",
        startDate: "2026-11-29T10:00:00Z", endDate: null, location: "Main Hall", isFree: true,
      } } }));
      await context.route("**/api/backend/events/event-a/attendance", route => route.fulfill({ json: { success: true, data: [] } }));
      await page.goto("/settings/appearance");
      await page.getByRole("button", { name: accent.name, exact: true }).click();
      await expect(page.getByRole("button", { name: accent.name, exact: true })).toHaveAttribute("aria-pressed", "true");
      await expect(page.locator("html")).toHaveClass(mode === "dark" ? /dark/ : /light/);
      const color = accent[mode];

      await page.goto("/people/families");
      const register = page.locator("[data-unified-register]").first();
      await expect(register.locator("tbody tr").first()).toBeVisible();
      await expectDarkSurface(register.locator("tbody tr").first(), mode === "dark");
      await expect(page.locator('[data-register-header-tools] button[aria-pressed="true"]')).toHaveCSS("background-color", color);
      await expect(page.getByRole("button", { name: "New household", exact: true })).toHaveCSS("background-color", color);
      // The accent must update on a live theme flip, without a reload.
      await page.getByRole("button", {name: "Toggle theme", exact: true}).click();
      await expect(page.getByRole("button", { name: "New household", exact: true })).toHaveCSS("background-color", accent[mode === "dark" ? "light" : "dark"]);
      await page.getByRole("button", {name: "Toggle theme", exact: true}).click();
      await expect(page.getByRole("button", { name: "New household", exact: true })).toHaveCSS("background-color", color);
      await register.getByRole("checkbox").first().click();
      await expect(register.getByRole("checkbox").first()).toHaveCSS("background-color", color);
      await page.screenshot({path: testInfo.outputPath("table.png"), animations: "disabled"});
      // Clear the row selection to expose display controls again.
      await register.getByRole("checkbox").first().click();
      await page.getByRole("button", { name: "Display", exact: true }).click();
      const display = page.locator('[data-register-popover="display"]');
      await expectDarkSurface(display, mode === "dark");
      await expect(display.locator('button[aria-pressed="true"]').first()).toHaveCSS("background-color", color);
      await page.screenshot({path: testInfo.outputPath("display.png"), animations: "disabled"});
      await page.keyboard.press("Escape");
      await page.getByRole("button", { name: "New household", exact: true }).click();
      const dialog = page.getByRole("dialog");
      await expectDarkSurface(dialog, mode === "dark");
      await expectDarkSurface(dialog.getByLabel("Family Name", { exact: false }), mode === "dark");
      await expect(dialog.getByRole("button", { name: "Add Family", exact: true })).toHaveCSS("background-color", color);
      await dialog.getByRole("button", { name: "Add Family", exact: true }).click();
      await expect(page.locator('[data-sonner-toast][data-type="error"]')).toBeVisible();
      await page.screenshot({path: testInfo.outputPath("modal.png"), animations: "disabled"});
      await page.setViewportSize({width: 390, height: 844});
      await expectDarkSurface(dialog, mode === "dark");
      const bounds = await dialog.boundingBox();
      expect(bounds!.x).toBeGreaterThanOrEqual(0);
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(391);
      await page.screenshot({path: testInfo.outputPath("modal-mobile.png"), animations: "disabled"});
      await page.setViewportSize({width: 1280, height: 900});

      await page.goto("/gatherings/attendance/services");
      await page.getByRole("button", { name: "Add service", exact: true }).first().click();
      const service = page.getByRole("dialog");
      const weekly = service.getByRole("button", { name: "Every week", exact: true });
      await expect(weekly).toHaveAttribute("aria-pressed", "true");
      await expect(weekly).toHaveCSS("background-color", color);
      const range = service.getByRole("button", { name: "Date range", exact: true });
      await range.click();
      await expect(range).toHaveAttribute("aria-pressed", "true");
      await expect(range).toHaveCSS("background-color", color);
      await expect(weekly).toHaveAttribute("aria-pressed", "false");
      await page.screenshot({path: testInfo.outputPath("service.png"), animations: "disabled"});

      for (const path of ["/gatherings/events/new", "/gatherings/events/event-a/edit"]) {
        await page.goto(path);
        const form = page.locator('[data-paper-form="page"]');
        await expectDarkSurface(form, mode === "dark");
        const everyWeek = form.getByRole("button", { name: "Every week", exact: true });
        if (path.endsWith("/edit")) await expect(everyWeek).toHaveAttribute("aria-pressed", "true");
        await everyWeek.click();
        await expect(everyWeek).toHaveAttribute("aria-pressed", "true");
        await expect(everyWeek).toHaveCSS("background-color", color);
        const oneTime = form.getByRole("button", { name: "One-time", exact: true });
        await oneTime.click();
        await expect(oneTime).toHaveCSS("background-color", color);
        await expect(everyWeek).toHaveAttribute("aria-pressed", "false");
        await page.screenshot({path: testInfo.outputPath(path.endsWith("/edit") ? "event-edit.png" : "event-create.png"), animations: "disabled"});
      }
      await page.goto("/gatherings/events/event-a");
      await page.getByRole("tablist", { name: "Gathering workspace" }).getByRole("tab", { name: "People", exact: true }).click();
      const activeTab = page.locator('[data-slot="tabs-list"] [data-slot="tabs-trigger"][data-state="active"]').first();
      await expect(activeTab).toHaveCSS("background-color", color);
      await page.screenshot({path: testInfo.outputPath("event-tabs.png"), animations: "disabled"});
    });
  }
}
