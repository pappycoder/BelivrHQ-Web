/** Run with the isolated Backend/scripts/preview-registration.cjs and web dev server. */
const { chromium, expect } = require("@playwright/test");
(async () => {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 1080 },
    serviceWorkers: "block",
    reducedMotion: "reduce",
  });
  // No browser request reaches a real checkout or other external service.
  await context.route("https://checkout.flutterwave.com/**", async (route) => {
    const ref = new URL(route.request().url()).searchParams.get("reference");
    const response = await context.request.get(
      "http://127.0.0.1:3110/__demo/card?reference=" + ref,
    );
    await route.fulfill({
      status: 302,
      headers: {
        Location: "http://127.0.0.1:3110/__demo/card?reference=" + ref,
      },
      body: "",
    });
  });
  await context.addInitScript(() => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (key) {
      return key.startsWith("belivrhq:tour:")
        ? "seen"
        : original.call(this, key);
    };
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  await page.goto("http://127.0.0.1:3110/__demo/reset");
  await expect(page.getByLabel("Church Name", { exact: true })).toBeVisible();
  await page
    .getByRole("button", { name: "Reject optional", exact: true })
    .click();
  await expect(
    page.getByRole("navigation", { name: "Registration progress" }),
  ).toContainText("Your church");
  await page
    .getByLabel("Church Name", { exact: true })
    .fill("Grace Community Church");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("First Name", { exact: true }).fill("Grace");
  await page.getByLabel("Last Name", { exact: true }).fill("Adeyemi");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.test");
  await page.getByLabel("Password", { exact: true }).fill("FictionalTest!2026");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("FictionalTest!2026");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("radio", { name: /Essentials/ })).toBeChecked();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByText(/one.*free|free.*month/i).first()).toBeVisible();
  await page.screenshot({
    path: "/tmp/belivrhq-registration-review.png",
    fullPage: true,
  });
  await page.getByRole("checkbox", { name: /I agree/ }).check();
  const protection = page.locator("[data-bot-protection]").last();
  if (await protection.isVisible()) {
    await protection.getByRole("checkbox").click();
    await expect(protection).toHaveAttribute("data-bot-verified", "true");
  }
  await page
    .getByRole("button", { name: "Continue to card verification", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Your first Essentials month is free" }),
  ).toBeVisible();
  const pay = page.getByRole("button", {
    name: "Verify card & start free month",
    exact: true,
  });
  await expect(pay).toBeDisabled();
  await expect(
    page.getByRole("region", { name: "Automatic renewal authorization" }),
  ).toContainText("$1");
  await page
    .getByLabel("Billing period", { exact: true })
    .selectOption("annual");
  await expect(
    page.getByRole("region", { name: "Automatic renewal authorization" }),
  ).toContainText("$108");
  await page
    .getByLabel("Payment currency", { exact: true })
    .selectOption("NGN");
  await expect(
    page.getByRole("region", { name: "Automatic renewal authorization" }),
  ).toContainText("₦1,500");
  await page
    .getByLabel("Payment currency", { exact: true })
    .selectOption("USD");
  await page
    .getByLabel("Billing period", { exact: true })
    .selectOption("monthly");
  await page.getByRole("checkbox", { name: /I authorize/ }).check();
  await expect(pay).toBeEnabled();
  await page.screenshot({
    path: "/tmp/belivrhq-card-checkout.png",
    fullPage: true,
  });
  const popupPromise = page.waitForEvent("popup");
  await pay.click();
  const popup = await popupPromise;
  await popup
    .getByRole("button", { name: "Simulate verified test card" })
    .click();
  await expect(page).toHaveURL(/login.*registered=1/, { timeout: 60000 });
  await page.goto("http://127.0.0.1:3110/__demo/billing");
  const renewal = page.getByRole("region", {
    name: "Automatic renewal",
    exact: true,
  });
  await expect(renewal).toContainText("Refund completed");
  await expect(renewal).toContainText("4242");
  await expect(renewal).toContainText("free Essentials month ends");
  await page.screenshot({
    path: "/tmp/belivrhq-billing-trial.png",
    fullPage: true,
  });
  await renewal
    .getByRole("button", { name: "Cancel automatic renewal", exact: true })
    .click();
  await page
    .getByRole("button", { name: "Confirm cancellation", exact: true })
    .click();
  await expect(renewal).toContainText("Off");
  await expect(renewal).toContainText("Your current access continues");
  await page.reload();
  await expect(renewal).toContainText("Automatic payment cancelled");
  const rejected = await context.request.post(
    "http://127.0.0.1:3110/__demo/renew",
  );
  expect(rejected.status()).toBe(409);
  await page.screenshot({
    path: "/tmp/belivrhq-billing-cancelled.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(renewal).toBeVisible();
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await browser.close();
  console.log(
    "PASS: five-step registration, consent gating, monthly/annual/NGN trial checkout, verified activation/refund, dashboard cancellation and no charge after cancellation; desktop/mobile layout.",
  );
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
