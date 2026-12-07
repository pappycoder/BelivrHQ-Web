import { afterEach, expect, it, vi } from "vitest";
const state = vi.hoisted(() => ({ allowed: false, close: vi.fn(), options: undefined as unknown, request: undefined as unknown }));
vi.mock("@/lib/cookie-consent", () => ({ hasConsent: () => state.allowed, subscribeConsent: vi.fn() }));
vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(options => { state.options = options; return { close: state.close }; }),
  replayIntegration: vi.fn(() => ({ name: "Replay" })),
  captureRouterTransitionStart: vi.fn(),
  makeFetchTransport: vi.fn((_options, request) => { state.request = request; return {}; }),
}));
afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.clearAllMocks(); });
it("starts diagnostics only after opt-in and blocks errors, navigation, replay envelopes and queued sends on withdrawal", async () => {
  const Sentry = await import("@sentry/nextjs");
  const { register, onRouterTransitionStart } = await import("../instrumentation-client");
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://public@ingest.example/1");
  vi.stubEnv("NEXT_PUBLIC_SENTRY_REPLAY", "1");
  register();
  expect(Sentry.init).not.toHaveBeenCalled();
  onRouterTransitionStart("/home", "push");
  expect(Sentry.captureRouterTransitionStart).not.toHaveBeenCalled();
  state.allowed = true;
  register(); register();
  await vi.waitFor(() => expect(Sentry.init).toHaveBeenCalledTimes(1));
  expect(Sentry.replayIntegration).toHaveBeenCalledWith({ maskAllText: true, maskAllInputs: true, blockAllMedia: true });
  const options = state.options as { beforeSend: (event: unknown) => unknown; beforeSendTransaction: (event: unknown) => unknown; transport: (options: unknown) => unknown };
  options.transport({});
  const fetch = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));
  vi.stubGlobal("fetch", fetch);
  const send = state.request as typeof globalThis.fetch;
  await send("https://ingest.example/1");
  expect(fetch).toHaveBeenCalledTimes(1);
  state.allowed = false;
  expect(options.beforeSend({ message: "private" })).toBeNull();
  expect(options.beforeSendTransaction({ transaction: "private" })).toBeNull();
  await send("https://ingest.example/1");
  expect(fetch).toHaveBeenCalledTimes(1);
  register();
  expect(state.close).toHaveBeenCalledWith(0);
  state.allowed = true;
  register();
  expect(Sentry.init).toHaveBeenCalledTimes(2);
});

it("does not initialize a diagnostics SDK if consent is withdrawn during its lazy load", async () => {
  vi.resetModules(); state.allowed = false;
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "https://public@ingest.example/1");
  const Sentry = await import("@sentry/nextjs");
  const { register } = await import("../instrumentation-client");
  state.allowed = true; register();
  state.allowed = false; register();
  await new Promise(resolve => setTimeout(resolve, 20));
  expect(Sentry.init).not.toHaveBeenCalled();
});
