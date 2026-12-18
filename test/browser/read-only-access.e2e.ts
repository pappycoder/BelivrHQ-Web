import { expect, test, type BrowserContext, type Page } from "@playwright/test";

test.use({ serviceWorkers: "block" });
test.beforeEach(async ({ context }) => {
  await context.route("**/*", (route) => {
    const url = new URL(route.request().url());
    return url.origin === "http://127.0.0.1:3107" ? route.continue() : route.abort();
  });
});


test("login has no seeded-account dropdown or prefilled credentials", async ({ page }) => {
  let loginRequests = 0;
  page.on("request", (request) => {
    if (request.method() === "POST" && new URL(request.url()).pathname.endsWith("/auth/login")) loginRequests++;
  });
  await page.goto("/login");
  await expect(page.getByRole("button", { name: "Sign In", exact: true })).toBeVisible();
  await expect(page.getByLabel("Quick sign-in (seeded accounts)")).toHaveCount(0);
  await expect(page.locator("#dev-account")).toHaveCount(0);
  await expect(page.getByLabel("Email Address")).toHaveValue("");
  await expect(page.locator('input[type="password"]')).toHaveValue("");
  expect(loginRequests).toBe(0);
});

async function installReadOnlySession(context: BrowserContext, grants: string[], hq = false) {
  await context.addCookies([{ name: "belivrhq_token", value: "readonly-test", url: "http://127.0.0.1:3107" }]);
  await context.addInitScript(({ grants, hq }) => {
    // Access/install checks model a returning account with completed onboarding.
    const getStored = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) {
      return key.startsWith("belivrhq:tour:") ? "seen" : getStored.call(this, key);
    };
    const original = window.fetch.bind(window);
    const calls: string[] = [];
    (window as unknown as { auditCalls: string[] }).auditCalls = calls;
    const asset = { id: "asset-a", churchId: "church-a", branchId: "branch-a", name: "Read-only Asset", assetTag: "TEST-001", condition: "good", status: "active", salvageValue: 0, depreciationMethod: "straight_line", currentValue: 100, createdAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-01T00:00:00Z" };
    const form = { id: "form-a", churchId: "church-a", title: "Read-only Form", fields: [], status: "published", isTemplate: false, isPublic: false, submissionCount: 0, submissionLimit: 0, createdAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-01T00:00:00Z" };
    const user = { profileId: "profile-b", userId: "user-b", churchId: "church-a", branchId: "branch-a", role: ["secretary"], isAdminHq: false, firstName: "Other", lastName: "User", status: "active", effectivePermissions: [], mfaEnabled: false, createdAt: "2026-10-01T00:00:00Z", updatedAt: "2026-10-01T00:00:00Z" };
    window.fetch = async (input, options) => {
      const path = new URL(input instanceof Request ? input.url : String(input), location.origin).pathname;
      if (!path.startsWith("/api/")) return original(input, options);
      calls.push(`${options?.method ?? "GET"} ${path}`);
      if (path === "/api/session") return new Response(JSON.stringify({ hasSession: true }));
      let data: unknown = { data: [], total: 0, meta: { total: 0, page: 1, limit: 20, totalPages: 1 } };
      if (path.endsWith("/auth/session")) data = { userId: "user-a", email: "test@example.com" };
      else if (path.endsWith("/attendance-sessions")) data={data:[],meta:{total:0,page:1,limit:20,totalPages:0}};
      else if (path.endsWith("/profiles/me")) data = { profileId: "profile-a", userId: "user-a", churchId: "church-a", branchId: "branch-a", role: ["custom_readonly"], status: "active", isAdminHq: hq, firstName: "Read", lastName: "Only", permissions: grants, planFeatures: ["giving","assets","forms","tickets","events","staff_roles","custom_roles","pastoral"], branch: { branchId: "branch-a", name: "Branch A" } };
      else if (path.endsWith("/events/event-a/tiers")) data = [{ id: "tier-a", name: "Standard", price: 1000, capacity: 100, ticketsSold: 0, isActive: true }];
      else if (path.endsWith("/events")) data = { data: [{ eventId: "event-a", title: "Paid Event", isFree: false, startDate: "2030-10-01T10:00:00Z", recurrence: "one_time", type: "conference" }], total: 1 };
      else if (path.endsWith("/profiles/profile-b")) data = user;
      else if (path.endsWith("/forms/form-a")) data = form;
      else if (path.endsWith("/services/service-a")) data = { serviceId: "service-a", name: "Read-only Service", isActive: true, category: "adult" };
      else if (path.endsWith("/forms")) data = { data: [form], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } };
      else if (path.endsWith("/giving/dashboard")) data = { monthTotal: 1234, monthCount: 2, allTimeTotal: 4567, count: 8, trend: [] };
      else if (path.endsWith("/assets")) data = { data: [asset], meta: { total: 1, page: 1, limit: 20, totalPages: 1 } };
      else if (path.endsWith("/assets/stats")) data = { count: 1, totalPurchasePrice: 100, totalCurrentValue: 100 };
      else if (path.endsWith("/assets/asset-a")) data = asset;
      else if (path.endsWith("/qr")) data = { qrData: "test" };
      else if (path.endsWith("/depreciation/summary")) data = { assetId: "asset-a", purchasePrice: 100, currentValue: 100, totalDepreciation: 0, entries: [] };
      else if (path.endsWith("/branches")) data = { data: [{ branchId: "branch-a", name: "Branch A" }] };
      else if (path.endsWith("/unread-count")) data = { count: 0 };
      return new Response(JSON.stringify({ success: true, data }), { headers: { "Content-Type": "application/json" } });
    };
  }, { grants, hq });
}

