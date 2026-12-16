import { expect, test } from "@playwright/test";
import { fixture } from "../fixtures/billing-register";

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
});

for (const width of [1440, 375, 320]) {
  test(`saved card and confirmed renewal switch at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await fixture(context);
    let enabled = true;
    let cancellations = 0;
    const status = () => ({
      baseCurrency: "USD",
      gatewayCurrencies: {},
      catalog: [],
      features: [],
      limits: { members: 100, staff: 2, locations: 1 },
      usage: { members: 1, staff: 1, locations: 1, pendingInvitations: 0 },
      payments: [],
      gateways: [],
      latestPayment: null,
      active: true,
      automaticChargingEnabled: false,
      subscription: {
        plan: "essentials",
        cycle: "monthly",
        paid_until: "2027-01-16T00:00:00Z",
      },
      renewal: {
        enabled,
        state: enabled ? "active" : "cancelled",
        nextChargeAt: "2027-01-16T00:00:00Z",
        amount: 5,
        currency: "USD",
        card: { brand: "VISA", last4: "4242", expiry: "12/30" },
        trialStartedAt: "2026-12-16T00:00:00Z",
        trialEndsAt: "2027-01-16T00:00:00Z",
        refundState: "review",
        verificationAmount: 1,
        cancelledAt: null,
        inFlight: false,
      },
    });
    await context.route("**/api/backend/billing/subscription", (route) =>
      route.fulfill({ json: { success: true, data: status() } }),
    );
    await context.route("**/api/backend/billing/renewal/cancel", (route) => {
      cancellations++;
      enabled = false;
      return route.fulfill({ json: { success: true, data: status() } });
    });
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/settings/billing");
    const card = page.getByRole("region", { name: "Payment method" });
    await expect(
      card.getByLabel("VISA ending in 4242", { exact: true }),
    ).toBeVisible();
    const toggle = page.locator("#automatic-renewal");
    await expect(toggle).toBeChecked();
    const rejectCookies = page.getByRole("button", {
      name: "Reject optional",
      exact: true,
    });
    if (await rejectCookies.isVisible()) await rejectCookies.click();
    await card.scrollIntoViewIfNeeded();
    await page.screenshot({
      path: info.outputPath(`billing-card-${width}.png`),
      fullPage: true,
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await toggle.click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await expect(toggle).toBeChecked();
    expect(cancellations).toBe(0);
    await page.getByRole("button", { name: "Keep automatic renewal" }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(toggle).toBeChecked();
    await toggle.click();
    await page.getByRole("button", { name: "Confirm cancellation" }).click();
    await expect(page.getByRole("dialog")).not.toBeVisible();
    await expect(toggle).not.toBeChecked();
    expect(cancellations).toBe(1);
    await toggle.click();
    await expect(
      page.getByRole("heading", { name: "Set up automatic renewal?" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Continue to checkout" }),
    ).toHaveAttribute("href", "/subscription");
    await expect(toggle).not.toBeChecked();
  });

  test(`authentication support is prominent at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/login");
    const rejectCookies = page.getByRole("button", {
      name: "Reject optional",
      exact: true,
    });
    if (await rejectCookies.isVisible()) await rejectCookies.click();
    const contact = page.getByRole("link", {
      name: "Contact us support@belivrhq.com",
    });
    await expect(contact).toBeVisible();
    await expect(contact).toHaveAttribute(
      "href",
      "mailto:support@belivrhq.com?subject=BelivrHQ%20account%20help",
    );
    expect(
      await contact
        .getByText("Contact us", { exact: true })
        .evaluate((el) => Number(getComputedStyle(el).fontWeight)),
    ).toBeGreaterThanOrEqual(600);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`auth-support-${width}.png`),
      fullPage: true,
    });
  });
}
