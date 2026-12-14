import { test, expect } from "@playwright/test";
import { subscriptionFixture } from "../fixtures/subscription";
import { selectSubscriptionOption } from "./subscription-select";

for (const width of [320, 1440])
  for (const theme of ["light", "dark"]) {
    test(`subscription choices reveal the next section at ${width}px in ${theme}`, async ({
      page,
      context,
    }) => {
      await page.setViewportSize({ width, height: 1000 });
      await page.emulateMedia({ reducedMotion: "reduce" });
      await context.addInitScript((theme) => {
        localStorage.setItem("theme", theme);
        localStorage.setItem(
          "belivrhq-cookie-preferences",
          JSON.stringify({
            version: 1,
            savedAt: Date.now(),
            support: false,
            diagnostics: false,
          }),
        );
      }, theme);
      const state = await subscriptionFixture(context, true);
      await context.route("https://checkout.flutterwave.com/**", (route) =>
        route.fulfill({ body: "Mock checkout" }),
      );
      await page.goto("/subscription");
      const plans = page.getByRole("button", {
        name: "Choose a plan",
        exact: true,
      });
      const billing = page.getByRole("button", {
        name: "Billing options",
        exact: true,
      });
      const review = page.getByRole("button", {
        name: "Review and pay",
        exact: true,
      });
      await expect(plans).toHaveAttribute("aria-expanded", "true");
      await expect(billing).toBeDisabled();
      await expect(
        page.getByRole("combobox", { name: "Payment currency", exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Continue to payment", exact: true }),
      ).toHaveCount(0);
      await page
        .getByRole("button", { name: "Choose Community", exact: true })
        .click();
      await expect(billing).toHaveAttribute("aria-expanded", "true");
      await expect(billing).toBeFocused();
      await expect(plans).toHaveAttribute("aria-expanded", "false");
      await selectSubscriptionOption(page, "Billing period", "annual");
      await selectSubscriptionOption(page, "Payment currency", "USD");
      await page
        .getByRole("button", { name: "Review payment", exact: true })
        .click();
      await expect(review).toHaveAttribute("aria-expanded", "true");
      await expect(
        page.getByRole("region", { name: "Payment review", exact: true }),
      ).toContainText("Annual billing");
      await expect(page.getByText(/^\$114\s+due$/)).toBeVisible();
      await billing.click();
      await expect(
        page.getByRole("combobox", { name: "Billing period", exact: true }),
      ).toHaveText("Yearly · save 5%");
      await expect(
        page.getByRole("combobox", { name: "Payment currency", exact: true }),
      ).toHaveText("USD");
      await page
        .getByRole("button", { name: "Review payment", exact: true })
        .click();
      await expect(
        page.getByText("₦10,000", { exact: true }),
      ).not.toBeVisible();
      await page
        .locator("summary")
        .filter({ hasText: "Payment history" })
        .click();
      await expect(page.getByText("₦10,000", { exact: true })).toBeVisible();
      expect(state.checkouts).toHaveLength(0);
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
        plan: "community",
        currency: "USD",
        cycle: "annual",
      });
      expect(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      ).toBe(true);
      await page.screenshot({
        path: `/tmp/belivrhq-progressive-subscription-${width}-${theme}.png`,
        fullPage: true,
      });
    });
  }

test("quote errors use the workspace card and retry without losing the selected plan", async ({
  page,
  context,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await subscriptionFixture(context, true, false, true, true);
  await page.goto("/subscription");
  await page
    .getByRole("button", { name: "Choose Essentials", exact: true })
    .click();
  await selectSubscriptionOption(page, "Billing period", "annual");
  await page
    .getByRole("button", { name: "Review payment", exact: true })
    .click();
  const error = page
    .getByRole("alert")
    .filter({
      has: page.getByRole("heading", {
        name: "Unable to calculate your payment",
      }),
    });
  await expect(error).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeDisabled();
  let navigations = 0;
  page.on("framenavigated", (frame) => {
    if (frame === page.mainFrame()) navigations++;
  });
  await error.getByRole("button", { name: "Try again", exact: true }).click();
  await expect(page.getByText(/^\$57\s+due$/)).toBeVisible();
  await expect(error).toHaveCount(0);
  expect(navigations).toBe(0);
  await page
    .getByRole("button", { name: "Billing options", exact: true })
    .click();
  await expect(
    page.getByRole("combobox", { name: "Billing period", exact: true }),
  ).toHaveText("Yearly · save 5%");
});
