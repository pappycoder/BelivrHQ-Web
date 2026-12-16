import { expect, test } from "@playwright/test";
test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.route("**/api/backend/**", route => route.fulfill({ status: 404, json: { success: false } }));
  await page.route("**/api/backend/pricing/subscriptions?*", route => route.fulfill({ json: { success: true, data: { currency: "USD", plans: [{ id: "essentials", monthly: 5, annual: 57 }, { id: "community", monthly: 10, annual: 114 }, { id: "network", monthly: 20, annual: 228 }] } } }));
});
test("analytics permission is independent; withdrawal stops events and clears attribution", async ({ page }) => {
  const events: Record<string, unknown>[] = [];
  await page.route("**/api/backend/acquisition/events", route => { events.push(route.request().postDataJSON()); return route.fulfill({ status: 202, json: { accepted: true } }); });
  await page.goto("/?utm_source=google&utm_campaign=launch");
  expect(events).toEqual([]);
  await page.getByRole("button", { name: "Customize", exact: true }).click();
  await page.getByRole("switch", { name: "Analytics", exact: true }).check();
  await page.getByRole("button", { name: "Save preferences", exact: true }).click();
  await expect.poll(() => events.length).toBe(1);
  expect(events[0]).toMatchObject({ event: "landing_visit", campaign: { source: "google", campaign: "launch" } });
  await page.locator("main").getByRole("link", { name: "Start for free", exact: true }).click();
  await expect(page.getByLabel("How did you hear about BelivrHQ?", { exact: false })).toBeVisible();
  await expect.poll(() => events.length).toBe(2);
  await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await page.getByRole("switch", { name: "Analytics", exact: true }).uncheck();
  await page.getByRole("button", { name: "Save preferences", exact: true }).click();
  expect(await page.evaluate(() => sessionStorage.getItem("belivrhq:acquisition"))).toBeNull();
});
test("public support and Enterprise enquiries provide the email without sign-in", async ({ page }) => {
  await page.goto("/help/contact-support");
  await expect(page.getByRole("link", { name: "support@belivrhq.com", exact: true })).toHaveAttribute("href", /^mailto:support@belivrhq.com/);
  await page.goto("/");
  await page.getByRole("button", { name: "Explore Enterprise plan", exact: true }).click();
  await expect(page.getByRole("dialog").getByRole("link", { name: /Email support@belivrhq.com/ })).toHaveAttribute("href", /^mailto:support@belivrhq.com/);
  await page.goto("/register");
  const accountSupport = page.getByRole("link", { name: "Contact us support@belivrhq.com", exact: true });
  await expect(accountSupport).toBeVisible();
  await expect(accountSupport).toHaveAttribute("href", "mailto:support@belivrhq.com?subject=BelivrHQ%20account%20help");
  await page.getByLabel("How did you hear about BelivrHQ?", { exact: false }).selectOption("other");
  await expect(page.getByLabel("Tell us more (optional)", { exact: true })).toBeVisible();
});
