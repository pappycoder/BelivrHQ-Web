import { mockBotChallenges, verifyBotForm } from "../fixtures/bot-protection";
import { subscriptionFixture as fixture } from "../fixtures/subscription";
import {
  selectSubscriptionOption,
  expectSubscriptionOptions,
  openSubscriptionReview,
  editSubscriptionBilling,
} from "./subscription-select";
import { test, expect } from "@playwright/test";

test("Paid Essentials registration preserves the chosen currency and billing period", async ({
  page,
  context,
}) => {
  await fixture(context);
  await page.goto("/#pricing");
  await selectSubscriptionOption(page, "Subscription currency", "NGN");
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Essentials", exact: true }),
  });
  await expect(card.getByText("₦7,501", { exact: true })).toBeVisible();
  await expect(
    card.getByText("1 month free trial", { exact: true }),
  ).toBeVisible();
  await expectSubscriptionOptions(page, "Subscription currency", [
    "USD",
    "NGN",
  ]);
  await expect(
    page.getByRole("link", { name: "Rates by ExchangeRate-API" }),
  ).toBeVisible();
  await page.getByRole("button", { name: /Yearly Save 5%/ }).click();
  await expect(
    card.locator("strong").getByText("₦85,507", { exact: true }),
  ).toHaveCount(1);
  await expect(
    card.locator("strong").getByText("₦85,507", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("region", { name: "Start with 1 month free.", exact: true }),
  ).toHaveCount(0);
  await card
    .getByRole("button", { name: "Explore Essentials plan", exact: true })
    .click();
  await page
    .getByRole("link", { name: "Choose paid Essentials", exact: true })
    .click();
  await expect(page).toHaveURL(/plan=essentials&cycle=annual&currency=NGN/);
  await page.getByLabel("Church Name", { exact: true }).fill("Grace Church");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("First Name", { exact: true }).fill("Grace");
  await page.getByLabel("Last Name", { exact: true }).fill("Admin");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.test");
  await page
    .getByLabel("Password", { exact: true })
    .fill("StrongPassword!2026");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("StrongPassword!2026");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.getByLabel("Subscription currency", { exact: true }),
  ).toHaveText("NGN");
  await expect(
    page.getByRole("radio", { name: /Essentials ₦85,507/ }),
  ).toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText("₦85,507", { exact: true })).toBeVisible();
  await expect(
    page.getByLabel("Subscription currency", { exact: true }),
  ).toHaveText("NGN");
  await expect(
    page.getByRole("link", { name: "Rates by ExchangeRate-API" }),
  ).toBeVisible();
});

test("checkout submits the reviewed currency and quote; historical NGN stays NGN", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Mock checkout" }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(page.getByText(/^\$5\s+due$/)).toBeVisible();
  await page.locator("summary").filter({ hasText: "Payment history" }).click();
  await expect(page.getByText("₦10,000", { exact: true })).toBeVisible();
  await editSubscriptionBilling(page, "Payment currency", "NGN");
  await expect(
    page.getByRole("region", { name: "Payment review", exact: true }),
  ).toContainText("NGN");
  await expect(page.getByText(/^₦7,501\s+due$/)).toBeVisible();
  await expect(page.getByText("₦10,000", { exact: true })).toBeVisible();
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout.flutterwave.com/currency-fixture",
  );
  await popup.close();
  await page.bringToFront();
  await expect(page).toHaveURL(/\/subscription$/);
  expect(state.checkouts).toEqual([
    expect.objectContaining({
      currency: "NGN",
      quoteId: "BHQQUOTE_" + "b".repeat(32),
      plan: "essentials",
    }),
  ]);
});

test("glass checkout dropdowns offer USD and send the selected USD annual quote", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true);
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Mock checkout" }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page
    .getByRole("button", { name: "Billing options", exact: true })
    .click();
  const currency = page.getByRole("combobox", {
    name: "Payment currency",
    exact: true,
  });
  const period = page.getByRole("combobox", {
    name: "Billing period",
    exact: true,
  });
  await expect(currency).toHaveAttribute("data-slot", "select-trigger");
  await expect(period).toHaveAttribute("data-slot", "select-trigger");
  await expectSubscriptionOptions(page, "Payment currency", ["NGN", "USD"]);
  await selectSubscriptionOption(page, "Billing period", "annual");
  await selectSubscriptionOption(page, "Payment currency", "USD");
  await currency.click();
  await expect(
    page.getByRole("option", { name: "USD", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "/tmp/belivrhq-subscription-usd-dropdown.png",
  });
  await page.keyboard.press("Escape");
  await page
    .getByRole("button", { name: "Review payment", exact: true })
    .click();
  await expect(page.getByText(/^\$57\s+due$/)).toBeVisible();
  await page.locator("summary").filter({ hasText: "Payment history" }).click();
  await expect(page.getByText("₦10,000", { exact: true })).toBeVisible();
  const popup = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  const checkoutWindow = await popup;
  await expect(checkoutWindow).toHaveURL(
    "https://checkout.flutterwave.com/currency-fixture",
  );
  await checkoutWindow.close();
  await page.bringToFront();
  expect(state.checkouts[0]).toMatchObject({
    currency: "USD",
    cycle: "annual",
    quoteId: "BHQQUOTE_" + "b".repeat(32),
  });
});

