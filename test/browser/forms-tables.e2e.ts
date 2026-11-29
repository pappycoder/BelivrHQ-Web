import { expect,test } from "@playwright/test";
import { openRegisterDisplay, openRegisterDensity } from "./register-display";

import { fixture } from "../fixtures/form-register";

for (const width of [390, 1000]) {
  test(`semantic register pins identity and actions inside its ${width}px scroll region`, async ({ page, context }) => {
    await fixture(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/library/forms/form-a");
    const table = page.getByRole("table", { name: "Form submissions", exact: true });
    await expect(table).toBeVisible();
    const identity = table.locator('thead [data-register-pin="identity"]');
    const actions = table.locator('thead [data-register-pin="actions"]');
    await expect(identity).toHaveCount(1);
    const first = await identity.boundingBox();
    const last = await actions.boundingBox();
    const scroll = table.locator("..");
    await expect(scroll).toHaveAttribute("tabindex", "0");
    await scroll.focus();
    await page.keyboard.press("ArrowRight");
    await scroll.evaluate(element => { element.scrollLeft = 350; });
    await expect(scroll).toHaveAttribute("data-scroll-left", "true");
    await expect.poll(async () => Math.abs((await identity.boundingBox())!.x - first!.x)).toBeLessThan(2);
    await expect.poll(async () => Math.abs((await actions.boundingBox())!.x - last!.x)).toBeLessThan(2);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/belivrhq-unified-register-${width}.png`, fullPage: true });
  });
}

test("columns, extras and density match the separate reference popovers", async ({ page, context }) => {
  await fixture(context);
  await page.goto("/library/forms/form-a");
  const table = page.getByRole("table", { name: "Form submissions", exact: true });
  await expect(table).toBeVisible();
  await expect(page.getByRole("button", { name: "Table options", exact: true })).toHaveCount(0);
  await openRegisterDensity(page);
  await page.getByRole("button", { name: "Compact Rows", exact: true }).click();
  await page.getByRole("button", { name: "Compact Cols", exact: true }).click();
  await page.keyboard.press("Escape");
  await openRegisterDisplay(page);
  await page.getByRole("searchbox", { name: "Find columns", exact: true }).fill("Team");
  await page.getByRole("checkbox", { name: "Team", exact: true }).check();
  await page.keyboard.press("Escape");
  await expect(table).toHaveAttribute("data-compact-rows", "true");
  await expect(table).toHaveAttribute("data-compact-columns", "true");
  await expect(table.getByRole("columnheader", { name: "Team", exact: true })).toBeVisible();
  await expect(table.getByRole("cell", { name: "Welcome", exact: true })).toBeVisible();
  await openRegisterDisplay(page);
  await page.getByRole("button", { name: "Restore defaults", exact: true }).click();
  await page.keyboard.press("Escape");
  await expect(table.getByRole("columnheader", { name: "Team", exact: true })).toHaveCount(0);
});

test("selected export contains only the chosen row and clearing restores search", async ({ page, context }) => {
  await fixture(context);
  await page.goto("/library/forms/form-a");
  const table = page.getByRole("table", { name: "Form submissions", exact: true });
  await expect(table).toBeVisible();
  const row = table.locator("tbody tr").filter({ hasText: "Ada Volunteer" });
  await row.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Export selected rows", exact: true }).click();
  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("menuitem", { name: "Export as CSV", exact: true }).click();
  const download = await downloadPromise;
  const stream = await download.createReadStream();
  const chunks: Buffer[] = [];
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk));
  const csv = Buffer.concat(chunks).toString();
  expect(csv).toContain("Ada Volunteer");
  expect(csv).not.toContain("Ben Volunteer");
  await page.getByRole("button", { name: "Clear selection", exact: true }).click();
  await page.getByPlaceholder("Search answers or reference…").fill("Ben");
  await expect(page.getByRole("button", { name: "Export selected rows", exact: true })).toHaveCount(0);
  await expect(table).toContainText("Ben Volunteer");
});
