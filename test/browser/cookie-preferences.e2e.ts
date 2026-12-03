import { expect, test } from "@playwright/test";
import { fixture } from "../fixtures/attendance-register";
import { mockTawkWidget } from "../fixtures/tawk-widget";

test.use({ serviceWorkers: "block", storageState: { cookies: [], origins: [] } });
for (const width of [390, 1440]) for (const dark of [false, true]) {
  test(`cookie choices and preferences fit ${width}px ${dark ? "dark" : "light"}`, async ({ page, context }) => {
    await context.addInitScript(dark => {
      localStorage.setItem("theme", dark ? "dark" : "light");
      localStorage.setItem("belivrhq:paper-brand", JSON.stringify({ brand: "#7444bf", brandDark: "#bea5ff", soft: "#e9dff8", softDark: "#302044" }));
    }, dark);
    await page.setViewportSize({ width, height: 844 });
    const optional: string[] = [];
    page.on("request", request => { if (/tawk\.to|sentry\.io/.test(request.url())) optional.push(request.url()); });
    await page.goto("/login");
    const notice = page.getByRole("region", { name: "Cookie choices" });
    await expect(notice).toBeVisible();
    const edge = await notice.boundingBox();
    expect(edge!.x).toBe(0);
    expect(edge!.width).toBe(width);
    expect(edge!.y + edge!.height).toBe(844);
    await expect(notice.getByRole("button",{name:"Accept optional",exact:true})).toHaveCSS("background-color",dark ? "rgb(190, 165, 255)" : "rgb(116, 68, 191)");
    await notice.getByRole("button", { name: "Customize" }).click();
    const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
    await expect(dialog).toBeVisible();
    for (const name of ["Support chat", "Optional diagnostics"]) await expect(dialog.getByRole("switch", { name })).not.toBeChecked();
    await dialog.getByRole("switch", { name: "Support chat" }).check();
    await expect(dialog.getByRole("switch", { name: "Support chat" })).toHaveCSS("background-color", dark ? "rgb(190, 165, 255)" : "rgb(116, 68, 191)");
    const bounds = await dialog.boundingBox();
    expect(bounds!.x).toBeGreaterThanOrEqual(0);
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: `/tmp/cookie-preferences-${width}-${dark ? "dark" : "light"}.png` });
    await dialog.getByRole("button", { name: "Save preferences" }).click();
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(notice).toHaveCount(0);
    await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
    await expect(dialog.getByRole("switch", { name: "Support chat" })).toBeChecked();
    await expect(dialog.getByRole("switch", { name: "Optional diagnostics" })).not.toBeChecked();
    await dialog.getByRole("button", { name: "Reject optional" }).click();
    expect(optional).toEqual([]); // Public login never loads administrator chat, even after consent.
    expect(await page.evaluate(() => JSON.parse(localStorage.getItem("belivrhq-cookie-preferences")!))).toMatchObject({ support: false, diagnostics: false });
  });
}

test("eligible administrator chat requires opt-in, shuts down on withdrawal and syncs across tabs", async ({ page, context }) => {
  await fixture(context);
  await context.route("**/api/backend/profiles/me", route => route.fulfill({ json: { success: true, data: { profileId: "admin", churchId: "church", role: ["church_admin"], status: "active", firstName: "Grace", lastName: "Admin", permissions: [], planFeatures: [] } } }));
  let widgets = 0;
  await context.route("https://embed.tawk.to/**", route => { widgets++; return route.fulfill({ contentType: "application/javascript", body: mockTawkWidget }); });
  await page.goto("/help/get-help-and-report-a-problem");
  await expect(page.getByRole("button", { name: "Live chat", exact: true })).toBeVisible();
  expect(widgets).toBe(0);
  await page.getByRole("region", { name: "Cookie choices" }).getByRole("button", { name: "Reject optional" }).click();
  await page.getByRole("button", { name: "Live chat", exact: true }).click();
  const dialog = page.getByRole("dialog", { name: "Cookie preferences" });
  await expect(dialog).toBeVisible();
  expect(widgets).toBe(0);
  await dialog.getByRole("switch", { name: "Support chat" }).check();
  await dialog.getByRole("button", { name: "Save preferences" }).click();
  await page.getByRole("button", { name: "Live chat", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "BelivrHQ support chat" })).toBeVisible();
  expect(widgets).toBe(1);
  const other = await context.newPage();
  await other.goto("/");
  await other.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await other.getByRole("dialog", { name: "Cookie preferences" }).getByRole("button", { name: "Reject optional" }).click();
  await expect(page.getByRole("dialog", { name: "BelivrHQ support chat" })).toBeHidden();
  await expect.poll(() => page.evaluate(() => (window as unknown as { chatCalls: { name: string }[] }).chatCalls.some(call => call.name === "shutdown"))).toBe(true);
  await page.reload();
  expect(widgets).toBe(1);
});

test("workspace Support cannot bypass chat consent and account settings remain accessible", async ({ page, context }) => {
  await fixture(context);
  await context.route("**/api/backend/profiles/me", route => route.fulfill({ json: { success: true, data: { profileId: "admin", churchId: "church", role: ["church_admin"], status: "active", firstName: "Grace", lastName: "Admin", permissions: [], planFeatures: [] } } }));
  let widgets = 0;
  await context.route("https://embed.tawk.to/**", route => { widgets++; return route.fulfill({ contentType: "application/javascript", body: mockTawkWidget }); });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/support");
  await page.getByRole("region", { name: "Cookie choices" }).getByRole("button", { name: "Reject optional" }).click();
  const chat = page.getByRole("button", { name: "Open live chat", exact: true });
  await expect(chat).toBeVisible();
  expect(widgets).toBe(0);
  await chat.click();
  const preferences = page.getByRole("dialog", { name: "Cookie preferences" });
  await expect(preferences).toBeVisible();
  expect(widgets).toBe(0);
  await preferences.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await page.getByRole("menuitem", { name: "Cookie settings", exact: true }).click();
  await expect(preferences).toBeVisible();
  await preferences.getByRole("switch", { name: "Support chat" }).check();
  await preferences.getByRole("button", { name: "Save preferences" }).click();
  await chat.click();
  await expect(page.getByRole("dialog", { name: "BelivrHQ support chat" })).toBeVisible();
  expect(widgets).toBe(1);
});
