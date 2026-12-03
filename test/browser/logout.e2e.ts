import { expect, test } from "@playwright/test";
import { assistantFixture } from "../fixtures/assistant";

for (const width of [390, 1440]) test(`sign out shows one confirmation at ${width}px`, async ({ page, context }) => {
  await assistantFixture(context);
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/support");
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Sign out", exact: true }).click();
  await expect(page.locator("[data-sonner-toast]")).toHaveCount(1);
  await expect(page.locator("[data-sonner-toast]")).toContainText("Logged out successfully");
  await expect(page.getByText("Signed out. See you soon.", { exact: true })).toHaveCount(0);
  await expect(page.locator("[data-sonner-toast] button[data-close-button]")).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
});
