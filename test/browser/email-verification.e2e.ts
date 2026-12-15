import { test, expect, type Page } from "@playwright/test";
import { mockBotChallenges, verifyBotForm } from "../fixtures/bot-protection";
const challengeToken = "5d952169-0d95-4f73-bae7-f96b354ac007";
const pending = () => ({
  userId: "test-user",
  requiresEmailVerification: true,
  challengeToken,
  verificationEmail: "gr***@example.org",
  verificationExpiresAt: Date.now() + 600000,
  verificationCodeLength: 6,
  resendAfterSeconds: 60,
});
test.beforeEach(async ({ context, page }) => {
  await mockBotChallenges(context);
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: false } }),
  );
  await context.route("**/api/backend/auth/login", (route) =>
    route.fulfill({ json: { success: true, data: pending() } }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
});
async function enter(page: Page) {
  await page.goto("/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!27");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/verify-email$/);
  await expect(
    page.getByRole("heading", { name: "Verify your email", exact: true }),
  ).toBeVisible();
}
test("unverified sign-in uses the shared auth shell and keeps verification errors recoverable", async ({
  page,
  context,
}) => {
  await context.route("**/api/backend/auth/email/verify", (route) =>
    route.fulfill({
      status: 400,
      json: {
        success: false,
        error: {
          message: "Invalid or expired code. Check your email and try again.",
        },
      },
    }),
  );
  await enter(page);
  await expect(page.locator("[data-auth-shell]")).toBeVisible();
  await expect(
    page.getByText("Enter the code sent to gr***@example.org."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Resend code in/ }),
  ).toBeDisabled();
  await page.getByLabel("Verification code", { exact: true }).fill("000000");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(
    page.getByText("Invalid or expired code. Check your email and try again."),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/verify-email$/);
  expect(
    (await context.cookies()).some(
      (cookie) => cookie.name === "belivrhq_token" && cookie.value,
    ),
  ).toBe(false);
  await expect(page.locator("body")).toHaveJSProperty(
    "scrollWidth",
    await page.evaluate(() => window.innerWidth),
  );
});
test("confirmed email continues into the existing authenticator gate", async ({
  page,
  context,
}) => {
  await context.route("**/api/backend/auth/email/verify", async (route) => {
    expect(route.request().postDataJSON()).toMatchObject({
      challengeToken,
      code: "042819",
    });
    await route.fulfill({
      json: {
        success: true,
        data: {
          userId: "test-user",
          email: "grace@example.org",
          requiresTwoFactor: true,
          twoFactorMethod: "authenticator",
          challengeToken: "mfa-challenge",
        },
      },
    });
  });
  await enter(page);
  await page.getByLabel("Verification code", { exact: true }).fill("042819");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(
    page.getByRole("heading", { name: "Verify Your Identity" }),
  ).toBeVisible();
  await expect(
    page.getByText("Two-factor authentication required"),
  ).toBeVisible();
  expect(
    (await context.cookies()).some(
      (cookie) => cookie.name === "belivrhq_token" && cookie.value,
    ),
  ).toBe(false);
});
test("resend waits for the cooldown and replaces the pending challenge", async ({
  page,
  context,
}) => {
  let calls = 0;
  const replacement = "6d952169-0d95-4f73-bae7-f96b354ac007";
  await context.route("**/api/backend/auth/email/resend", async (route) => {
    calls++;
    expect(route.request().postDataJSON().challengeToken).toBe(challengeToken);
    await route.fulfill({
      json: {
        success: true,
        data: { ...pending(), challengeToken: replacement },
      },
    });
  });
  await context.route("**/api/backend/auth/email/verify", async (route) => {
    expect(route.request().postDataJSON().challengeToken).toBe(replacement);
    await route.fulfill({
      status: 400,
      json: { success: false, error: { message: "Invalid or expired code." } },
    });
  });
  await enter(page);
  await page.clock.install();
  await page.clock.fastForward(61000);
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Resend code", exact: true }).click();
  await expect(page.getByText("New code sent", { exact: true })).toBeVisible();
  expect(calls).toBe(1);
  await expect(
    page.getByRole("button", { name: /Resend code in/ }),
  ).toBeDisabled();
  await page.getByLabel("Verification code", { exact: true }).fill("123456");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(
    page.getByText("Invalid or expired code.", { exact: true }),
  ).toBeVisible();
});
test("opening verification without a challenge asks for sign-in and workspace remains protected", async ({
  page,
}) => {
  await page.goto("/verify-email");
  await expect(
    page.getByText("Sign in to request your verification code."),
  ).toBeVisible();
  await expect(
    page.getByLabel("Verification code", { exact: true }),
  ).toHaveCount(0);
  const response = await page.request.get("/home", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toContain("/login");
});
test("verified email opens the existing workspace flow without another password prompt", async ({
  page,
  context,
}) => {
  await context.route("**/api/backend/auth/email/verify", (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          userId: "test-user",
          email: "grace@example.org",
          sessionEstablished: true,
        },
      },
    }),
  );
  await context.route("**/api/backend/profiles/me", (route) =>
    route.fulfill({
      json: { success: true, data: { status: "active", permissions: [] } },
    }),
  );
  await context.route(
    (url) => url.pathname === "/home",
    (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<html><body>Verified workspace destination</body></html>",
      }),
  );
  await enter(page);
  await page.getByLabel("Verification code", { exact: true }).fill("042819");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Verify email", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
});
test("verification matches the existing light and dark auth designs", async ({
  page,
}, testInfo) => {
  await enter(page);
  await page
    .getByRole("button", { name: "Reject optional", exact: true })
    .click();
  await expect(
    page
      .getByRole("heading", { name: "Verify your email", exact: true })
      .locator("..")
      .locator(".."),
  ).toHaveCSS("opacity", "1");
  await expect(
    page.getByRole("button", { name: "Switch to dark mode" }),
  ).toBeVisible();
  await page.screenshot({
    path: `.ops/ci-verification/email-verification-${testInfo.project.name}-light.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(
    page.getByRole("button", { name: "Switch to light mode" }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({
    path: `.ops/ci-verification/email-verification-${testInfo.project.name}-dark.png`,
    fullPage: true,
  });
});
