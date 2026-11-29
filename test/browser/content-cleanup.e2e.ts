import { expect, test } from "@playwright/test";
import { detailDesignFixture, detailRoutes } from "../fixtures/detail-design";

for (const theme of ["light", "dark"]) for (const width of [390, 1440]) {
  test(`clean detail content and visitor kanban at ${width}px in ${theme}`, async ({ page, context }, info) => {
    test.setTimeout(600000);
    const state = await detailDesignFixture(context);
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await page.setViewportSize({ width, height: 1000 });
    const visitor = { id: "record-a", memberId: "member-a", churchId: "church-a", branchId: "branch-a", firstName: "Grace", lastName: "Adeyemi", firstVisitDate: "2026-11-29", memberSince: "2026-11-29", followUpStatus: "new", createdAt: "2026-11-29", updatedAt: "2026-11-29" };
    const moves: unknown[] = [];
    await context.route("**/api/backend/visitors**", route => {
      const request = route.request();
      const path = new URL(request.url()).pathname.replace("/api/backend", "");
      if (path === "/visitors/record-a" && request.method() === "PATCH") {
        moves.push(request.postDataJSON()); Object.assign(visitor, request.postDataJSON());
        return route.fulfill({ json: { success: true, data: visitor } });
      }
      if (path !== "/visitors") return route.fallback();
      return route.fulfill({ json: { success: true, data: { data: [visitor], meta: { total: 1, page: 1, totalPages: 1 } } } });
    });
    await context.route("**/api/backend/pastoral/life-events**", route => route.fulfill({ json: { success: true, data: { data: [{ ...visitor, memberFirstName: "Grace", memberLastName: "Adeyemi", date: new Date().toISOString(), type: "birthday", notified: false }], meta: { total: 1 } } } }));
    const removed = /API aggregate|Record attribute|page-capped|live · not stored|legacy tiers board|Recent giving from loaded records/;
    for (const [id, path] of detailRoutes) {
      await page.goto(path);
      await expect(page.locator("[data-detail-header]")).toBeVisible();
      await expect(page.locator("main")).not.toContainText(removed);
      if (id === "member") { await page.getByRole("tab", { name: "Giving", exact: true }).click(); await expect(page.locator("main")).not.toContainText(removed); }
    }
    for (const [id, path] of [["segments", "/people/segments"], ["care", "/people/pastoral/care"], ["risk", "/people/pastoral/risk"]]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      await expect(page.locator("main")).not.toContainText(removed);
      await expect(page.getByRole("button", { name: /New segment|Describe it|Reach out/ })).toHaveCount(0);
      if (id === "segments") await expect(page.getByRole("link", { name: "Open the directory" })).toBeVisible();
      if (id === "care") await expect(page.getByRole("link", { name: /Today/ })).toBeVisible();
      if (id === "risk") await expect(page.getByRole("button", { name: /Grace Adeyemi/ }).first()).toBeVisible();
      await page.screenshot({ path: info.outputPath(`${id}-${theme}-${width}.png`), fullPage: true, animations: "disabled" });
    }
    await page.goto("/people/visitors");
    await expect(page.getByRole("button", { name: "Kanban", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".follow-up-tour-card")).toHaveCount(1);
    await expect(page.locator("[data-register-count]").first()).toHaveText("1 record");
    await expect(page.locator(".follow-up-tour-card").getByRole("link", { name: "Grace Adeyemi" })).toHaveAttribute("href", "/people/visitors/record-a");
    const select = page.getByRole("combobox", { name: "Status for Grace" });
    await select.selectOption("contacted");
    const dialog = page.getByRole("dialog", { name: "Update follow-up status?" });
    await expect(dialog).toBeVisible(); expect(moves).toEqual([]);
    await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
    await expect(select).toHaveValue("new");
    await select.selectOption("contacted");
    await dialog.getByRole("button", { name: "Confirm action", exact: true }).click();
    await expect(select).toHaveValue("contacted"); expect(moves).toEqual([{ followUpStatus: "contacted" }]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(2);
    await page.screenshot({ path: info.outputPath(`pipeline-${theme}-${width}.png`), fullPage: true, animations: "disabled" });
    await page.getByRole("button", { name: "List view", exact: true }).click();
    await expect(page.locator('[data-list-table="people-visitors-1"]')).toBeVisible();
    await page.getByRole("button", { name: "Card view", exact: true }).click();
    await expect(page.getByRole("link", { name: /Grace Adeyemi/ }).first()).toBeVisible();
    await page.goto("/people/visitors/follow-up");
    await expect(page.getByRole("button", { name: "Kanban board", exact: true })).toHaveAttribute("aria-pressed", "true");
    await expect(page.locator(".follow-up-tour-card")).toHaveCount(1);
    expect(errors).toEqual([]); expect(state.writes).toEqual([]);
  });
}

test("read-only visitor pipeline keeps record links without stage controls", async ({ page, context }) => {
  const state = await detailDesignFixture(context);
  const errors: string[] = []; page.on("pageerror", error => errors.push(error.message));
  await context.route("**/api/backend/profiles/me", route => route.fulfill({ json: { success: true, data: { profileId: "profile-a", churchId: "church-a", branchId: "branch-a", firstName: "Read", lastName: "Only", role: ["secretary"], status: "active", isAdminHq: false, permissions: ["visitors:list:read"], planFeatures: [] } } }));
  await page.goto("/people/visitors");
  await expect(page.getByRole("button", { name: "Kanban", exact: true })).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".follow-up-tour-card").getByRole("link", { name: "Grace Adeyemi" })).toBeVisible();
  await expect(page.getByRole("combobox", { name: "Status for Grace" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Drag Grace" })).toHaveCount(0);
  expect(errors).toEqual([]); expect(state.writes).toEqual([]);
});
