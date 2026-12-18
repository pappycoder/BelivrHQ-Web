import { openSubscriptionReview, editSubscriptionBilling } from "./subscription-select";
import { LEGAL_VERSION } from "../../src/lib/legal/company";
import { mockBotChallenges, verifyBotForm } from "../fixtures/bot-protection";
import { mockTawkWidget } from "../fixtures/tawk-widget";
import { test, expect, type BrowserContext, type Page } from "@playwright/test";
const reference = "BHQSUB_" + "a".repeat(32);
async function publicSession(context: BrowserContext) {
  await context.route("**/api/session", (r) =>
    r.fulfill({ json: { hasSession: false } }),
  );
}
async function churchStep(page: Page) {
  await page
    .getByLabel("Church Name", { exact: true })
    .fill("Grace Community Church");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
async function accountStep(page: Page) {
  await page.getByLabel("First Name", { exact: true }).fill("Grace");
  await page.getByLabel("Last Name", { exact: true }).fill("Admin");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("LongUniquePassword!27");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("LongUniquePassword!27");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
}
test.beforeEach(async ({ page, context }) => {
  await mockBotChallenges(context);
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: mockTawkWidget,
    }),
  );
  await page.emulateMedia({ reducedMotion: "reduce" });
});
for (const entry of ["/login", "/register"]) {
  test(`restored session at ${entry} opens the workspace home`, async ({
    page,
    context,
  }) => {
    await context.route("**/api/session", (route) =>
      route.fulfill({ json: { hasSession: true } }),
    );
    await context.route("**/api/backend/auth/session", (route) =>
      route.fulfill({
        json: {
          success: true,
          data: { userId: "restored-user", email: "restored@example.org" },
        },
      }),
    );
    // Isolate entry routing, including Next's RSC cache query, from workspace loading.
    await context.route((url) => url.pathname === "/home", (route) =>
      route.fulfill({
        contentType: "text/html",
        body: "<html><body>Workspace home</body></html>",
      }),
    );
    const dashboardRequests: string[] = [];
    page.on("request", (request) => {
      if (new URL(request.url()).pathname === "/dashboard")
        dashboardRequests.push(request.url());
    });
    await page.goto(entry);
    await expect(page).toHaveURL(/\/home$/);
    expect(dashboardRequests).toEqual([]);
  });
}
test("registration preserves edits and opens public billing without signing in when email confirmation is required", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.route("**/api/backend/auth/login", (r) =>
    r.fulfill({
      status: 401,
      json: { success: false, error: { message: "Email not confirmed" } },
    }),
  );
  let loginCalls = 0;
  await page.route("**/api/backend/auth/login", (route) => {
    loginCalls++;
    return route.fulfill({
      status: 401,
      json: { success: false, error: { message: "Email not confirmed" } },
    });
  });
  await page.route(
    "**/api/backend/billing/registration/subscription",
    (route) =>
      route.fulfill({
        status: 401,
        json: {
          success: false,
          error: { message: "Checkout fixture unavailable" },
        },
      }),
  );
  let payload: Record<string, unknown> | undefined;
  await page.route("**/api/backend/auth/register", (r) => {
    payload = r.request().postDataJSON();
    return r.fulfill({
      json: {
        success: true,
        data: { userId: "u", churchId: "c", email: "grace@example.org", requiresEmailConfirmation: true },
      },
    });
  });
  await page.goto("/register?plan=network&cycle=annual&currency=USD");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Church Name", { exact: true })).toBeFocused();
  await page.getByLabel("How did you hear about BelivrHQ?", { exact: false }).selectOption("recommendation");
  await churchStep(page);
  await accountStep(page);
  await expect(page.getByRole("radio", { name: /Network/ })).toBeChecked();
  await expect(
    page.getByRole("button", { name: "Yearly · save 5%", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Subscription currency", exact: true })).toHaveText("USD");
  await expect(page.getByText("$228", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Edit church", exact: true }).click();
  await expect(page.getByLabel("Church Name", { exact: true })).toHaveValue(
    "Grace Community Church",
  );
  await page
    .getByLabel("Church Name", { exact: true })
    .fill("Grace Church Updated");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByLabel("Email Address", { exact: true })).toHaveValue(
    "grace@example.org",
  );
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
  await verifyBotForm(page);
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  await expect(page).toHaveURL(/\/subscription$/);
  await expect(page.getByText("Confirmation email sent", { exact: true })).toBeVisible();
  expect(loginCalls).toBe(0);
  expect(payload).toMatchObject({
    termsAccepted: true,
    acceptedTermsVersion: LEGAL_VERSION,
    referralSource: "recommendation",
    churchName: "Grace Church Updated",
    plan: "network",
    billingCycle: "annual",
    email: "grace@example.org",
  });
  expect(payload).not.toHaveProperty("amount");
  expect(
    await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    ),
  ).not.toContain("LongUniquePassword");
});
test("mismatched passwords block account progress", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.goto("/register");
  await churchStep(page);
  await page.getByLabel("First Name", { exact: true }).fill("A");
  await page.getByLabel("Last Name", { exact: true }).fill("B");
  await page.getByLabel("Email Address", { exact: true }).fill("a@example.org");
  await page.getByLabel("Password", { exact: true }).fill("LongPassword1!");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("DifferentPassword2!");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(
    page.locator('[data-sonner-toast][data-type="error"]').filter({ hasText: "Passwords do not match." }),
  ).toContainText("Passwords do not match.");
  await expect(page.getByLabel("Email Address", { exact: true })).toBeVisible();
  const confirmation = page.getByLabel("Confirm Password", { exact: true });
  await expect(confirmation).toHaveAttribute("aria-invalid", "true");
  await confirmation.fill("LongPassword1!");
  await expect(confirmation).not.toHaveAttribute("aria-invalid", "true");
});
test("registration failure retains data for a safe retry", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.route("**/api/backend/auth/register", (r) =>
    r.fulfill({
      status: 503,
      json: { success: false, error: { message: "Unavailable" } },
    }),
  );
  await page.goto("/register");
  await churchStep(page);
  await accountStep(page);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
  await verifyBotForm(page);
  await page
    .getByRole("button", { name: "Start free trial", exact: true })
    .click();
  await expect(
    page.locator('[data-sonner-toast][data-type="error"]').filter({ hasText: /unavailable/i }),
  ).toContainText("unavailable");
  await expect(
    page.getByText("Grace Community Church", { exact: true }),
  ).toBeVisible();
});
async function billingSession(
  context: BrowserContext,
  options: {
    active?: boolean;
    grants?: string[];
    gateways?: string[];
    pending?: boolean;
    registration?: boolean;
    checkoutUrl?: string;
    readOnly?: boolean;
    verificationSequence?: (
      "pending" | "error" | "success" | "review" | "failed"
    )[];
    sharedPaymentState?: boolean;
    registrationUnavailableInReturn?: boolean;
  } = {},
) {
  let sharedPaid = false;
  if (options.sharedPaymentState)
    await context.exposeBinding("readPaymentOutcome", () =>
      sharedPaid ? "success" : "pending",
    );
  if (!options.registration)
    await context.addCookies([
      {
        name: "belivrhq_token",
        value: "billing-fixture",
        url: "http://127.0.0.1:3107",
      },
    ]);
  await context.addInitScript(
    ({ reference, options }) => {
      localStorage.setItem("belivrhq:subscription-currency", "USD");
      const original = window.fetch;
      let active = options.active ?? false;
      let authenticated = !options.registration;
      let plan = "essentials";
      let cycle = "monthly";
      let verificationCount = 0;
      let paymentCompleted = false;
      let checkoutClosed = false;
      const calls: { path: string; body: unknown }[] = [];
      Object.assign(window, { billingCalls: calls });
      window.fetch = async (input, init) => {
        const path = new URL(
          input instanceof Request ? input.url : String(input),
          location.origin,
        ).pathname;
        if (
          !path.startsWith("/api/") ||
          path.startsWith("/api/backend/bot-protection/")
        )
          return original(input, init);
        if (path === "/api/session")
          return new Response(JSON.stringify({ hasSession: authenticated }));
        const body = init?.body ? JSON.parse(String(init.body)) : undefined;
        calls.push({ path, body });
        let data: unknown = {};
        const status = () => ({
          registrationChurchId: options.registration ? "c" : undefined,
          active,
          subscription: {
            plan,
            cycle,
            paid_until: active ? "2027-01-18T00:00:00Z" : null,
          },
          gateways: options.gateways ?? ["flutterwave"],
          latestPayment:
            options.pending && !paymentCompleted && !checkoutClosed
              ? {
                  reference,
                  gateway: "flutterwave",
                  plan: "essentials",
                  cycle: "monthly",
                  amount: 10000,
                  currency: "NGN",
                }
              : null,
        });
        if (path.endsWith("/auth/register")) {
          plan = body.plan;
          cycle = body.billingCycle;
          authenticated = false;
          data = { userId: "u", churchId: "c", email: "grace@example.org" };
        } else if (path.endsWith("/auth/login")) {
          authenticated = true;
          data = {
            sessionEstablished: true,
            userId: "u",
            email: "grace@example.org",
          };
        } else if (path.endsWith("/auth/session"))
          data = { userId: "u", email: "admin@example.org" };
        else if (path.endsWith("/profiles/me"))
          data = {
            profileId: "p",
            userId: "u",
            churchId: "c",
            firstName: "Admin",
            lastName: "User",
            status: "active",
            role: ["church_admin"],
            isAdminHq: true,
            subscriptionReadOnly: options.readOnly,
            permissions: options.grants ?? ["billing:read", "billing:update"],
          };
        else if (
          path.endsWith("/billing/subscription") ||
          path.endsWith("/billing/registration/subscription")
        ) {
          if (options.registrationUnavailableInReturn &&
              new URLSearchParams(location.search).get("payment_window") === "1")
            return Response.json({ success: false, error: { message: "Checkout expired" } }, { status: 401 });
          data = status();
        } else if (
          path.endsWith("/billing/quote") ||
          path.endsWith("/billing/registration/quote")
        )
          data = {
            quoteId: "BHQQUOTE_" + "b".repeat(32),
            currency: body.currency,
            amount:
              ({ essentials: 5, community: 10, network: 20 }[
                body.plan as "essentials" | "community" | "network"
              ] || 5) *
              (body.cycle === "annual" ? 11.4 : 1) *
              1000,
            expiresAt: new Date(Date.now() + 900000).toISOString(),
            intent: "renewal",
            renewBy: "2027-01-18T00:00:00Z",
          };
        else if (
          path.endsWith("/billing/verify") ||
          path.endsWith("/billing/registration/verify")
        ) {
          const sequence = options.verificationSequence || ["success"];
          const next = options.sharedPaymentState
            ? await (
                window as unknown as {
                  readPaymentOutcome: () => Promise<string>;
                }
              ).readPaymentOutcome()
            : sequence[Math.min(verificationCount++, sequence.length - 1)];
          if (next === "error")
            return Response.json(
              {
                success: false,
                error: { message: "Verification temporarily unavailable" },
              },
              { status: 503 },
            );
          if (next === "success") {
            active = true;
            paymentCompleted = true;
          }
          data = {
            ...status(),
            verification: {
              reference: body.reference,
              status: ["success", "review"].includes(next) ? "success" : next,
              application_status:
                next === "review"
                  ? "review"
                  : next === "success"
                    ? "applied"
                    : "pending",
            },
          };
        } else if (
          path.endsWith("/billing/registration/checkout/close") ||
          path.endsWith("/billing/checkout/close")
        ) {
          checkoutClosed = true;
          data = status();
        } else if (
          (path.endsWith("/billing/checkout") ||
            path.endsWith("/billing/registration/checkout")) &&
          options.checkoutUrl
        )
          data = { authorizationUrl: options.checkoutUrl, reference };
        else if (
          path.endsWith("/billing/checkout") ||
          path.endsWith("/billing/registration/checkout")
        )
          return new Response(
            JSON.stringify({
              success: false,
              error: { message: "Provider temporarily unavailable" },
            }),
            { status: 503, headers: { "Content-Type": "application/json" } },
          );
        return new Response(JSON.stringify({ success: true, data }), {
          headers: { "Content-Type": "application/json" },
        });
      };
    },
    { reference, options },
  );
  return {
    completePayment: () => {
      sharedPaid = true;
    },
  };
}
test("registration opens the selected subscription for payment without signing in", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    registration: true,
    gateways: ["flutterwave"],
    checkoutUrl:
      "https://checkout-v2.dev-flutterwave.com/v3/hosted/pay/test-subscription",
    verificationSequence: ["pending"],
  });
  await context.route("https://checkout-v2.dev-flutterwave.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Secure Flutterwave checkout</h1>",
    }),
  );
  await page.goto("/register?plan=network&cycle=annual&currency=USD");
  await churchStep(page);
  await accountStep(page);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("checkbox", { name: /I am at least 18/ }).check();
  await verifyBotForm(page);
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  await expect(page).toHaveURL(/\/subscription$/);
  await page.getByRole("button", { name: "Billing options", exact: true }).click();
  await expect(page.getByLabel("Billing period")).toHaveText("Yearly · save 5%");
  await page.getByRole("button", { name: "Review payment", exact: true }).click();
  await expect(
    page.getByText("We save a payment token, never your card number or CVV.", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("heading", { name: "Activate your workspace" }),
  ).toBeVisible();
  const verifyCard = page.getByRole("button", { name: "Pay and activate", exact: true });
  await expect(verifyCard).toBeDisabled();
  await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
  await expect(verifyCard).toBeEnabled();
  const calls = await page.evaluate(
    () =>
      (
        window as unknown as {
          billingCalls: { path: string; body: Record<string, unknown> }[];
        }
      ).billingCalls,
  );
  expect(calls.filter((c) => c.path.endsWith("/auth/login"))).toHaveLength(0);
  await expect(page.getByLabel("Payment provider")).toHaveCount(0);
  expect(
    calls
      .filter(
        (c) =>
          c.path.endsWith("/billing/quote") ||
          c.path.endsWith("/billing/registration/quote"),
      )
      .at(-1)?.body,
  ).toMatchObject({
    plan: "network",
    cycle: "annual",
    gateway: "flutterwave",
    currency: "NGN",
  });
  expect(
    await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    ),
  ).not.toContain("LongUniquePassword");
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Pay and activate", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout-v2.dev-flutterwave.com/v3/hosted/pay/test-subscription",
  );
  await expect(page).toHaveURL(/\/subscription$/);
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./, {
      exact: true,
    }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Back to workspace", exact: true }),
  ).toHaveCount(0);
  expect(await popup.evaluate(() => window.opener === null)).toBe(true);
});

