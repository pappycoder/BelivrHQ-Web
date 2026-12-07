import { hasConsent, subscribeConsent } from "@/lib/cookie-consent";
import { redactTelemetry } from "@/lib/telemetry-privacy";
import type * as SentryTypes from "@sentry/nextjs";
type SentrySdk = typeof import("@sentry/nextjs");
let sdk: SentrySdk | undefined;
let loading: Promise<void> | undefined;

let client: ReturnType<SentrySdk["init"]>;

export function register() {
  if (!hasConsent("diagnostics")) {
    if (client) { void client.close(0); client = undefined; }
    return;
  }
  if (client || !process.env.NEXT_PUBLIC_SENTRY_DSN) return;
  // Optional diagnostics must not download their SDK on every public visit.
  // Recheck consent after import to handle withdrawal while it is loading.
  if (!sdk) {
    loading ??= import("@sentry/nextjs").then(value => {
      sdk = value;
      loading = undefined;
      register();
    }).catch(() => { loading = undefined; });
    return;
  }
  const Sentry = sdk;
  client = Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    // Only capture in production (or when explicitly enabled) — dev stays quiet,
    // but a real DSN set for a prod build will light up as expected.
    // NOTE: client bundles only ever see `NEXT_PUBLIC_*` env vars (the plain
    // `SENTRY_DEBUG` is server-only and resolves to undefined here), so the
    // dev opt-in must be NEXT_PUBLIC_SENTRY_DEBUG=1.
    enabled:
      process.env.NODE_ENV === "production" ||
      process.env.NEXT_PUBLIC_SENTRY_DEBUG === "1",
    environment:
      process.env.NEXT_PUBLIC_VERCEL_ENV ||
      process.env.NODE_ENV ||
      "production",
    // Release/commit tracking — set a fixed release from env when available.
    release: process.env.SENTRY_RELEASE || undefined,

    // Tracing — low sample rate to keep volume/cost down.
    tracesSampleRate: 0.1,

    // Session Replay — enabled per-project request. Metadata is masked by
    // default to avoid capturing sensitive member/visitor details.
    replaysOnErrorSampleRate: process.env.NEXT_PUBLIC_SENTRY_REPLAY === "1" ? 0.1 : 0,
    replaysSessionSampleRate: 0,
    integrations: process.env.NEXT_PUBLIC_SENTRY_REPLAY === "1" ? [Sentry.replayIntegration({ maskAllText: true, maskAllInputs: true, blockAllMedia: true })] : [],

    // Privacy: never send the raw text/inputs or media to Sentry.
    beforeSend: event => hasConsent("diagnostics") ? redactTelemetry(event) : null,
    // Transaction privacy hooks require static lifecycle in the installed SDK.
    traceLifecycle: "static",
    beforeSendTransaction: event => hasConsent("diagnostics") ? redactTelemetry(event) : null,
    // Guard the actual request too: replay and queued envelopes must stop on withdrawal.
    transport: (options: Parameters<typeof Sentry.makeFetchTransport>[0]) => Sentry.makeFetchTransport(options, (input, init) =>
      hasConsent("diagnostics") ? fetch(input, init) : Promise.resolve(new Response(null, { status: 204 }))),
  });
}

// Instrument client-side route navigations as Sentry spans/transactions.
export const onRouterTransitionStart: typeof SentryTypes.captureRouterTransitionStart = (...args) => {
  if (hasConsent("diagnostics") && sdk) sdk.captureRouterTransitionStart(...args);
};

// Next.js executes this module directly; it does not invoke a client register export.
if (typeof window !== "undefined") {
  register();
  subscribeConsent(register);
}
