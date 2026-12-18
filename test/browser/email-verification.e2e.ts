import { test, expect, type Page } from "@playwright/test";
import { mockBotChallenges, verifyBotForm } from "../fixtures/bot-protection";
const challengeToken = "5d952169-0d95-4f73-bae7-f96b354ac007";
const pending = () => ({
  userId: "test-user",
  requiresEmailVerification: true,
  verificationMethod: "link",
  verificationEmail: "gr***@example.org",
  verificationEmailSent: true,
  verificationDelivery: "sent",
  challengeToken,
  verificationExpiresAt: Date.now() + 600000,
  resendAfterSeconds: 60,
});
test.beforeEach(async ({ context, page }) => {
  await mockBotChallenges(context);
  await context.route("**/api/session", (r) =>
    r.fulfill({ json: { hasSession: false } }),
  );
  await context.route("**/api/backend/auth/login", (r) =>
    r.fulfill({ json: { success: true, data: pending() } }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
});
async function signIn(page: Page) {
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("SyntheticPassword!27");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
}
async function enter(page: Page) {
  await page.goto("/login");
  await signIn(page);
  await expect(page).toHaveURL(/\/verify-email$/);
  await expect(
    page.getByRole("heading", { name: "Verify your email", exact: true }),
  ).toBeVisible();
}
test("unverified login automatically sends a confirmation link and shows a notice without OTP fields", async ({
  page,
  context,
}) => {
  await enter(page);
  await expect(page.locator("[data-auth-shell]")).toBeVisible();
  await expect(page.locator("[data-bot-protection]")).toHaveCount(0);
  await expect(
    page.getByText("Confirmation email sent", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText(
      "Open the confirmation link sent to gr***@example.org, then return to sign in.",
    ),
  ).toBeVisible();
  await expect(
    page.getByLabel("Verification code", { exact: true }),
  ).toHaveCount(0);
  expect(
    (await context.cookies()).some(
      (c) => c.name === "belivrhq_token" && c.value,
    ),
  ).toBe(false);
  await expect(page.locator("body")).toHaveJSProperty(
    "scrollWidth",
    await page.evaluate(() => window.innerWidth),
  );
});
test("confirmation-link resend is scoped and waits for the cooldown", async ({
  page,
  context,
}) => {
  let calls = 0;
  await context.route("**/api/backend/auth/email/resend", async (r) => {
    calls++;
    const body = r.request().postDataJSON();
    expect(body.challengeToken).toBe(challengeToken);
    expect(body).not.toHaveProperty("email");
    expect(body).not.toHaveProperty("altcha");
    expect(body).not.toHaveProperty("code");
    await r.fulfill({ json: { success: true, data: pending() } });
  });
  await enter(page);
  await expect(
    page.getByRole("button", { name: /Resend link in/ }),
  ).toBeDisabled();
  await page.clock.install();
  await page.clock.fastForward(61000);
  await expect(page.locator("[data-bot-protection]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Resend confirmation link", exact: true })
    .click();
  await expect(
    page.getByText("Confirmation email sent", { exact: true }),
  ).toBeVisible();
  expect(calls).toBe(1);
  await expect(
    page.getByRole("button", { name: /Resend link in/ }),
  ).toBeDisabled();
});
test("delivery failures use the shared error toast and keep the link instructions", async ({
  page,
  context,
}) => {
  await context.route("**/api/backend/auth/email/resend", (r) =>
    r.fulfill({
      status: 503,
      json: {
        success: false,
        error: {
          message: "Could not send the confirmation email. Please try again.",
        },
      },
    }),
  );
  await enter(page);
  await page.clock.install();
  await page.clock.fastForward(61000);
  await expect(page.locator("[data-bot-protection]")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Resend confirmation link", exact: true })
    .click();
  await expect(
    page.getByText("Could not resend confirmation email", { exact: true }),
  ).toBeVisible();
  await expect(page).toHaveURL(/\/verify-email$/);
});
for (const delivery of ["rate_limited", "unavailable"])
  test(`login does not claim email was sent when ${delivery}`, async ({
    page,
    context,
  }) => {
    await context.route("**/api/backend/auth/login", (r) =>
      r.fulfill({
        json: {
          success: true,
          data: {
            ...pending(),
            verificationEmailSent: false,
            verificationDelivery: delivery,
          },
        },
      }),
    );
    await enter(page);
    await expect(
      page.getByText("Confirmation email sent", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByLabel("Verification code", { exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("status").filter({
        hasText:
          delivery === "unavailable"
            ? "We couldn’t send a new link"
            : "Check your inbox and spam folder",
      }),
    ).toBeVisible();
  });
test("after email-link confirmation sign-in still requires the existing authenticator", async ({
  page,
  context,
}) => {
  await enter(page);
  await context.route("**/api/backend/auth/login", (r) =>
    r.fulfill({
      json: {
        success: true,
        data: {
          userId: "test-user",
          requiresTwoFactor: true,
          twoFactorMethod: "authenticator",
          challengeToken: "mfa-challenge",
        },
      },
    }),
  );
  await page
    .getByRole("link", { name: "Back to sign in", exact: true })
    .click();
  await signIn(page);
  await expect(
    page.getByRole("heading", { name: "Verify Your Identity" }),
  ).toBeVisible();
  expect(
    (await context.cookies()).some(
      (c) => c.name === "belivrhq_token" && c.value,
    ),
  ).toBe(false);
});
test("opening verification without a challenge asks for password sign-in and workspace stays protected", async ({
  page,
}) => {
  await page.goto("/verify-email");
  await expect(
    page.getByText("Sign in to receive a confirmation link."),
  ).toBeVisible();
  const response = await page.request.get("/home", { maxRedirects: 0 });
  expect(response.status()).toBe(307);
  expect(response.headers().location).toContain("/login");
});
test("confirmation-link page retains light and dark auth designs", async ({
  context,
  page,
}, testInfo) => {
  await context.addInitScript(() => {
    localStorage.setItem("theme", "light");
  });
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
  await expect(page.locator("html")).toHaveClass(/light/);
  await page.screenshot({
    path: `.ops/ci-verification/email-link-${testInfo.project.name}-light.png`,
    fullPage: true,
  });
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.screenshot({
    path: `.ops/ci-verification/email-link-${testInfo.project.name}-dark.png`,
    fullPage: true,
  });
});

test("confirmation-link return tokens do not become browser workspace credentials", async ({
  page,
  context,
}) => {
  await page.goto(
    "/login#access_token=provider-link-token&refresh_token=provider-link-refresh",
  );
  await expect(page.getByLabel("Email Address", { exact: true })).toBeVisible();
  await expect(page).toHaveURL(/\/login$/);
  expect(
    await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    ),
  ).not.toContain("provider-link-token");
  expect(
    (await context.cookies()).some(
      (c) => c.name === "belivrhq_token" && c.value,
    ),
  ).toBe(false);
});

test("confirmation displays success only after the provider credential is validated", async({page,context})=>{
  let confirmation:unknown;
  await page.route("**/api/backend/auth/email/confirm",r=>{confirmation=r.request().postDataJSON();return r.fulfill({json:{success:true,data:{verified:true}}})});
  await page.goto("/confirm-email#access_token=signup-confirmation-credential&type=signup");
  await expect(page).toHaveURL(/\/confirm-email$/);
  await page.getByRole("button",{name:"Confirm email",exact:true}).click();
  await expect(page.getByRole("heading",{name:"Email confirmed",exact:true})).toBeVisible();
  expect(confirmation).toEqual({token:"signup-confirmation-credential"});
  expect((await context.cookies()).find(c=>c.name==="belivrhq_token")).toBeUndefined();
});
test("an expired confirmation cannot show a successful verification",async({page})=>{
  await page.route("**/api/backend/auth/email/confirm",r=>r.fulfill({status:400,json:{success:false,error:{message:"This confirmation link is invalid or expired."}}}));
  await page.goto("/confirm-email#access_token=expired-confirmation-credential&type=signup");
  await page.getByRole("button",{name:"Confirm email",exact:true}).click();
  await expect(page.getByRole("status")).toContainText("invalid or expired");
  await expect(page.getByRole("heading",{name:"Email confirmed",exact:true})).toHaveCount(0);
});
