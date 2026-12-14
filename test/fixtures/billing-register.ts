import type { BrowserContext } from "@playwright/test";
import { workspaceFixture } from "./workspace-redesign";
import { mockBotChallenges } from "./bot-protection";
const reference = "BHQSUB_" + "a".repeat(32);
export async function fixture(
  context: BrowserContext,
  options: {
    active?: boolean;
    pending?: boolean;
    noGateway?: boolean;
    denied?: boolean;
    review?: boolean;
  } = {},
) {
  await workspaceFixture(context);
  await mockBotChallenges(context);
  let applied = false;
  let closed = false;
  const calls: { path: string; body?: Record<string, unknown> }[] = [];
  const catalog = [
    {
      id: "essentials",
      name: "Essentials",
      monthly: 5,
      annual: 57,
      limits: { members: 100, staff: 2, locations: 1 },
    },
    {
      id: "community",
      name: "Community",
      monthly: 10,
      annual: 114,
      limits: { members: 300, staff: 5, locations: 1 },
    },
    {
      id: "network",
      name: "Network",
      monthly: 20,
      annual: 228,
      limits: { members: 1500, staff: 15, locations: 3 },
    },
  ];
  const status = () => ({
    baseCurrency: "USD",
    gatewayCurrencies: { flutterwave: ["USD", "NGN"] },
    catalog,
    accessReview: options.review ?? false,
    active: applied || (options.active ?? true),
    subscription: {
      plan: "community",
      cycle: "monthly",
      paid_until:
        options.active === false && !applied ? null : "2026-12-09T00:00:00Z",
    },
    limits: { members: 300, staff: 5, locations: 1 },
    features: ["forms", "email", "media"],
    usage: { members: 87, staff: 3, locations: 1, pendingInvitations: 1 },
    gateways: options.noGateway ? [] : ["flutterwave"],
    latestPayment:
      options.pending && !applied && !closed
        ? {
            reference,
            gateway: "flutterwave",
            plan: "network",
            cycle: "annual",
            amount: 432,
            currency: "USD",
          }
        : null,
    payments: Array.from({ length: 12 }, (_, i) => ({
      reference: `BHQSUB_${String(i).padStart(32, "0")}`,
      plan: "community",
      cycle: "monthly",
      amount: i === 0 ? 15000 : 20,
      currency: i === 0 ? "NGN" : "USD",
      status: "success",
      intent: "renewal",
      application_status: "applied",
      created_at: "2026-11-01T09:00:00Z",
    })),
  });
  await context.route("**/api/backend/profiles/me", (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          profileId: "staff",
          userId: "staff",
          churchId: "church",
          firstName: "Grace",
          lastName: "Adeyemi",
          email: "grace@example.test",
          phone: "+2348012345678",
          createdAt: "2026-01-01T00:00:00Z",
          status: "active",
          role: [options.denied ? "secretary" : "church_admin"],
          isAdminHq: true,
          church: { name: "Grace Church" },
          planFeatures: [],
          permissions: options.denied
            ? ["billing:read"]
            : ["billing:read", "billing:update"],
          twoFactorEnabled: false,
        },
      },
    }),
  );
  await context.route("**/api/backend/profiles/me/2fa/factors", (route) =>
    route.fulfill({ json: { success: true, data: [] } }),
  );
  await context.route("**/api/backend/pricing/subscriptions**", (route) => {
    const currency =
      new URL(route.request().url()).searchParams.get("currency") || "USD";
    return route.fulfill({
      json: {
        success: true,
        data: {
          currency,
          currencies: ["USD", "NGN"],
          rateUpdatedAt: "2026-11-09T00:00:00Z",
          plans: catalog.map((plan) => ({
            ...plan,
            monthly: currency === "NGN" ? plan.monthly * 1500 : plan.monthly,
            annual: currency === "NGN" ? plan.annual * 1500 : plan.annual,
          })),
        },
      },
    });
  });
  await context.route("**/api/backend/billing/**", (route) => {
    const path = new URL(route.request().url()).pathname.replace(
      "/api/backend",
      "",
    );
    const body = route.request().postDataJSON() as
      Record<string, unknown> | undefined;
    calls.push({ path, body });
    let data: unknown = status();
    if (path.endsWith("/checkout/close")) {
      closed = true;
      data = status();
    } else if (path.endsWith("/quote"))
      data = {
        quoteId: "BHQQUOTE_" + "b".repeat(32),
        currency: body?.currency || "USD",
        amount: 10,
        intent: "renewal",
        expiresAt: new Date(Date.now() + 900000).toISOString(),
        renewBy: "2026-12-09T00:00:00Z",
      };
    else if (path.endsWith("/verify"))
      data = {
        ...status(),
        verification: {
          reference: body?.reference,
          status: applied ? "success" : "pending",
          application_status: applied ? "applied" : "pending",
        },
      };
    return route.fulfill({ json: { success: true, data } });
  });
  return {
    calls,
    apply: () => {
      applied = true;
    },
  };
}