test("an unpaid administrator can reopen subscription checkout after a reload", async ({
  page,
  context,
}) => {
  await billingSession(context, { gateways: ["flutterwave"] });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeEnabled();
  await page.reload();
  await openSubscriptionReview(page);
  await expect(page.getByText("Pay securely with Flutterwave.", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeEnabled();
});

test("an expired administrator signs in to the workspace without being forced to billing", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    registration: true,
    readOnly: true,
    gateways: ["flutterwave"],
  });
  await context.route((url) => url.pathname === "/home", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Read-only workspace</h1>",
    }),
  );
  await page.goto("/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("grace@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("LongUniquePassword!27");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(page).toHaveURL(/\/home$/);
});

test("an interrupted pending checkout retries verification and recovers without another payment", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    checkoutUrl: "https://checkout.flutterwave.com/recovery-fixture",
    verificationSequence: ["pending", "error", "success"],
  });
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Pending payment" }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout.flutterwave.com/recovery-fixture",
  );
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./, {
      exact: true,
    }),
  ).toBeVisible();
  await popup.close();
  await page.bringToFront();
  await expect(page.getByText(/Connection interrupted/)).toBeVisible({
    timeout: 12000,
  });
  await expect(
    page.getByRole("link", { name: "Back to workspace", exact: true }),
  ).toHaveCount(0);
  await expect(page).toHaveURL(/\/home$/, { timeout: 25000 });
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(
    calls.filter(
      (c) =>
        c.path.endsWith("/billing/checkout") ||
        c.path.endsWith("/billing/registration/checkout"),
    ),
  ).toHaveLength(1);
  expect(
    calls.filter(
      (c) =>
        c.path.endsWith("/billing/verify") ||
        c.path.endsWith("/billing/registration/verify"),
    ).length,
  ).toBeGreaterThanOrEqual(3);
});