async function offerInstallPrompt(page: Page, outcome: "accepted" | "dismissed" | "error") {
  // Wait for the workspace to hydrate so the root provider is listening.
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
  await page.evaluate(outcome => {
    const state = window as unknown as { installCalls: number };
    state.installCalls = 0;
    const event = new Event("beforeinstallprompt", { cancelable: true });
    Object.defineProperties(event, {
      prompt: { value: async () => { state.installCalls++; if (outcome === "error") throw new Error("Fixture prompt unavailable"); } },
      userChoice: { value: Promise.resolve({ outcome: outcome === "error" ? "dismissed" : outcome }) },
    });
    window.dispatchEvent(event);
  }, outcome);
}

for (const width of [320, 390]) test(`mobile workspace logo and saved light/dark switch at ${width}px`, async ({ page, context }) => {
  await page.setViewportSize({ width, height: 844 });
  await context.addInitScript(() => {
    if (!localStorage.getItem("theme")) localStorage.setItem("theme", "light");
  });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const header = page.locator("header");
  const logo = header.getByRole("img", { name: "BelivrHQ", exact: true });
  await expect(header.getByRole("link", { name: "BelivrHQ home", exact: true })).toBeVisible();
  await expect(logo).toBeVisible();
  await expect.poll(() => logo.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth > 0)).toBe(true);
  const darkSwitch = header.getByRole("button", { name: "Switch to dark mode", exact: true });
  await expect(darkSwitch).toBeEnabled();
  const target = await darkSwitch.boundingBox();
  expect(target?.width).toBeGreaterThanOrEqual(44);
  expect(target?.height).toBeGreaterThanOrEqual(44);
  await darkSwitch.click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await expect(header.getByRole("button", { name: "Switch to light mode", exact: true })).toBeVisible();
  await expect(logo).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await header.getByRole("button", { name: "Switch to light mode", exact: true }).press("Enter");
  await expect(page.locator("html")).not.toHaveClass(/dark/);
  await page.setViewportSize({ width: 1280, height: 900 });
  await expect(header.getByRole("button", { name: "Switch to dark mode", exact: true })).toBeHidden();
  await expect(page.getByRole("button", { name: "Toggle theme", exact: true })).toBeVisible();
});

