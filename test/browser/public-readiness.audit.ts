import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";
import { launchPlans } from "../../src/components/marketing/plans";
import { assistantFixture } from "../fixtures/assistant";
const require = createRequire(`${process.cwd()}/package.json`);

for (const width of [390, 1440]) for (const dark of [false, true]) for (const path of ["/", "/help", "/privacy-policy"]) test(`public accessibility and zero session calls: ${path} ${width}px ${dark ? "dark" : "light"}`, async ({ page, context }) => {
  await context.addInitScript(dark => {
    localStorage.setItem("theme", dark ? "dark" : "light");
    localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({ version: 1, savedAt: Date.now(), support: false, diagnostics: false }));
  }, dark);
  await page.route("**/api/backend/pricing/subscriptions?*", route => route.fulfill({ json: { success: true, data: { currency: "USD", rateUpdatedAt: null, plans: launchPlans.filter(plan => plan.id !== "enterprise").map(plan => ({ id: plan.id, monthly: plan.monthly, annual: plan.annual })) } } }));
  const calls: string[] = [];
  page.on("request", request => { if (new URL(request.url()).pathname.startsWith("/api/")) calls.push(new URL(request.url()).pathname); });
  await page.setViewportSize({ width, height: 844 });
  await page.goto(path, { waitUntil: "domcontentloaded" });
  // The home heading is visible behind the intro while its content is inert.
  // Audit the interactive page after the bounded five-second intro releases it.
  if (path === "/") {
    await expect(page.locator("[data-home-preloader]")).toHaveCount(0, { timeout: 10000 });
    await expect(page.locator("[data-home-content]")).not.toHaveAttribute("inert", "");
  }
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  // Next also registers optional system fallback faces (e.g. local Arial),
  // which may be absent on Linux. Check decoding of the bundled web faces.
  expect(await page.evaluate(async () => { await document.fonts.ready; return Array.from(document.fonts).filter(font => font.status === "error" && !font.family.endsWith(" Fallback")).map(font => font.family); })).toEqual([]);
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const violations = await page.evaluate(async () => {
    const axe = (window as unknown as { axe: typeof import("axe-core") }).axe;
    return (await axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations.map(item => ({ id: item.id, impact: item.impact, nodes: item.nodes.map(node => ({ target: node.target, summary: node.failureSummary })) }));
  });
  expect(violations).toEqual([]);
  // The anonymous catalog request is needed for real currency quotes; no
  // session/profile functions or polling belong on these static pages.
  expect(calls.filter(path => path !== "/api/backend/pricing/subscriptions")).toEqual([]);
  expect(calls.filter(path => path === "/api/backend/pricing/subscriptions").length).toBeLessThanOrEqual(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const fonts = await page.locator('link[rel="preload"][as="font"]').evaluateAll(elements => elements.map(element => element.getAttribute("href")));
  expect(fonts.length).toBeGreaterThan(0);
  expect(fonts.every(url => url?.includes(".woff2"))).toBe(true);
});

test("public-to-account navigation still restores the verified session", async ({ page, context }) => {
  await assistantFixture(context);
  let calls = 0;
  await page.route("**/api/session", route => { calls++; return route.fulfill({ json: { hasSession: true } }); });
  await page.goto("/help");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  expect(calls).toBe(0);
  // The fixture intercepts fetch at the page boundary; count actual session restoration there.
  await page.evaluate(() => {
    const original = window.fetch.bind(window);
    Object.assign(window, { sessionRestores: 0 });
    window.fetch = (input, options) => {
      if (String(input).endsWith("/api/session")) (window as unknown as { sessionRestores: number }).sessionRestores++;
      return original(input, options);
    };
  });
  await page.getByRole("link", { name: "Sign in", exact: true }).first().click();
  await expect(page).toHaveURL(/\/home$/, { timeout: 30000 });
  expect(await page.evaluate(() => (window as unknown as { sessionRestores: number }).sessionRestores)).toBe(1);
  await expect(page.getByRole("button", { name: "Open AI assistant", exact: true })).toBeVisible();
});

for (const dark of [false, true]) test(`cookie preferences accessibility ${dark ? "dark" : "light"}`, async ({ page, context }) => {
  await context.addInitScript(dark => { localStorage.setItem("theme", dark ? "dark" : "light"); }, dark);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/help");
  await page.getByRole("button", { name: "Customize", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Cookie preferences", exact: true })).toBeVisible();
  await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
  const violations = await page.evaluate(async () => (await (window as unknown as { axe: typeof import("axe-core") }).axe.run(document, { runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21aa"] } })).violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })));
  expect(violations).toEqual([]);
});
