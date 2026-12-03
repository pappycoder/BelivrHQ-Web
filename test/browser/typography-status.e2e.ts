import { expect, test } from "@playwright/test";
import { assistantFixture } from "../fixtures/assistant";

for (const width of [320, 390, 1440]) for (const dark of [false, true]) test(`typography and shared assistant at ${width}px ${dark ? "dark" : "light"}`, async ({ page, context }) => {
  await assistantFixture(context);
  await context.addInitScript(dark => {
    localStorage.setItem("theme", dark ? "dark" : "light");
    localStorage.setItem("belivrhq:paper-brand", JSON.stringify({ brand: "#7444bf", brandDark: "#bea5ff", soft: "#e9dff8", softDark: "#302044" }));
  }, dark);
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/support");
  await expect(page.locator("html")).toHaveCSS("font-size", "16px");
  const header = page.locator("[data-workspace-header]");
  expect(await page.getByRole("heading", { level: 1 }).evaluate(element => parseFloat(getComputedStyle(element).fontSize))).toBeLessThanOrEqual(28);
  await expect(header.getByRole("button", { name: "Open AI assistant" })).toHaveCSS("color", dark ? "rgb(190, 165, 255)" : "rgb(116, 68, 191)");
  await expect(header.getByRole("button", { name: "Open AI assistant" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await header.getByRole("button", { name: "Open AI assistant" }).click();
  const dialog = page.getByRole("dialog", { name: "Ask BelivrHQ" });
  const input = dialog.getByRole("textbox", { name: "Your BelivrHQ question" });
  await expect(dialog).toBeVisible();
  await input.fill("Keep this draft when I reopen the assistant");
  if (width < 768) await expect(input).toHaveCSS("font-size", "16px");
  await page.keyboard.press("Escape");
  await expect(header.getByRole("button", { name: "Open AI assistant" })).toBeFocused();
  await page.getByRole("button", { name: "Ask BelivrHQ", exact: true }).click();
  await expect(input).toHaveValue("Keep this draft when I reopen the assistant");
  await page.keyboard.press("Escape");
  await page.screenshot({ path: `/tmp/dec3-type-${width}-${dark ? "dark" : "light"}.png` });
});

for (const width of [390, 1440]) for (const dark of [false, true]) test(`custom recovery pages at ${width}px ${dark ? "dark" : "light"}`, async ({ page, context }) => {
  await context.addInitScript(dark => { localStorage.setItem("theme", dark ? "dark" : "light"); }, dark);
  await page.setViewportSize({ width, height: 844 });
  const response = await page.goto("/this-page-does-not-exist");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn’t find that page" })).toBeVisible();
  await expect(page.locator("[data-status-page] a").first()).toHaveAttribute("href", "/");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await expect(page.locator("img:not([alt])")).toHaveCount(0);
  await page.screenshot({ path: `/tmp/dec3-404-${width}-${dark ? "dark" : "light"}.png` });
  await page.goto("/offline");
  await expect(page.getByRole("heading", { name: "Offline access is temporarily unavailable" })).toBeVisible();
  await page.goto("/help/no-such-guide");
  await expect(page.getByRole("heading", { name: "We couldn’t find that guide" })).toBeVisible();
});

for (const width of [390, 1440]) test(`public typography hierarchy at ${width}px`, async ({ page }) => {
  await page.setViewportSize({ width, height: 844 });
  await page.goto("/");
  const hero = page.getByRole("heading", { level: 1 });
  const heroSize = await hero.evaluate(element => parseFloat(getComputedStyle(element).fontSize));
  expect(heroSize).toBeLessThanOrEqual(width < 640 ? 48 : 64);
  const sections = await page.locator("h2").evaluateAll(elements => elements.map(element => parseFloat(getComputedStyle(element).fontSize)));
  expect(Math.max(...sections)).toBeLessThanOrEqual(36);
  const footerSizes = await page.locator("footer h2").evaluateAll(elements => elements.map(element => parseFloat(getComputedStyle(element).fontSize)));
  expect(Math.max(...footerSizes)).toBeLessThanOrEqual(16);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `/tmp/dec3-landing-${width}.png` });
});