for (const width of [320, 1280]) test(`floating install dock clears navigation, save bars and support at ${width}px`, async ({ page, context }) => {
  await page.setViewportSize({ width, height: 900 });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const banner = page.getByRole("region", { name: "Install BelivrHQ", exact: true });
  const installIcon = page.getByRole("button", { name: "Install BelivrHQ", exact: true });
  await offerInstallPrompt(page, "accepted");
  await expect(banner).toBeVisible();
  await expect(installIcon).toBeVisible();
  await page.evaluate(() => {
    const nav = document.querySelector<HTMLElement>("[data-mobile-nav]");
    const navHeight = nav?.getBoundingClientRect().height ?? 0;
    const footer = document.createElement("div");
    footer.id = "fixture-bottom-actions";
    footer.dataset.workspaceBottomActions = "";
    Object.assign(footer.style, { position: "fixed", bottom: (navHeight + 8) + "px", left: "16px", right: "16px", height: "64px", zIndex: "50" });
    footer.textContent = "Fixture save actions";
    document.querySelector("#main-content")!.append(footer);
  });
  const footer = page.locator("#fixture-bottom-actions");
  await expect.poll(async () => {
    const offer = await banner.boundingBox(); const actions = await footer.boundingBox();
    return !!offer && !!actions && offer.y + offer.height <= actions.y - 8;
  }).toBe(true);
  const launcher = page.locator("[data-support-launcher]");
  await expect(launcher).toBeVisible();
  await expect.poll(async () => {
    const offer = await banner.boundingBox(); const help = await launcher.boundingBox();
    return !!offer && !!help && help.y + help.height <= offer.y - 8;
  }).toBe(true);
  const reserved = await page.evaluate(() => {
    const main = document.querySelector<HTMLElement>("#main-content")!;
    const offer = document.querySelector<HTMLElement>('[data-app-install-dock] section[aria-label="Install BelivrHQ"]')!;
    return parseFloat(getComputedStyle(main).paddingBottom) >= innerHeight - offer.getBoundingClientRect().top;
  });
  expect(reserved).toBe(true);
  await page.evaluate(() => document.querySelector("#fixture-bottom-actions")!.remove());
  await expect.poll(async () => {
    const offer = await banner.boundingBox();
    const nav = await page.locator("[data-mobile-nav]").boundingBox();
    return !!offer && offer.y + offer.height <= (nav && nav.height > 0 ? nav.y : 900) - 8;
  }).toBe(true);
  await page.evaluate(() => {
    const input = document.createElement("input"); input.id = "fixture-edit-field";
    document.querySelector("#main-content")!.append(input);
  });
  await page.locator("#fixture-edit-field").focus();
  await expect(banner).toBeHidden();
  await expect(launcher).toBeHidden();
  await expect(installIcon).toBeVisible();
  await page.evaluate(() => (document.querySelector("#fixture-edit-field") as HTMLInputElement).blur());
  await expect(banner).toBeVisible();
});

test("short windows keep installation reachable in the account menu without a floating offer", async ({ page, context }) => {
  await page.setViewportSize({ width: 1280, height: 380 });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  await offerInstallPrompt(page, "accepted");
  await expect(page.getByRole("button", { name: "Install BelivrHQ", exact: true })).toBeVisible();
  await expect(page.locator("[data-app-install-dock]")).toBeHidden();
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toBeVisible();
});

test("installed app launches the workspace through the normal session gate", async ({ page }) => {
  const response = await page.request.get("/manifest.json");
  expect(response.ok()).toBe(true);
  const manifest = await response.json();
  expect(manifest.id).toBe("/");
  expect(manifest.start_url).toBe("/home");
  // Inspect the gate without following Next's loopback-host normalization.
  // The login form itself is exercised by the existing browser login regression.
  const launch = await page.request.get(manifest.start_url, { maxRedirects: 0 });
  expect(launch.status()).toBe(307);
  const destination = new URL(launch.headers()["location"], launch.url());
  expect(["http://127.0.0.1:3107", "http://localhost:3107"]).toContain(destination.origin);
  expect(destination.pathname).toBe("/login");
  expect(destination.searchParams.get("returnTo")).toBe("/home");
});

test("install offer invokes the native prompt only after a click and hides after installation", async ({ page, context }) => {
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const banner = page.getByRole("region", { name: "Install BelivrHQ", exact: true });
  const installIcon = page.getByRole("button", { name: "Install BelivrHQ", exact: true });
  await offerInstallPrompt(page, "accepted");
  await expect(banner).toBeVisible();
  await expect(installIcon).toBeVisible();
  const privacy = page.getByRole("region", { name: "Cookie choices" });
  await expect(privacy).toBeVisible();
  await expect.poll(async () => {
    const offer = await banner.boundingBox();
    const notice = await privacy.boundingBox();
    return !!offer && !!notice && offer.y + offer.height <= notice.y - 8;
  }).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { installCalls: number }).installCalls)).toBe(0);
  await banner.getByRole("button", { name: "Install App", exact: true }).click();
  await expect(banner).toBeHidden();
  await expect(installIcon).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { installCalls: number }).installCalls)).toBe(1);
  await page.evaluate(() => window.dispatchEvent(new Event("appinstalled")));
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { installCalls: number }).installCalls)).toBe(1);
});