test("the verified return closes the second tab and wakes the original tab into home", async ({
  page,
  context,
}) => {
  const state = await billingSession(context, {
    checkoutUrl: "https://checkout.flutterwave.com/success-fixture",
    sharedPaymentState: true,
  });
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Pending payment" }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout.flutterwave.com/success-fixture",
  );
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./, {
      exact: true,
    }),
  ).toBeVisible();
  state.completePayment();
  await popup.goto(
    `${new URL(page.url()).origin}/subscription?tx_ref=${reference}&payment_window=1&status=successful`,
  );
  await expect(page).toHaveURL(/\/home$/, { timeout: 15000 });
  await expect.poll(() => popup.isClosed()).toBe(true);
});

test("a pending return survives reload and keeps checking without another callback", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    verificationSequence: ["pending", "success"],
  });
  await page.goto(`/subscription?tx_ref=${reference}&status=pending`);
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./, {
      exact: true,
    }),
  ).toBeVisible();
  await page.reload();
  await expect(page).toHaveURL(/\/home$/, { timeout: 15000 });
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(
    calls.filter(
      (c) =>
        c.path.endsWith("/billing/checkout") ||
        c.path.endsWith("/billing/registration/checkout"),
    ),
  ).toHaveLength(0);
});

test("resuming an open pending checkout reuses its window without navigating it from the parent", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    pending: true,
    checkoutUrl: "https://checkout.flutterwave.com/resume-fixture",
    verificationSequence: ["pending"],
  });
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({ body: "Pending payment" }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Resume secure checkout", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout.flutterwave.com/resume-fixture",
  );
  await page.bringToFront();
  await page
    .getByRole("button", { name: "Resume secure checkout", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Resume secure checkout", exact: true }),
  ).toBeEnabled();
  expect(context.pages()).toHaveLength(2);
  expect(popup.isClosed()).toBe(false);
  expect(errors.some((message) => message.includes("Unsafe attempt"))).toBe(
    false,
  );
});

