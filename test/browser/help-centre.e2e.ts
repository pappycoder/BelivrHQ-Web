import { fixture } from "../fixtures/attendance-register";
import { mockTawkWidget } from "../fixtures/tawk-widget";
import { test, expect, type BrowserContext } from "@playwright/test";

test.beforeEach(async ({ context }) => {
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: mockTawkWidget }),
  );
});

async function publicSession(context: BrowserContext) {
  await context.route("**/api/session", (route) => route.fulfill({ json: { hasSession: false } }));
}
async function staffSession(
  context: BrowserContext,
  role = "usher",
  extraPermissions: string[] = [],
) {
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "help-fixture",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.addInitScript(
    ({ role, extraPermissions }) => {
      // Returning staff fixture; first-visit privacy choices have dedicated coverage.
      if (!localStorage.getItem("belivrhq-cookie-preferences")) localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({ version: 1, savedAt: Date.now(), support: false, diagnostics: false }));
      const original = window.fetch.bind(window);
      window.fetch = async (input, options) => {
        const path = new URL(input instanceof Request ? input.url : String(input), location.origin)
          .pathname;
        if (!path.startsWith("/api/")) return original(input, options);
        if (path === "/api/session") return Response.json({ hasSession: true });
        let data: unknown = [];
        if (path.endsWith("/audit") || path.endsWith("/notifications"))
          data = { data: [], total: 0 };
        if (path.endsWith("/auth/session")) data = { userId: "u", email: "help@example.test" };
        if (path.endsWith("/profiles/me"))
          data = {
            profileId: "p",
            userId: "u",
            churchId: "c",
            role: [role],
            status: "active",
            firstName: "Grace",
            lastName: "Staff",
            permissions: [
              ...(role === "church_admin"
                ? ["billing:read", "billing:update"]
                : ["attendance:checkin:create", "attendance:services:read"]),
              ...extraPermissions,
            ],
            planFeatures: [],
            isAdminHq: false,
          };
        if (path.endsWith("/billing/subscription"))
          data = {
            active: true,
            subscription: {
              plan: "essentials",
              paid_until: new Date(Date.now() + 30 * 86400000).toISOString(),
            },
            limits: { members: 100, staff: 2, locations: 1 },
            usage: { members: 25, staff: 1, locations: 1 },
          };
        return Response.json({ success: true, data });
      };
    },
    { role, extraPermissions },
  );
}

test("public search finds tasks, filters topics and recovers from no results", async ({
  page,
  context,
}) => {
  await publicSession(context);
  const privateRequests: string[] = [];
  page.on("request", (request) => {
    if (request.url().includes("/api/backend/") || request.url().includes("embed.tawk.to"))
      privateRequests.push(request.url());
  });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/help");
  await expect(page.getByRole("heading", { name: "How can we help?", exact: true })).toBeVisible();
  await page.screenshot({ path: "/tmp/belivrhq-help-centre-desktop.png" });
  await page
    .getByRole("searchbox", { name: "Search help articles" })
    .fill("How do I import my members?");
  const results = page.locator("#help-results");
  await expect(results.getByRole("link").first()).toContainText("Import your member directory");
  await expect(page).toHaveURL(/q=How/);
  await page.getByRole("button", { name: /Giving & subscriptions/ }).click();
  await expect(page.getByRole("heading", { name: "No matching guides yet" })).toBeVisible();
  await page.getByRole("button", { name: "Reset search and topics" }).click();
  await expect(page.getByRole("status")).toHaveText("20 guides");
  expect(privateRequests).toEqual([]);
});