test("dismissed install banner stays hidden after reload while the persistent control still invokes the native prompt", async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const banner = page.getByRole("region", { name: "Install BelivrHQ", exact: true });
  const installIcon = page.getByRole("button", { name: "Install BelivrHQ", exact: true });
  await offerInstallPrompt(page, "accepted");
  await expect(banner).toBeVisible();
  await expect(installIcon).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await banner.getByRole("button", { name: "Dismiss install banner for seven days", exact: true }).click();
  await expect(banner).toBeHidden();
  await expect(installIcon).toBeVisible();
  await page.reload();
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(banner).toHaveCount(0);
  await offerInstallPrompt(page, "accepted");
  await expect(banner).toHaveCount(0);
  await expect(installIcon).toBeVisible();
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toBeVisible();
  await page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true }).click();
  expect(await page.evaluate(() => (window as unknown as { installCalls: number }).installCalls)).toBe(1);
  await expect(page.getByRole("dialog", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await expect(installIcon).toHaveCount(0);
});

for (const outcome of ["dismissed", "error"] as const) test(`native install ${outcome} consumes the browser event once`, async ({ page, context }) => {
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const banner = page.getByRole("region", { name: "Install BelivrHQ", exact: true });
  const installIcon = page.getByRole("button", { name: "Install BelivrHQ", exact: true });
  await offerInstallPrompt(page, outcome);
  await expect(banner).toBeVisible();
  await expect(installIcon).toBeVisible();
  await banner.getByRole("button", { name: "Install App", exact: true }).click();
  await expect(banner).toHaveCount(0);
  await expect(installIcon).toHaveCount(0);
  if (outcome === "error") {
    await expect(page.getByText("The install prompt couldn't open. Reload the page to try again.")).toBeVisible();
    await page.getByRole("button", { name: "Close toast", exact: true }).click();
  }
  await expect(page.getByRole("dialog", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => (window as unknown as { installCalls: number }).installCalls)).toBe(1);
});

for (const mode of ["display-mode", "ios-standalone"]) test(`installed ${mode} hides install offers`, async ({ page, context }) => {
  await context.addInitScript(mode => {
    if (mode === "ios-standalone") Object.defineProperty(navigator, "standalone", { value: true });
    else {
      const original = window.matchMedia.bind(window);
      window.matchMedia = query => { const media = original(query); if (query === "(display-mode: standalone)") Object.defineProperty(media, "matches", { value: true }); return media; };
    }
  }, mode);
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
});

