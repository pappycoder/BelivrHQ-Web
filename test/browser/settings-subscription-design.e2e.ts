import { openSubscriptionReview, editSubscriptionBilling } from "./subscription-select";
import { test, expect } from "@playwright/test";

const reference = "BHQSUB_" + "a".repeat(32);
import { fixture } from "../fixtures/billing-register";

test.beforeEach(async ({ context }) => {
  await context.addInitScript(() => {
    localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({
      version: 1, savedAt: Date.now(), support: false, diagnostics: false,
    }));
  });
});

for (const width of [1440, 320]) {
  test(`profile and security have workspace headings at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await fixture(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/settings/profile");
    await expect(
      page.getByRole("heading", { name: "My profile", level: 1, exact: true }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByText("Grace Adeyemi", { exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`profile-${width}.png`),
      fullPage: true,
    });
    await page.goto("/settings/security");
    await expect(
      page.getByRole("heading", { name: "Security", level: 1, exact: true }),
    ).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: info.outputPath(`security-${width}.png`),
      fullPage: true,
    });
  });
  test(`subscription redesign has plans, exact history and no sign-out at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await fixture(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/subscription");
    await expect(
      page.getByRole("heading", { name: "Plan & Billing", level: 1 }),
    ).toBeVisible({ timeout: 15000 });
    await expect(
      page.getByRole("button", { name: "Sign out", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("progressbar", { name: "members allowance" }),
    ).toHaveAttribute("aria-valuenow", "87");
    await page.locator("summary").filter({ hasText: "Payment history" }).click();
    const table = page.getByRole("table", {
      name: "Subscription payments",
      exact: true,
    });
    await expect(
      table.getByRole("cell", { name: "₦15,000", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(
      page.getByText("Showing", { exact: false }).filter({ hasText: "11–12" }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Manage plan", exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: "Manage plan", exact: true }),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Choose Network", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Billing options", exact: true })).toHaveAttribute("aria-expanded", "true");
    await editSubscriptionBilling(page, "Billing period", "annual");
    await page
      .getByRole("region", { name: "Payment review" })
      .scrollIntoViewIfNeeded();
    await page.screenshot({
      path: info.outputPath(`subscription-review-${width}.png`),
    });
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: info.outputPath(`subscription-${width}.png`),
    });
  });
}

test("pending payment remains recoverable and only server application returns to home", async ({
  page,
  context,
}) => {
  const state = await fixture(context, { pending: true });
  await page.goto(`/subscription?status=successful&reference=${reference}`);
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/subscription$/);
  await expect(
    page.getByRole("button", { name: "Resume secure checkout", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Choose a plan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Choose Essentials", exact: true }),
  ).toBeEnabled();
  await page.getByRole("button", { name: "Review and pay", exact: true }).click();
  state.apply();
  await page
    .getByRole("button", { name: "Check my payment", exact: true })
    .click();
  await expect(page).toHaveURL(/\/home$/, { timeout: 15000 });
  expect(state.calls.filter((call) => call.path.endsWith("/checkout"))).toEqual(
    [],
  );
});

test("unconfigured checkout and non-administrator states have no sign-out button", async ({
  page,
  context,
}) => {
  await fixture(context, { active: false, noGateway: true });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(
    page.getByText("Checkout is being configured. Contact BelivrHQ.", {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeDisabled();
  await expect(
    page.getByRole("button", { name: "Sign out", exact: true }),
  ).toHaveCount(0);
});

test("non-billing members get a useful contact state without billing requests or sign-out", async ({
  page,
  context,
}) => {
  const state = await fixture(context, { denied: true });
  await page.goto("/subscription");
  await expect(
    page.getByRole("heading", {
      name: "Contact your administrator",
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Sign out", exact: true }),
  ).toHaveCount(0);
  expect(state.calls).toEqual([]);
});

for (const width of [320, 1440]) {
  test(`Manage plan reveals and focuses the comparison at ${width}px`, async ({
    context,
    page,
  }) => {
    const { calls } = await fixture(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/subscription");
    const trigger = page.getByRole("button", {
      name: "Manage plan",
      exact: true,
    });
    await expect(trigger).toHaveAttribute("aria-expanded", "false");
    await trigger.click();
    const comparison = page.getByRole("region", {
      name: "Manage plan",
      exact: true,
    });
    await expect(comparison).toBeInViewport();
    await expect(comparison).toBeFocused();
    await expect(trigger).toHaveAttribute("aria-expanded", "true");
    await page
      .getByRole("button", { name: "Choose Network", exact: true })
      .click();
    await expect(page.getByRole("button", { name: "Billing options", exact: true })).toHaveAttribute("aria-expanded", "true");
    await page
      .getByRole("button", { name: "Close comparison", exact: true })
      .click();
    await expect(comparison).toHaveCount(0);
    await expect(trigger).toBeFocused();
    await trigger.click();
    await expect(comparison).toBeFocused();
    expect(
      calls.some(
        (call) =>
          call.path.endsWith("/checkout") || call.path.endsWith("/schedule"),
      ),
    ).toBe(false);
  });
}

test("Manage plan navigates to an already-visible pending comparison without pretending to close it", async ({
  context,
  page,
}) => {
  await fixture(context, { pending: true });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/subscription");
  const trigger = page.getByRole("button", {
    name: "Manage plan",
    exact: true,
  });
  await expect(trigger).toHaveAttribute("aria-expanded", "true");
  await trigger.click();
  const comparison = page.getByRole("region", {
    name: "Manage plan",
    exact: true,
  });
  await expect(comparison).toBeInViewport();
  await expect(comparison).toBeFocused();
  await expect(
    page.getByRole("button", { name: "Close comparison", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Choose a plan", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Choose Network", exact: true }),
  ).toBeEnabled();
});

for (const width of [320, 1440]) {
  test(`pending checkout remains immutable while comparing plans at ${width}px`, async ({ context, page }) => {
    const { calls } = await fixture(context, { pending: true });
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/subscription");
    await openSubscriptionReview(page);
    await page.getByRole("button", { name: "Choose a plan", exact: true }).click();
    await page.getByRole("button", { name: "Choose Essentials", exact: true }).click();
    await editSubscriptionBilling(page, "Billing period", "monthly");
    const review = page.getByRole("region", { name: "Payment review", exact: true });
    await expect(review).toContainText(/network/i);
    await expect(review).toContainText("Annual billing");
    await expect(review).toContainText("$432");
    await expect(review).toContainText("keeps its original plan, period and amount");
    await expect(review.getByRole("button", { name: "Resume secure checkout", exact: true })).toBeEnabled();
    expect(calls.some(call => call.path.endsWith("/quote") || call.path.endsWith("/checkout") || call.path.endsWith("/schedule"))).toBe(false);
  });
}

test("resuming a pending checkout uses its saved terms after browsing a different billing period", async ({
  context,
  page,
}) => {
  await fixture(context, { pending: true });
  const bodies: unknown[] = [];
  await page.route("**/api/backend/billing/checkout", (route) => {
    bodies.push(route.request().postDataJSON());
    return route.fulfill({
      json: {
        success: true,
        data: {
          authorizationUrl: "https://checkout.flutterwave.com/secure",
          reference,
        },
      },
    });
  });
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<p>Mock checkout</p>" }),
  );
  await page.goto("/subscription");
  await editSubscriptionBilling(page, "Billing period", "monthly");
  await page.getByRole("button", { name: "Choose a plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Choose Essentials", exact: true })
    .click();
  await page.getByRole("button", { name: "Review payment", exact: true }).click();
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Resume secure checkout", exact: true })
    .click();
  const checkout = await popup;
  await expect(checkout).toHaveURL("https://checkout.flutterwave.com/secure");
  await expect.poll(() => bodies.length).toBe(1);
  expect(bodies[0]).toEqual({
    plan: "network",
    cycle: "annual",
    gateway: "flutterwave",
    currency: "USD",
    callbackOrigin: new URL(page.url()).origin,
  });
  await checkout.close();
});

for (const width of [390, 1440]) {
  test(`closes pending checkout before changing paid terms at ${width}px`, async ({
    context,
    page,
  }) => {
    const { calls } = await fixture(context, { pending: true });
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/subscription");
    await page
      .getByRole("button", {
        name: "Close checkout and change plan",
        exact: true,
      })
      .click();
    await expect(
      page.getByRole("button", { name: "Resume secure checkout", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByText("Checkout closed. Choose your plan and billing period.", {
        exact: false,
      }),
    ).toBeVisible();
    expect(
      calls.find((call) => call.path.endsWith("/checkout/close"))?.body,
    ).toEqual({ reference });
    expect(calls.some((call) => call.path.endsWith("/checkout"))).toBe(false);
  });
}
test("explains a payment access hold in the billing design", async ({
  context,
  page,
}) => {
  await fixture(context, { active: false, review: true });
  await page.goto("/subscription");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "partial refund or an open dispute" }),
  ).toContainText("Other paid periods remain available");
});