test("an NGN-only merchant clearly quotes NGN while displaying USD", async ({
  page,
  context,
}) => {
  const state = await fixture(context, true, false, false);
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(
    page.getByRole("region", { name: "Payment review", exact: true }),
  ).toContainText("NGN");
  await expect(page.getByText(/^₦7,501\s+due$/)).toBeVisible();
  await expect(page.getByText(/Your payment is in NGN/)).toBeVisible();
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Mock checkout" }),
  );
  const captured = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  const checkoutWindow = await captured;
  await expect(checkoutWindow).toHaveURL(
    "https://checkout.flutterwave.com/currency-fixture",
  );
  await checkoutWindow.close();
  await page.bringToFront();
  expect(state.checkouts[0]).toMatchObject({
    currency: "NGN",
    quoteId: "BHQQUOTE_" + "b".repeat(32),
  });
});

test("failed conversions show no invented local price and can return to USD", async ({
  page,
  context,
}) => {
  await context.addInitScript(()=>localStorage.setItem("belivrhq:subscription-currency","USD"));
  await fixture(context, false, true);
  await page.goto("/#pricing");
  await selectSubscriptionOption(page, "Subscription currency", "NGN");
  await expect(
    page.getByText("Rate unavailable", { exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByText("Conversion unavailable. Try again or select USD."),
  ).toBeVisible();
  await selectSubscriptionOption(page, "Subscription currency", "USD");
  const card = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Essentials", exact: true }),
  });
  await expect(card.getByText("$5", { exact: true })).toBeVisible();
});

test("converted subscription prices and payment controls fit a phone", async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await fixture(context, true);
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await editSubscriptionBilling(page, "Payment currency", "NGN");
  await expect(page.getByText(/^₦7,501\s+due$/)).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await page
    .getByRole("button", { name: "Billing options", exact: true })
    .click();
  await page
    .getByLabel("Payment currency", { exact: true })
    .scrollIntoViewIfNeeded();
  await page.screenshot({ path: "/tmp/belivrhq-usd-billing-mobile.png" });
});

test("a saved currency disabled for the merchant returns to USD base display", async ({
  page,
  context,
}) => {
  await context.addInitScript(() =>
    localStorage.setItem("belivrhq:subscription-currency", "EUR"),
  );
  await fixture(context);
  await page.goto("/#pricing");
  const selector = page.getByLabel("Subscription currency", { exact: true });
  await expect(selector).toHaveText("USD");
  await expectSubscriptionOptions(page, "Subscription currency", [
    "USD",
    "NGN",
  ]);
  const essentials = page.getByRole("article").filter({
    has: page.getByRole("heading", { name: "Essentials", exact: true }),
  });
  await expect(essentials.getByText("$5", { exact: true })).toBeVisible();
  await expect(
    essentials.getByText("1 month free trial", { exact: true }),
  ).toBeVisible();
});

for (const holdExit of [false, true])
  test(`USD and NGN stay available in select plan and review during a catalog outage${holdExit ? " while the previous step exits" : ""}`, async ({
    page,
    context,
  }) => {
    await fixture(context, false, false, true, false, true);
    await mockBotChallenges(context);
    await page.goto("/register?plan=essentials&currency=USD");
    await page
      .getByLabel("Church Name", { exact: true })
      .fill("Grace Preview Church");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await page.getByLabel("First Name", { exact: true }).fill("Grace");
    await page.getByLabel("Last Name", { exact: true }).fill("Admin");
    await page
      .getByLabel("Email Address", { exact: true })
      .fill("grace@example.test");
    await page
      .getByLabel("Password", { exact: true })
      .fill("StrongPassword!2026");
    await page
      .getByLabel("Confirm Password", { exact: true })
      .fill("StrongPassword!2026");
    await page.getByRole("button", { name: "Continue", exact: true }).click();
    await expectSubscriptionOptions(page, "Subscription currency", [
      "USD",
      "NGN",
    ]);
    if (holdExit) {
      // Freeze the exit after submitting, so the old panel cannot disappear before
      // we verify it has stopped exposing controls. Real clicks remain covered below.
      await page.clock.install();
      await page.clock.pauseAt(
        new Date((await page.evaluate(() => Date.now())) + 1000),
      );
      await page
        .getByRole("button", { name: "Continue", exact: true })
        .press("Enter");
      await expect(
        page.getByRole("combobox", {
          name: "Subscription currency",
          exact: true,
        }),
      ).toHaveCount(0);
      const outgoing = page.getByRole("group", {
        name: "Select your plan",
        exact: true,
        includeHidden: true,
      });
      await expect(outgoing).toHaveAttribute("inert", "");
      await expect(outgoing).toHaveAttribute("aria-hidden", "true");
      await page.clock.resume();
    } else {
      await page.getByRole("button", { name: "Continue", exact: true }).click();
    }

    await expect(
      page.getByRole("heading", { name: "Review your details", exact: true }),
    ).toBeVisible();
    await expectSubscriptionOptions(page, "Subscription currency", [
      "USD",
      "NGN",
    ]);
    // The held-animation case ends at the transition boundary. The original
    // real-time case below covers conversion errors, verification and recovery.
    if (holdExit) return;
    await selectSubscriptionOption(page, "Subscription currency", "NGN");
    await expect(
      page.getByText("Conversion unavailable. Try again or select USD."),
    ).toBeVisible();
    await verifyBotForm(page);
    const next = page.getByRole("button", {
      name: "Continue to payment",
      exact: true,
    });
    await expect(next).toBeDisabled();
    await selectSubscriptionOption(page, "Subscription currency", "USD");
    await expect(next).toBeEnabled();
  });