test("an existing active plan and a success query parameter cannot confirm a pending upgrade", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    active: true,
    verificationSequence: ["pending"],
  });
  await page.goto(`/subscription?reference=${reference}&status=successful`);
  await expect(
    page.getByText(/^Waiting for Flutterwave to confirm your payment\./, {
      exact: true,
    }),
  ).toBeVisible();
  await page.evaluate((reference) => {
    localStorage.setItem(
      "belivrhq:subscription-payment-sync",
      JSON.stringify({
        churchId: "c",
        reference,
        status: "success",
        active: true,
      }),
    );
    window.dispatchEvent(
      new StorageEvent("storage", {
        key: "belivrhq:subscription-payment-sync",
        newValue: JSON.stringify({
          churchId: "c",
          reference,
          status: "success",
          active: true,
        }),
      }),
    );
  }, reference);
  await expect(page).toHaveURL(/\/subscription$/);
  await expect(
    page.getByRole("link", { name: "Back to workspace", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByText("Payment verified. Your subscription is active.", {
      exact: true,
    }),
  ).toHaveCount(0);
});

test("blocked pop-ups do not create a payment attempt", async ({
  page,
  context,
}) => {
  await billingSession(context);
  await context.addInitScript(() => {
    window.open = () => null;
  });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  await expect(page.getByText(/Allow pop-ups for BelivrHQ/)).toBeVisible();
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(
    calls.filter(
      (c) =>
        c.path.endsWith("/billing/checkout") ||
        c.path.endsWith("/billing/registration/checkout"),
    ),
  ).toHaveLength(0);
});

