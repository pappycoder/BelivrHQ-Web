import type { BrowserContext } from "@playwright/test";

export async function subscriptionFixture(
  context: BrowserContext,
  authenticated = false,
  failFx = false,
  usdEnabled = true,
  failQuote = false,
  failCatalog = false,
  displayCurrency = "USD",
) {
  const checkouts: Record<string, unknown>[] = [];
  await context.exposeBinding(
    "captureCurrencyCheckout",
    (_source, body: Record<string, unknown>) => {
      checkouts.push(body);
    },
  );
  if (authenticated)
    await context.addCookies([
      {
        name: "belivrhq_token",
        value: "currency-test",
        url: "http://127.0.0.1:3107",
      },
    ]);
  await context.addInitScript(
    ({ authenticated, failFx, usdEnabled, failQuote, failCatalog, displayCurrency }) => {
      // These checkout scenarios choose USD explicitly; registration separately checks the NGN default.
      if (!localStorage.getItem("belivrhq:subscription-currency")) localStorage.setItem("belivrhq:subscription-currency", displayCurrency);
      localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({
        version: 1, savedAt: Date.now(), support: false, diagnostics: false,
      }));
      const original = window.fetch.bind(window);
      let quoteAttempts = 0;
      const calls: { path: string; body: Record<string, unknown> }[] = [];
      Object.assign(window, { currencyCalls: calls });
      const basePlans = [
        { id: "essentials", monthly: 5, annual: 57 },
        { id: "community", monthly: 10, annual: 114 },
        { id: "network", monthly: 20, annual: 228 },
      ];
      const rate = (currency: string) =>
        currency === "NGN" ? 1500.111 : currency === "EUR" ? 0.89 : 1;
      window.fetch = async (input, options) => {
        const url = new URL(
          input instanceof Request ? input.url : String(input),
          location.origin,
        );
        const path = url.pathname;
        if (!path.startsWith("/api/") || path.includes("/bot-protection/"))
          return original(input, options);
        if (path === "/api/session")
          return Response.json({ hasSession: authenticated });
        const body = options?.body ? JSON.parse(String(options.body)) : {};
        calls.push({ path, body });
        let data: unknown = [];
        if (path.endsWith("/pricing/subscriptions")) {
          const currency = url.searchParams.get("currency") || "USD";
          if (failCatalog || (failFx && currency !== "USD"))
            return Response.json(
              {
                success: false,
                error: { message: "Currency conversion unavailable." },
              },
              { status: 503 },
            );
          data = {
            currency,
            currencies: ["USD", "NGN"],
            rateUpdatedAt: new Date().toISOString(),
            plans: basePlans.map((p) => ({
              ...p,
              monthly: Math.ceil(p.monthly * rate(currency)),
              annual: Math.ceil(p.annual * rate(currency)),
            })),
          };
        } else if (path.endsWith("/auth/session"))
          data = { userId: "u", email: "grace@example.test" };
        else if (path.endsWith("/profiles/me"))
          data = {
            profileId: "p",
            userId: "u",
            churchId: "c",
            role: ["church_admin"],
            status: "active",
            firstName: "Grace",
            lastName: "Admin",
            permissions: ["billing:read", "billing:update"],
          };
        else if (path.endsWith("/billing/subscription") || path.endsWith("/billing/registration/subscription"))
          data = {
            registrationChurchId: authenticated ? undefined : "registration-fixture",
            catalog: basePlans,
            gatewayCurrencies: {
              flutterwave: usdEnabled ? ["NGN", "USD"] : ["NGN"],
            },
            gateways: ["flutterwave"],
            active: false,
            subscription: {
              plan: "essentials",
              cycle: "monthly",
              paid_until: null,
            },
            latestPayment: null,
            limits: { members: 100, staff: 2, locations: 1 },
            usage: {
              members: 25,
              staff: 1,
              locations: 1,
              pendingInvitations: 0,
            },
            payments: [
              {
                reference: "legacy-naira-payment",
                plan: "essentials",
                cycle: "monthly",
                amount: 10000,
                currency: "NGN",
                status: "success",
                application_status: "applied",
                created_at: "2026-10-01T00:00:00Z",
              },
            ],
          };
        else if (path.endsWith("/billing/quote") || path.endsWith("/billing/registration/quote")) {
          if (failQuote && ++quoteAttempts === 1)
            return Response.json(
              {
                success: false,
                error: { message: "Quote temporarily unavailable." },
              },
              { status: 503 },
            );
          data = {
            quoteId: "BHQQUOTE_" + "b".repeat(32),
            currency: body.currency,
            amount: Math.ceil(
              (basePlans.find((item) => item.id === body.plan)?.[
                body.cycle === "annual" ? "annual" : "monthly"
              ] ?? 5) * rate(body.currency),
            ),
            intent: "renewal",
            expiresAt: new Date(Date.now() + 900000).toISOString(),
            renewBy: "2027-01-19T00:00:00Z",
            exchangeRate: rate(body.currency),
          };
        } else if (path.endsWith("/billing/verify"))
          return Response.json(
            { success: false, error: { message: "Payment pending" } },
            { status: 503 },
          );
        else if (path.endsWith("/billing/checkout")) {
          await (
            window as unknown as {
              captureCurrencyCheckout: (body: unknown) => Promise<void>;
            }
          ).captureCurrencyCheckout(body);
          data = {
            reference: "BHQSUB_" + "a".repeat(32),
            authorizationUrl:
              "https://checkout.flutterwave.com/currency-fixture",
          };
        }
        return Response.json({ success: true, data });
      };
    },
    { authenticated, failFx, usdEnabled, failQuote, failCatalog, displayCurrency },
  );
  return { checkouts };
}
