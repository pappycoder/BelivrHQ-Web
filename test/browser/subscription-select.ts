import { expect, type Page } from "@playwright/test";

/** Exercise the same keyboard-accessible glass dropdown customers use. */
export async function selectSubscriptionOption(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  const name = value === "annual" ? "Yearly · save 5%" : value === "monthly" ? "Monthly" : value;
  await page.getByRole("option", { name, exact: true }).click();
}

export async function expectSubscriptionOptions(page: Page, label: string, values: string[]) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await expect(page.getByRole("option")).toHaveText(values);
  await page.keyboard.press("Escape");
}