test("gateway return is verified server-side before entering the dashboard", async ({
  page,
  context,
}) => {
  await billingSession(context);
  await page.goto(`/subscription?reference=${reference}&status=success`);
  await expect(page).toHaveURL(/\/home$/);
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string; body: unknown }[] })
        .billingCalls,
  );
  expect(
    calls.filter(
      (c) =>
        c.path.endsWith("/billing/verify") ||
        c.path.endsWith("/billing/registration/verify"),
    ),
  ).toEqual([{ path: "/api/backend/billing/verify", body: { reference } }]);
});
test("checkout shows a recoverable error without losing the account", async ({
  page,
  context,
}) => {
  await billingSession(context);
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page.getByRole("button", { name: "Choose a plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Choose Network", exact: true })
    .click();
  await editSubscriptionBilling(page, "Billing period", "annual");
  await expect(page.getByRole("region", { name: "Payment review", exact: true })).toContainText("Annual billing · NGN");
  await expect(page.getByText(/^₦228,000\s+due$/)).toBeVisible();
  await page
    .getByRole("button", { name: "Continue to payment", exact: true })
    .click();
  await expect(page.locator('[data-sonner-toast][data-type="error"]')).toContainText("unavailable");
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeEnabled();
});
test("pending checkout is automatically checked after returning without a callback", async ({
  page,
  context,
}) => {
  await billingSession(context, { pending: true });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(page).toHaveURL(/\/home$/);
});
test("unconfigured platform gateway never offers payment", async ({
  page,
  context,
}) => {
  await billingSession(context, { gateways: [] });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(page.getByText(/Checkout is being configured/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeDisabled();
});
test("non-billing roles cannot initialize checkout", async ({
  page,
  context,
}) => {
  await billingSession(context, { grants: [] });
  await page.goto("/subscription");
  await expect(page.getByText("Access denied", { exact: true })).toBeVisible();
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(
    calls.some((call) =>
      /\/billing\/(?:registration\/)?checkout$/.test(call.path),
    ),
  ).toBe(false);
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toHaveCount(0);
});
for (const route of [
  "/login",
  "/register",
  "/forgot-password",
  "/reset-password",
])
  test(`mobile ${route} has no overflow and retains navigation`, async ({
    page,
    context,
  }) => {
    await publicSession(context);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(route);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await expect(
      page.getByRole("link", { name: "← Back to BelivrHQ", exact: true }),
    ).toHaveAttribute("href", "/");
    if (route === "/login")
      await expect(
        page.getByText("Quick sign-in (seeded accounts)", { exact: true }),
      ).toHaveCount(0);
  });
test("auth desktop design preview", async ({ page, context }) => {
  await publicSession(context);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/register");
  await expect(page.getByLabel("Church Name", { exact: true })).toBeVisible();
  await expect(
    page.locator('[aria-label="Illustration of a connected church workspace"]'),
  ).toHaveCount(0);
  await expect(
    page.getByRole("heading", { level: 1 }).locator("../.."),
  ).toHaveCSS("opacity", "1");
  await page.screenshot({
    path: "/tmp/belivrhq-auth-registration-desktop.png",
    fullPage: true,
  });
  await page.goto("/login");
  await expect(page.getByLabel("Email Address", { exact: true })).toBeVisible();
  await expect(
    page.getByRole("heading", { level: 1 }).locator("../.."),
  ).toHaveCSS("opacity", "1");
  await page.screenshot({
    path: "/tmp/belivrhq-auth-login-desktop.png",
    fullPage: true,
  });
});

test("password recovery sends the email and gives a non-enumerating confirmation", async ({
  page,
  context,
}) => {
  await publicSession(context);
  let body: unknown;
  await page.route("**/api/backend/auth/forgot-password", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, data: { success: true } } });
  });
  await page.goto("/forgot-password");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("recover@example.org");
  await verifyBotForm(page);
  await page
    .getByRole("button", { name: "Send reset link", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Check your email", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/If an account exists/)).toBeVisible();
  expect(body).toEqual({
    email: "recover@example.org",
    altcha: expect.any(String),
    website: "",
  });
});
test("reset password preserves the recovery token in memory and removes it from the URL", async ({
  page,
  context,
}) => {
  await publicSession(context);
  let body: unknown;
  await page.route("**/api/backend/auth/reset-password", (route) => {
    body = route.request().postDataJSON();
    return route.fulfill({ json: { success: true, data: { success: true } } });
  });
  await page.goto("/reset-password?token_hash=test-recovery-token");
  await expect(page).toHaveURL(/\/reset-password$/);
  await page
    .getByLabel("New Password", { exact: true })
    .fill("LongNewPassword!29");
  await page
    .getByLabel("Confirm Password", { exact: true })
    .fill("LongNewPassword!29");
  await verifyBotForm(page);
  await page
    .getByRole("button", { name: "Save new password", exact: true })
    .click();
  await expect(
    page.getByRole("heading", { name: "Password Reset Complete", exact: true }),
  ).toBeVisible();
  expect(body).toEqual({
    token: "test-recovery-token",
    altcha: expect.any(String),
    website: "",
    newPassword: "LongNewPassword!29",
  });
});
test("redesigned sign-in retains the authenticator and recovery-code flow", async ({
  page,
  context,
}) => {
  await publicSession(context);
  await page.route("**/api/backend/auth/login", (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          requiresTwoFactor: true,
          twoFactorMethod: "authenticator",
          challengeToken: "test-challenge",
          userId: "u",
          twoFactorEmail: "admin@example.org",
        },
      },
    }),
  );
  await page.goto("/login");
  await page
    .getByLabel("Email Address", { exact: true })
    .fill("admin@example.org");
  await page
    .getByLabel("Password", { exact: true })
    .fill("LongUniquePassword!29");
  await verifyBotForm(page);
  await page.getByRole("button", { name: "Sign In", exact: true }).click();
  await expect(
    page.getByRole("heading", { name: "Verify Your Identity", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByLabel("Verification Code", { exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Use a recovery code", exact: true })
    .click();
  await expect(page.getByLabel("Recovery Code", { exact: true })).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.stringify({ ...localStorage, ...sessionStorage }),
    ),
  ).not.toContain("test-challenge");
});

test("cancelled checkout keeps the account available for another attempt", async ({
  page,
  context,
}) => {
  await billingSession(context);
  await page.goto("/subscription?status=cancelled");
  await openSubscriptionReview(page);
  await expect(
    page.getByRole("status").filter({ hasText: "Payment was cancelled" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Continue to payment", exact: true }),
  ).toBeEnabled();
});

test("old dashboard bookmarks redirect to home with their query", async ({
  request,
}) => {
  const response = await request.get("/dashboard?from=bookmark", {
    maxRedirects: 0,
  });
  expect(response.status()).toBe(307);
  const destination = new URL(response.headers().location, response.url());
  expect(destination.origin).toBe(new URL(response.url()).origin);
  expect(destination.pathname).toBe("/home");
  expect(destination.search).toBe("?from=bookmark");
});

test("registration payment closes its tab and returns the initial tab to sign-in", async ({
  page,
  context,
}) => {
  const payment = await billingSession(context, {
    registration: true,
    sharedPaymentState: true,
    checkoutUrl: "https://checkout.flutterwave.com/registration-fixture",
  });
  await context.route("https://checkout.flutterwave.com/**", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<h1>Provider checkout</h1>",
    }),
  );
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
  const popupPromise = page.waitForEvent("popup");
  await page
    .getByRole("button", { name: "Pay and activate", exact: true })
    .click();
  const popup = await popupPromise;
  await expect(popup).toHaveURL(
    "https://checkout.flutterwave.com/registration-fixture",
  );
  payment.completePayment();
  await popup
    .goto(
      `/subscription?payment_window=1&reference=${reference}&status=successful`,
    )
    .catch((error) => {
      if (!popup.isClosed()) throw error;
    });
  await expect.poll(() => popup.isClosed()).toBe(true);
  await expect(page).toHaveURL(/\/login\?registered=1&subscription=active$/);
  await expect(
    page.getByRole("status").filter({ hasText: "Your payment is confirmed" }),
  ).toBeVisible();
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(calls.some((call) => call.path.endsWith("/auth/login"))).toBe(false);
});

test("registration closes a delayed returning tab after the hidden original tab has already verified payment", async ({
  page, context,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, get: () => "hidden" });
  });
  const payment = await billingSession(context, {
    registration: true, sharedPaymentState: true,
    registrationUnavailableInReturn: true,
    checkoutUrl: "https://checkout.flutterwave.com/registration-fixture",
  });
  await context.route("https://checkout.flutterwave.com/**", route => route.fulfill({
    contentType: "text/html", body: "<h1>Payment completed</h1>",
  }));
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Pay and activate", exact: true }).click();
  const popup = await opened;
  await expect(popup).toHaveURL("https://checkout.flutterwave.com/registration-fixture");
  await page.evaluate(() => document.dispatchEvent(new Event("visibilitychange")));
  await expect.poll(() => page.evaluate(() =>
    (window as unknown as { billingCalls: { path: string }[] }).billingCalls
      .filter(call => call.path.endsWith("/verify")).length)).toBeGreaterThan(0);
  // A provider success screen or URL alone must not close the unpaid checkout.
  expect(popup.isClosed()).toBe(false);
  payment.completePayment();
  await expect(page).toHaveURL(/\/login\?registered=1&subscription=active$/, { timeout: 15000 });
  // The provider has no opener. The parent cannot force-close its cross-origin
  // page; it must close itself on return even if the billing cookie is gone.
  await popup.goto(`/subscription?payment_window=1&tx_ref=${reference}&status=successful`)
    .catch(error => { if (!popup.isClosed()) throw error; });
  await expect.poll(() => popup.isClosed()).toBe(true);
  const calls = await page.evaluate(() =>
    (window as unknown as { billingCalls: { path: string; body: { callbackOrigin?: string } }[] }).billingCalls);
  expect(calls.find(call => call.path.endsWith("/checkout"))?.body.callbackOrigin)
    .toBe(new URL(page.url()).origin);
});

