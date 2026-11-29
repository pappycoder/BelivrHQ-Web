import { test, expect, type Locator } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";

async function checkActions(footer: Locator, width: number, singleRow = false) {
  await footer.scrollIntoViewIfNeeded();
  const boxes = await footer.locator('[data-form-actions] :is(button,a[data-slot="button"])').evaluateAll(elements =>
    elements.filter(el => el.getClientRects().length).map(el => {
      const r = el.getBoundingClientRect();
      return { x: r.x, y: r.y, width: r.width, height: r.height, text: el.textContent?.trim() };
    }));
  expect(boxes.length).toBeGreaterThan(0);
  for (const box of boxes) {
    expect(box.x, box.text).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, box.text).toBeLessThanOrEqual(width + 1);
    expect(box.height, box.text).toBeGreaterThanOrEqual(39);
    for (const other of boxes) {
      if (other === box) continue;
      const intersection = Math.min(box.x + box.width, other.x + other.width) - Math.max(box.x, other.x);
      const vertical = Math.min(box.y + box.height, other.y + other.height) - Math.max(box.y, other.y);
      expect(intersection > 1 && vertical > 1, `${box.text} overlaps ${other.text}`).toBe(false);
    }
  }
  const rightEdge = await footer.evaluate(el => el.getBoundingClientRect().right - parseFloat(getComputedStyle(el).paddingRight));
  expect(Math.abs(Math.max(...boxes.map(b => b.x + b.width)) - rightEdge)).toBeLessThan(2);
  if (singleRow) expect(Math.max(...boxes.map(b => b.y)) - Math.min(...boxes.map(b => b.y))).toBeLessThan(2);
}

for (const mode of ["light", "dark"] as const) {
  for (const width of [390, 922, 1440]) {
    test(`sermon action row ${mode} at ${width}px`, async ({ page, context }, testInfo) => {
      await registerVisualSession(context);
      await context.addInitScript(theme => localStorage.setItem("theme", theme), mode);
      await page.setViewportSize({width, height: 1000});
      let sermon = {sermonId: "sermon-a", branchId: "branch-a", title: "Grace Faithfully", sermonDate: "2026-11-29", tags: [] as string[], speaker: "Pastor Ada", audioUrl: "https://example.test/audio.mp3", videoUrl: null};
      const writes: Record<string, unknown>[] = [];
      let release!: () => void;
      const pending = new Promise<void>(resolve => { release = resolve; });
      await context.route("**/api/backend/sermons/edit/options", route => route.fulfill({json: {success: true, data: {speakers: [], series: []}}}));
      await context.route("**/api/backend/sermons/sermon-a", async route => {
        if (route.request().method() === "PATCH") {
          const body = route.request().postDataJSON();
          writes.push(body);
          await pending;
          sermon = {...sermon, ...body};
        }
        await route.fulfill({json: {success: true, data: sermon}});
      });
      await page.goto("/library/sermons/sermon-a/edit");
      const title = page.getByLabel("Title", {exact: false}).first();
      const footer = page.locator('[data-paper-page-footer]');
      await checkActions(footer, width, width >= 922);
      await title.fill("Grace Faithfully — draft");
      const submit = footer.locator('button[type="submit"]');
      expect(await submit.evaluate(button => (button as HTMLButtonElement).form?.matches('[data-sermon-editor]'))).toBe(true);
      await footer.getByRole("button", {name: "Next", exact: true}).click();
      await expect(submit).toHaveText("Save Audio");
      await checkActions(footer, width, width >= 922);
      await page.screenshot({path: testInfo.outputPath("audio-actions.png"), animations: "disabled"});
      await footer.getByRole("button", {name: "Next", exact: true}).click();
      await expect(submit).toHaveText("Save Video");
      await checkActions(footer, width, width >= 922);
      await footer.getByRole("button", {name: "Back", exact: true}).click();
      await expect(submit).toHaveText("Save Audio");
      await footer.getByRole("button", {name: "Back", exact: true}).click();
      await expect(submit).toHaveText("Save Details");
      await expect(page.locator('[data-paper-discard]')).toHaveCount(0);
      await expect(title).toHaveValue("Grace Faithfully — draft");
      await submit.click();
      await expect.poll(() => writes.length).toBe(1);
      await expect(submit).toBeDisabled();
      await expect(submit).toHaveText("Saving…");
      await expect(page.getByText("Saving details…", {exact: true})).toHaveCount(0);
      await expect(page.getByText(/The record updates only when you save|This preview has not been saved|Editing details\. Details/)).toHaveCount(0);
      await page.screenshot({path: testInfo.outputPath("saving-actions.png"), animations: "disabled"});
      release();
      await expect(submit).toBeEnabled();
      expect(writes[0]).toMatchObject({title: "Grace Faithfully — draft"});
      await title.fill("A separate unsaved draft");
      await footer.getByRole("button", {name: "Next", exact: true}).click();
      await expect(submit).toHaveText("Save Audio");
      await submit.click();
      await expect.poll(() => writes.length).toBe(2);
      expect(writes[1]).toEqual({audioUrl: "https://example.test/audio.mp3"});
      await expect(submit).toBeEnabled();
      await footer.getByRole("button", {name: "Back", exact: true}).click();
      await expect(title).toHaveValue("A separate unsaved draft");
      await expect(page.locator('[data-paper-discard]')).toHaveCount(0);
    });
  }
}

for (const width of [390, 922]) {
  for (const [path, action] of [
    ["/people/members/new", "Create member"],
    ["/gatherings/events/new", "Create event"],
    ["/operations/assets/new", "Register Asset"],
    ["/library/sermons/new", "Create sermon"],
    ["/library/forms/new", "Create form"],
  ]) {
    test(`${action} footer wraps cleanly at ${width}px`, async ({page, context}, testInfo) => {
      await registerVisualSession(context);
      await page.setViewportSize({width, height: 1000});
      await context.route("**/api/backend/sermons/new/options", route => route.fulfill({json: {success: true, data: {speakers: [], series: []}}}));
      await page.goto(path);
      const footer = page.locator('[data-paper-page-footer]').last();
      await expect(footer.getByRole("button", {name: action, exact: true})).toBeVisible();
      await checkActions(footer, width, width >= 922);
      const cancel = footer.getByText("Cancel", {exact: true});
      if (await cancel.count()) {
        const save = footer.getByRole("button", {name: action, exact: true});
        expect(await cancel.evaluate((element, button) => !!(element.compareDocumentPosition(button as Node) & Node.DOCUMENT_POSITION_FOLLOWING), await save.elementHandle())).toBe(true);
      }
      await page.screenshot({path: testInfo.outputPath("actions.png"), animations: "disabled"});
    });
  }
}
