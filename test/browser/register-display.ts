import { expect, type Page, type Locator } from "@playwright/test";

/** The reference keeps filters inline; columns and density have distinct popovers. */
export async function openRegisterFilters(page: Page, scope?: Locator) {
  await expect((scope ?? page).locator("[data-register-controls]").last()).toBeVisible();
}
export async function openRegisterDisplay(page: Page, scope?: Locator) {
  if (await page.locator('[data-register-popover="columns"][data-state="open"]').isVisible()) return;
  await expect(page.locator('[data-register-popover="columns"]')).toBeHidden();
  await (scope ?? page).getByRole("button", { name: /^Columns/ }).last().click();
  await expect(page.getByRole("heading", { name: "Manage Columns & Fields", exact: true })).toBeVisible();
}
export async function openRegisterDensity(page: Page) {
  await page.getByRole("button", { name: "Display", exact: true }).last().click();
  await expect(page.getByRole("heading", { name: "Table Display & Density", exact: true })).toBeVisible();
}
export async function chooseRegisterControl(page: Page, label: string, value: string) {
  if (/^sort (order|direction)$/i.test(label)) {
    const button=page.locator("[data-register-sort-direction]");
    if (!(await button.getAttribute("aria-label"))?.includes(value)) await button.click();
    return;
  }
  const control = page.getByRole("combobox", { name: label, exact: true });
  await expect(control).toBeVisible();
  if (await control.evaluate(element => element.tagName === "SELECT")) {
    const option=control.locator("option").filter({hasText:new RegExp(`^(?:.*: )?${value}$`)}).first();
    await control.selectOption(await option.getAttribute("value") ?? "");
  } else { await control.click(); await page.getByRole("option", { name: value, exact: true }).click(); }
}
export async function chooseRegisterView(page: Page, name: string) {
  await page.getByRole("button", { name, exact: true }).click();
}