test("closing a successful provider return does not confirm registration without server application", async ({ page, context }) => {
  await billingSession(context, { registration: true, sharedPaymentState: true,
    checkoutUrl: "https://checkout.flutterwave.com/registration-fixture" });
  await context.route("https://checkout.flutterwave.com/**", route => route.fulfill({
    contentType: "text/html", body: "<h1>Provider checkout</h1>",
  }));
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
  const opened = page.waitForEvent("popup");
  await page.getByRole("button", { name: "Pay and activate", exact: true }).click();
  const popup = await opened;
  await expect(popup).toHaveURL("https://checkout.flutterwave.com/registration-fixture");
  await popup.goto(`/subscription?payment_window=1&tx_ref=${reference}&status=successful`)
    .catch(error => { if (!popup.isClosed()) throw error; });
  await expect.poll(() => popup.isClosed()).toBe(true);
  await expect(page).toHaveURL(/\/subscription$/);
  await expect(page.getByText("Waiting for Flutterwave to confirm your payment.")).toBeVisible();
});

for (const width of [320, 1440]) {
  test(`registration checkout uses the authentication layout at ${width}px`, async ({
    page,
    context,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await billingSession(context, { registration: true });
    await page.goto("/subscription");
  await openSubscriptionReview(page);
    await expect(
      page.getByRole("heading", {
        name: "Activate your workspace",
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Your plan", exact: true }).click();
    await expect(page.getByRole("radio", { name: /Essentials/ })).toBeChecked();
    await expect(
      page.getByRole("heading", { name: "Plan & Billing", exact: true }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("region", { name: "Subscription payment history" }),
    ).toHaveCount(0);
    await expect(
      page.getByRole("link", { name: "← Back to BelivrHQ" }),
    ).toBeVisible();
    await page.getByText("Network", { exact: true }).click();
    await expect(page.getByRole("button", { name: "Your plan", exact: true })).toContainText("Network");
    await expect(page.getByRole("button", { name: "Billing options", exact: true })).toHaveAttribute("aria-expanded", "true");
    await editSubscriptionBilling(page, "Billing period", "annual");
    await expect(
      page.getByRole("region", { name: "Payment review" }),
    ).toContainText("₦228,000");
    await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
    await expect(
      page.getByRole("button", { name: "Pay and activate", exact: true }),
    ).toBeEnabled();
    const review = page.getByRole("region", { name: "Payment review" });
    const totalRight = await review
      .getByText("₦228,000", { exact: true })
      .evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().right;
      });
    const reviewBox = await review.boundingBox();
    expect(reviewBox).not.toBeNull();
    expect(totalRight).toBeLessThanOrEqual(reviewBox!.x + reviewBox!.width);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `/tmp/belivrhq-registration-billing-${width}.png`,
      fullPage: true,
    });
    await page.emulateMedia({ colorScheme: "dark" });
    await page.evaluate(() => {
      document.documentElement.classList.remove("light");
      document.documentElement.classList.add("dark");
    });
    await expect(
      page.getByRole("button", { name: "Pay and activate", exact: true }),
    ).toBeEnabled();
    await page.screenshot({
      path: `/tmp/belivrhq-registration-billing-dark-${width}.png`,
      fullPage: true,
    });
  });
}

test("registration keeps pending terms until checkout is explicitly closed", async ({
  page,
  context,
}) => {
  await billingSession(context, {
    registration: true,
    pending: true,
    verificationSequence: ["pending"],
  });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  const review = page.getByRole("region", { name: "Payment review" });
  await expect(review).toContainText("Essentials · Monthly");
  await page.getByRole("button", { name: "Your plan", exact: true }).click();
  await page.getByText("Network", { exact: true }).click();
  await editSubscriptionBilling(page, "Billing period", "annual");
  await expect(review).toContainText("Essentials · Monthly");
  await expect(review).toContainText("₦10,000");
  await expect(review).toContainText("keeps its original plan");
  await page.getByRole("button", { name: "Billing options", exact: true }).click();
  await expect(page.getByLabel("Payment currency")).toBeDisabled();
  await page.getByRole("button", { name: "Review payment", exact: true }).click();
  await page
    .getByRole("button", {
      name: "Close checkout and change plan",
      exact: true,
    })
    .click();
  await expect(review).toContainText("Network · Yearly");
  await expect(review).toContainText("₦228,000");
  await page.getByRole("checkbox", { name: /I authorize the displayed payment/ }).check();
  await expect(
    page.getByRole("button", { name: "Pay and activate", exact: true }),
  ).toBeEnabled();
  const calls = await page.evaluate(
    () =>
      (window as unknown as { billingCalls: { path: string }[] }).billingCalls,
  );
  expect(
    calls.filter((call) => call.path.endsWith("/registration/checkout/close")),
  ).toHaveLength(1);
  expect(
    calls.filter((call) => call.path.endsWith("/registration/checkout")),
  ).toHaveLength(0);
});

test("registration checkout explains an unavailable gateway without offering payment", async ({
  page,
  context,
}) => {
  await billingSession(context, { registration: true, gateways: [] });
  await page.goto("/subscription");
  await openSubscriptionReview(page);
  await expect(
    page.getByRole("heading", { name: "Activate your workspace" }),
  ).toBeVisible();
  await expect(
    page.getByText("Checkout is being configured. Contact BelivrHQ."),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Pay and activate", exact: true }),
  ).toBeDisabled();
});

test("new registration defaults to a zero-cost NGN Essentials trial without checkout", async ({page,context})=>{
  await publicSession(context);
  await page.route("**/api/backend/pricing/subscriptions?*",r=>r.fulfill({status:503,json:{success:false,error:{message:"Conversion unavailable"}}}));
  let payload: Record<string,unknown> | undefined;
  let billingCalls=0;
  await page.route("**/api/backend/billing/**",r=>{billingCalls++;return r.fulfill({status:500,json:{success:false}})});
  await page.route("**/api/backend/auth/register",r=>{payload=r.request().postDataJSON();return r.fulfill({status:201,json:{success:true,data:{freeTrial:true,trialEndsAt:"2027-01-18T12:00:00Z",requiresEmailConfirmation:true,userId:"naomi",churchId:"willow-creek",email:"naomi@willowcreek.church"}}})});
  await page.goto("/register");await churchStep(page);await accountStep(page);
  await expect(page.getByRole("radio",{name:/Free trial/})).toBeChecked();
  await expect(page.getByRole("combobox",{name:"Subscription currency",exact:true})).toHaveText("NGN");
  await expect(page.getByText("NGN 0",{exact:false}).first()).toBeVisible();
  await page.getByRole("radio",{name:/^Essentials/}).check();
  await expect(page.getByRole("button",{name:"Continue",exact:true})).toBeDisabled();
  await page.getByRole("radio",{name:/Free trial/}).check();
  await page.getByRole("button",{name:"Continue",exact:true}).click();
  await expect(page.getByText("NGN 0",{exact:true})).toBeVisible();
  await page.getByRole("checkbox",{name:/I am at least 18/}).check();await verifyBotForm(page);
  await page.getByRole("button",{name:"Start free trial",exact:true}).click();
  await expect(page).toHaveURL(/\/login\?registered=trial$/);
  expect(payload).toMatchObject({plan:"free_trial",billingCycle:"monthly",acceptedTermsVersion:LEGAL_VERSION});
  expect(billingCalls).toBe(0);
});