test("iPhone without a native install event shows no install affordance or manual instructions", async ({ page, context }) => {
  await context.addInitScript(() => Object.defineProperty(navigator, "userAgent", { value: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 Version/18.0 Mobile Safari/604.1" }));
  await page.setViewportSize({ width: 390, height: 844 });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("region", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Account menu", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
  await expect(page.getByRole("dialog", { name: "Install BelivrHQ", exact: true })).toHaveCount(0);
});

test("install offer remains dismissible when preference storage is blocked", async ({ page, context }) => {
  await context.addInitScript(() => {
    const get = Storage.prototype.getItem;
    const set = Storage.prototype.setItem;
    Storage.prototype.getItem = function(key) { if (key === "belivrhq:app-install-dismissed-at") throw new DOMException("Fixture storage blocked", "SecurityError"); return get.call(this, key); };
    Storage.prototype.setItem = function(key, value) { if (key === "belivrhq:app-install-dismissed-at") throw new DOMException("Fixture storage blocked", "SecurityError"); return set.call(this, key, value); };
  });
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"]);
  await page.goto("/giving/overview");
  const banner = page.getByRole("region", { name: "Install BelivrHQ", exact: true });
  const installIcon = page.getByRole("button", { name: "Install BelivrHQ", exact: true });
  await offerInstallPrompt(page, "accepted");
  await expect(banner).toBeVisible();
  await expect(installIcon).toBeVisible();
  await banner.getByRole("button", { name: "Dismiss install banner for seven days", exact: true }).click();
  await expect(banner).toBeHidden();
  await expect(installIcon).toBeVisible();
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
});

for (const hq of [false, true]) test(`dashboard-only giving works without transaction or write grants (HQ=${hq})`, async ({ page, context }) => {
  await installReadOnlySession(context, ["giving:dashboard:read", "branches:read"], hq);
  await page.goto("/giving/overview");
  await expect(page.getByText("₦1,234", { exact: true }).filter({ visible: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Record (cash|gift)/i })).toHaveCount(0);
  await expect(page.getByText("Recent Gifts", { exact: true })).toHaveCount(0);
  for (const href of ["/giving/donations", "/giving/funds", "/giving/schedules", "/giving/statements", "/insights/analytics/giving"])
    await expect(page.locator(`a[href="${href}"]`)).toHaveCount(0);
  const calls = await page.evaluate(() => (window as unknown as { auditCalls: string[] }).auditCalls);
  expect(calls.some((call) => call.includes("/giving/dashboard"))).toBe(true);
  expect(calls.some((call) => call.includes("/giving/transactions"))).toBe(false);
  expect(calls.some((call) => call.startsWith("POST ") || call.startsWith("PATCH ") || call.startsWith("DELETE "))).toBe(false);
});

test("asset list and details remain readable without maintenance, loans or write grants", async ({ page, context }) => {
  await installReadOnlySession(context, ["assets:list:read", "branches:read"]);
  await page.goto("/operations/assets");
  await expect(page.getByRole("heading", { name: "Asset Register", exact: true })).toBeVisible();
  await page.getByRole("link", { name: /Read-only Asset/ }).click();
  await expect(page).toHaveURL(/\/operations\/assets\/asset-a$/);
  await expect(page.getByRole("heading", { name: "Read-only Asset", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Maintenance", exact: true })).toHaveCount(0);
  await expect(page.getByRole("tab", { name: "Loans", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: /Generate.*QR/ })).toHaveCount(0);
  const calls = await page.evaluate(() => (window as unknown as { auditCalls: string[] }).auditCalls);
  expect(calls.some((call) => /\/maintenance|\/loans|\/assets\/categories/.test(call))).toBe(false);
});

for (const giving of [false, true]) test(`service details load with independently authorized giving (giving=${giving})`, async ({ page, context }) => {
  await installReadOnlySession(context, ["attendance:services:read", ...(giving ? ["giving:records:read"] : [])]);
  await page.goto("/gatherings/attendance/services/service-a");
  await expect(page.getByRole("heading", { name: "Read-only Service", exact: true, level: 1 })).toBeVisible();
  await expect(page.getByRole("tab", { name: "Overview", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "The schedule", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "What this service raised", exact: true })).toHaveCount(giving ? 1 : 0);
  await page.getByRole("tab", { name: "People", exact: true }).click();
  await expect(page.getByRole("tab", { name: "People", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(page.getByRole("heading", { name: "People counted by name", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: /Archive/i })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Open the desk", exact: true })).toHaveCount(0);
  const calls = await page.evaluate(() => (window as unknown as { auditCalls: string[] }).auditCalls);
  expect(calls.some((call) => call.includes("/attendance/by-service/service-a"))).toBe(true);
  expect(calls.some((call) => call.includes("/giving/transactions"))).toBe(giving);
  expect(calls.every((call) => call.startsWith("GET "))).toBe(true);
});


test("granular form readers can fill a published form without form management grants", async ({ page, context }) => {
  await installReadOnlySession(context, ["forms:list:read"]);
  await page.goto("/library/forms/form-a/fill");
  await expect(page.getByRole("heading", { name: "Read-only Form", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Send answer", exact: true })).toBeVisible();
  await expect(page.getByText("You don't have access to forms.", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Submissions", exact: true })).toHaveCount(0);
});

test("submission-only readers can open submissions without an unrelated form-list grant", async ({ page, context }) => {
  await installReadOnlySession(context, ["forms:submissions:read"]);
  await page.goto("/library/forms/submissions");
  await expect(page.getByRole("heading", { name: "Form Submissions Register", exact: true })).toBeVisible();
  await expect(page.getByText("Form directory access is required", { exact: true })).toHaveCount(0);
  await page.getByRole("combobox", { name: "Form picker" }).click();
  await page.getByRole("option", { name: "Read-only Form", exact: true }).click();
  await expect(page.getByRole("region", { name: "Read-only Form submissions register", exact: true })).toBeVisible();
  await expect(page.getByText("You do not have permission to view submissions", { exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Approve", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "All Forms", exact: true })).toHaveCount(0);
});

for (const action of ["create", "update", "delete"] as const) test(`ticket tier ${action} grant does not expose unrelated write actions`, async ({ page, context }) => {
  await installReadOnlySession(context, ["events:tickets:read", `events:tickets:${action}`, "events:list:read"]);
  await page.goto("/gatherings/events/tiers?event=event-a");
  await expect(page.getByRole("heading", { name: "Event Ticket Tiers & Issued Tickets", exact: true })).toBeVisible();
  await expect(page.getByText("Standard", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "New tier", exact: true })).toHaveCount(action === "create" ? 1 : 0);
  if (action !== "create") await page.getByRole("table", { name: "Event ticket tiers", exact: true }).getByRole("button", { name: "Row actions", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Edit Standard", exact: true })).toHaveCount(action === "update" ? 1 : 0);
  await expect(page.getByRole("menuitem", { name: "Delete Standard", exact: true })).toHaveCount(action === "delete" ? 1 : 0);
  const calls = await page.evaluate(() => (window as unknown as { auditCalls: string[] }).auditCalls);
  expect(calls.every((call) => call.startsWith("GET "))).toBe(true);
});

test("read-only user administrators can view accounts without edit controls", async ({ page, context }) => {
  await installReadOnlySession(context, ["users:read", "profiles:read", "branches:read"]);
  await page.goto("/admin/team/profile-b");
  await expect(page.getByText("Account Information", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Edit", exact: true })).toHaveCount(0);
  await page.getByRole("tab", { name: /Role.*Permissions/ }).click();
  await expect(page.getByRole("switch")).toBeDisabled();
  await expect(page.getByRole("button", { name: /Save/ })).toHaveCount(0);
});

test("asset editors may archive without permanent-delete permission", async ({ page, context }) => {
  await installReadOnlySession(context, ["assets:list:read", "assets:list:update", "branches:read"]);
  await page.goto("/operations/assets");
  await page.locator("[data-unified-register] tbody tr").first().getByRole("button", { name: "Row actions", exact: true }).click();
  await expect(page.getByRole("menuitem", { name: "Archive asset", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Delete", exact: true })).toHaveCount(0);
  await page.getByRole("menuitem", { name: "Archive asset", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
});

test("appointment-only staff can edit a named visitor without Visitors module access", async ({ page, context }) => {
  await installReadOnlySession(context, ["appointments:read", "appointments:create", "appointments:update", "branches:read"]);
  await context.addInitScript(() => {
    const original = window.fetch.bind(window);
    const state = window as unknown as { appointmentRequests: string[]; appointmentSave?: Record<string, unknown> };
    state.appointmentRequests = [];
    const appointment = { id: "appointment-a", title: "Welcome conversation", scheduledAt: "2026-12-23T12:00:00Z", pastorId: "pastor-a", pastorName: "Samuel Adebayo", personId: "profile-a", whoKind: "visitor", visitorId: "visitor-a", visitorName: "Grace Mensah", location: "Care room", status: "pending", createdAt: "2026-12-18T09:00:00Z" };
    window.fetch = async (input, options) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
      if (url.pathname.startsWith("/api/backend/visitors")) { state.appointmentRequests.push(url.pathname); return new Response("Forbidden", { status: 403 }); }
      if (!url.pathname.startsWith("/api/backend/appointments")) return original(input, options);
      state.appointmentRequests.push(url.pathname + url.search);
      let data: unknown;
      if (url.pathname.endsWith("/contacts")) {
        const visitor = url.searchParams.get("role") === "visitor";
        data = { data: [{ id: visitor ? "visitor-a" : "pastor-a", name: visitor ? "Grace Mensah" : "Samuel Adebayo", kind: visitor ? "who" : "with", role: visitor ? "visitor" : "branch_pastor", isPastor: !visitor }], total: 1 };
      } else if (options?.method === "PATCH") {
        state.appointmentSave = JSON.parse(String(options.body));
        Object.assign(appointment, state.appointmentSave);
        data = { appointment };
      } else data = { data: [appointment], total: 1, summary: { pending: 1 } };
      return new Response(JSON.stringify({ success: true, data }), { headers: { "Content-Type": "application/json" } });
    };
  });
  await page.goto("/connect/appointments");
  await page.getByRole("button", { name: "Row actions", exact: true }).click();
  await page.getByRole("button", { name: "Manage", exact: true }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("heading", { name: "Edit Appointment", exact: true })).toBeVisible();
  await expect(dialog.getByRole("tab", { name: "Visitor", exact: true })).toHaveAttribute("aria-selected", "true");
  await expect(dialog.getByRole("combobox").filter({ hasText: "Grace Mensah" })).toBeVisible();
  await dialog.getByLabel(/^Title/).fill("Welcome and next steps");
  await dialog.getByRole("button", { name: "Save Changes", exact: true }).click();
  await expect(dialog).toBeHidden();
  const evidence = await page.evaluate(() => { const state = window as unknown as { appointmentRequests: string[]; appointmentSave: Record<string, unknown> }; return { appointmentRequests: state.appointmentRequests, appointmentSave: state.appointmentSave }; });
  expect(evidence.appointmentSave.title).toBe("Welcome and next steps");
  expect(evidence.appointmentRequests.some(path => path.includes("/contacts?") && path.includes("role=visitor"))).toBe(true);
  expect(evidence.appointmentRequests.some(path => path.startsWith("/api/backend/visitors"))).toBe(false);
  await page.getByRole("button", { name: "Book a time", exact: false }).click();
  await expect(page.getByRole("dialog").getByRole("tab", { name: "New Visitor", exact: true })).toHaveCount(0);
});

test("staff role filters work without role-administration access", async ({ page, context }) => {
  await installReadOnlySession(context, ["users:read", "profiles:read", "branches:read"]);
  await context.addInitScript(() => {
    const original = window.fetch.bind(window);
    const state = window as unknown as { staffQueries: string[] };
    state.staffQueries = [];
    window.fetch = async (input, options) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
      let data: unknown;
      if (url.pathname === "/api/backend/profiles/role-options") data = [{ value: "church_admin", label: null }, { value: "people_coordinator", label: "People Coordinator" }];
      else if (url.pathname === "/api/backend/profiles") {
        state.staffQueries.push(url.search);
        data = { data: [{ profileId: "miriam", userId: "miriam-user", churchId: "church-a", branchId: "branch-a", firstName: "Miriam", lastName: "Ogunleye", email: "miriam@cedarbrook.test", role: ["people_coordinator"], status: "active", isAdminHq: false, mfaEnabled: false, branch: { name: "Branch A" }, createdAt: "2026-12-18T09:00:00Z" }], meta: { page: 1, limit: 12, total: 1, totalPages: 1 } };
      } else return original(input, options);
      return new Response(JSON.stringify({ success: true, data }), { headers: { "Content-Type": "application/json" } });
    };
  });
  await page.goto("/admin/team");
  await expect(page.getByText("Miriam Ogunleye", { exact: true })).toBeVisible();
  await expect(page.getByLabel("Filter staff by role").getByRole("option", { name: "Church Admin", exact: true })).toHaveCount(1);
  await page.getByLabel("Filter staff by role").selectOption("people_coordinator");
  await page.getByLabel("Filter staff by branch").selectOption("branch-a");
  await expect.poll(() => page.evaluate(() => (window as unknown as { staffQueries: string[] }).staffQueries.some(query => { const p = new URLSearchParams(query); return p.get("role") === "people_coordinator" && p.get("branchId") === "branch-a"; }))).toBe(true);
  expect(await page.evaluate(() => (window as unknown as { auditCalls: string[] }).auditCalls.some(path => path.includes("/church/roles")))).toBe(false);
});