test("shared search links restore filters after reload", async ({ page, context }) => {
  await publicSession(context);
  await page.goto("/help?q=headcount&topic=attendance");
  await expect(page.getByRole("searchbox", { name: "Search help articles" })).toHaveValue(
    "headcount",
  );
  await expect(page.getByRole("button", { name: /Attendance Check people/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(
    page.locator("#help-results").getByRole("link", { name: /Record service and meeting totals/ }),
  ).toBeVisible();
});

test("article has content, navigation and metadata with JavaScript disabled", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  const response = await page.goto("http://127.0.0.1:3107/help/import-members");
  expect(response?.status()).toBe(200);
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Import your member directory",
    }),
  ).toBeVisible();
  await expect(page.getByText("Last reviewed", { exact: false })).toContainText("19 October 2026");
  await expect(page.getByRole("heading", { name: "Import and review the result" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    /\/help\/import-members$/,
  );
  await expect(page).toHaveTitle(/Import your member directory/);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toContainText(
    "People & follow-up",
  );
  await expect(page.getByRole("region", { name: "Related guides" })).toBeVisible();
  await context.close();
});

test("an expired session does not redirect public articles to sign-in", async ({
  page,
  context,
}) => {
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "expired-help-session",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.route("**/api/session", (route) => route.fulfill({ json: { hasSession: true } }));
  await context.route("**/api/backend/**", (route) =>
    route.fulfill({
      status: 401,
      json: { success: false, error: { message: "Session expired" } },
    }),
  );
  const refresh = page.waitForResponse((response) =>
    response.url().endsWith("/api/backend/auth/refresh"),
  );
  await page.goto("/help/plans-and-allowances");
  await refresh;
  await expect(
    page.getByRole("heading", {
      name: "Choose a plan and understand allowances",
    }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/help\/plans-and-allowances$/);
});

test("workspace support links to the separate public Help Centre", async ({ page, context }) => {
  await fixture(context);
  await page.goto("/gatherings/attendance/check-in?service=second");
  await page.getByRole("link", { name: "Help and support", exact: true }).click();
  await expect(page).toHaveURL(/\/support$/);
  await expect(page.getByRole("button", { name: "Open live chat", exact: true })).toHaveCount(0);
  await page.getByRole("link", { name: "Browse the help centre", exact: true }).click();
  await expect(page).toHaveURL(/\/help$/);
  await expect(page.getByRole("heading", { name: "How can we help?", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Account menu", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
});

test("administrator opens support from a standalone guide without navigation", async ({
  page,
  context,
}) => {
  await staffSession(context, "church_admin");
  await context.addInitScript(() => localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({ version: 1, savedAt: Date.now(), support: true, diagnostics: false })));
  let widgets = 0;
  await page.route("https://embed.tawk.to/**", async (route) => {
    widgets++;
    await route.fulfill({ contentType: "application/javascript", body: mockTawkWidget });
  });
  await page.goto("/help/get-help-and-report-a-problem");
  await expect(page.getByRole("button", { name: "Live chat", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Open Tawk.to chat" })).toBeVisible();
  expect(widgets).toBe(1);
  await expect(page.getByRole("dialog", { name: "BelivrHQ support chat" })).toBeHidden();
  await page.getByRole("button", { name: "Live chat", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "BelivrHQ support chat" })).toBeVisible();
  await expect(page).toHaveURL(/\/help\/get-help-and-report-a-problem$/);
  expect(widgets).toBe(1);
});

test("legacy documentation anchors reach their replacement guide", async ({ page, context }) => {
  await staffSession(context);
  await page.goto("/docs#members");
  await expect(page).toHaveURL(/\/help\/add-and-update-members$/);
  await expect(
    page.getByRole("heading", { level: 1, name: "Add and update members" }),
  ).toBeVisible();
});

test("unknown public articles return 404 and public guides appear in the sitemap", async ({
  page,
  context,
}) => {
  await publicSession(context);
  const response = await page.goto("/help/not-a-published-article");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { name: "We couldn’t find that guide" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Browse the Help Centre" })).toHaveAttribute(
    "href",
    "/help",
  );
  await expect(page).not.toHaveURL(/\/login/);
  const sitemap = await page.request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain("/help/import-members");
  expect(await sitemap.text()).not.toContain("/docs</loc>");
  // The legacy page performs the existing client-side sign-in gate.
  await page.goto("/docs");
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole("heading", { name: "Sign In", exact: true })).toBeVisible();
});

for (const width of [320, 390])
  test(`Help Centre and article fit ${width}px`, async ({ page, context }) => {
    await publicSession(context);
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/help");
    await page.getByRole("searchbox", { name: "Search help articles" }).fill("pending payment");
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.getByRole("searchbox", { name: "Search help articles" }).fill("z".repeat(160));
    await expect(page.getByRole("heading", { name: "No matching guides yet" })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    await page.goto("/help/subscription-currencies-and-payments");
    await page.locator("summary").filter({ hasText: "On this page" }).click();
    await expect(
      page
        .getByRole("link", {
          name: "Renewals and pending checkout",
          exact: true,
        })
        .first(),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (width === 390)
      await page.screenshot({
        path: "/tmp/belivrhq-help-article-mobile.png",
        fullPage: true,
      });
  });

for (const role of ["usher", "church_admin"])
  test(`standalone ${role} help fits a phone without dashboard controls`, async ({
    page,
    context,
  }) => {
    await staffSession(context, role);
    await page.setViewportSize({ width: 375, height: 844 });
    await page.goto("/help");
    await expect(
      page.getByRole("heading", { name: "How can we help?", exact: true }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
    await expect(page.getByRole("button", { name: "Account menu", exact: true })).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Search navigation", exact: true })).toHaveCount(
      0,
    );
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (role === "church_admin")
      await page.screenshot({ path: "/tmp/belivrhq-standalone-help-mobile.png" });
  });

test("signed-in help articles retain the public frame and cookie settings", async ({
  page,
  context,
}) => {
  await staffSession(context);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/help");
  await expect(page).toHaveURL(/\/help$/);
  await page
    .locator("#help-results")
    .getByRole("link", { name: /Import your member directory/ })
    .click();
  await expect(page).toHaveURL(/\/help\/import-members$/);
  await expect(page.getByRole("button", { name: "Account menu", exact: true })).toHaveCount(0);
  await expect(page.getByRole("navigation", { name: "Workspace", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Back to home", exact: true })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
  await expect(page.getByRole("button", { name: "Cookie settings", exact: true })).toBeVisible();
  await page.screenshot({ path: "/tmp/belivrhq-standalone-help-desktop.png" });
  await page.getByRole("button", { name: "Cookie settings", exact: true }).click();
  await expect(page.getByRole("dialog", { name: "Cookie preferences" })).toBeVisible();
});

test("topic navigation updates the public guide results without a reload", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/help");
  await page
    .getByRole("navigation", { name: "Help topics" })
    .first()
    .getByRole("link", { name: "Attendance", exact: true })
    .click();
  await expect(page).toHaveURL(/topic=attendance/);
  await expect(page.getByRole("button", { name: /Attendance Check people/ })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.locator("#help-results")).toContainText("Record service and meeting totals");
  await expect(page.locator("#help-results")).not.toContainText("Import your member directory");
  await page
    .getByRole("navigation", { name: "Help topics" })
    .first()
    .getByRole("link", { name: "All guides" })
    .click();
  await expect(page.getByRole("status")).toHaveText("20 guides");
});

for (const width of [320, 390])
  test(`standalone signed-in guide navigation fits ${width}px`, async ({ page, context }) => {
    await staffSession(context, "church_admin");
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/help/plans-and-allowances");
    await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute("href", "/");
    await page.locator("summary").filter({ hasText: "Browse help topics" }).click();
    await expect(
      page.getByRole("link", { name: "Giving & subscriptions", exact: true }).last(),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(
      true,
    );
    if (width === 390)
      await page.screenshot({ path: "/tmp/belivrhq-standalone-help-article-mobile.png" });
  });

test("public help returns home and old docs bookmarks preserve search", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.goto("/help");
  await expect(page.getByRole("link", { name: "Home", exact: true })).toHaveAttribute(
    "href",
    "/",
  );
  await expect(page.getByRole("link", { name: "Back to dashboard", exact: true })).toHaveCount(0);
});

test("old docs bookmarks open standalone help with their query", async ({ page, context }) => {
  await staffSession(context);
  await page.goto("/docs?q=headcount&topic=attendance");
  await expect(page).toHaveURL(/\/help\?q=headcount&topic=attendance$/);
  await expect(page.getByRole("searchbox", { name: "Search help articles" })).toHaveValue(
    "headcount",
  );
  await expect(page.getByRole("button", { name: "Account menu", exact: true })).toHaveCount(0);
});
