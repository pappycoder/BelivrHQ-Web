import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { attribution, observeAcquisition } from "./acquisition";
import { COOKIE_CONSENT_KEY } from "./cookie-consent";
class Store {
  [key: string]: unknown;
  getItem(key: string) { return typeof this[key] === "string" ? this[key] as string : null; }
  setItem(key: string, value: string) { this[key] = value; }
  removeItem(key: string) { delete this[key]; }
}
let local: Store, session: Store;
beforeEach(() => {
  vi.resetModules(); local = new Store(); session = new Store();
  vi.stubGlobal("window", Object.assign(new EventTarget(), { localStorage: local }));
  vi.stubGlobal("sessionStorage", session);
  vi.stubGlobal("location", { search: "?utm_source=google&utm_campaign=launch&utm_content=user%40example.com" });
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true }));
});
afterEach(() => vi.unstubAllGlobals());
it("does not treat old diagnostic permission as analytics consent", () => {
  local.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), support: false, diagnostics: true }));
  observeAcquisition("landing_visit"); expect(fetch).not.toHaveBeenCalled(); expect(attribution()).toBeUndefined();
});
it("keeps the first campaign, rejects unsafe labels, deduplicates events and clears on withdrawal", () => {
  const allow = (analytics: boolean) => local.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), support: false, diagnostics: false, analytics }));
  allow(true); observeAcquisition("landing_visit"); observeAcquisition("landing_visit");
  expect(fetch).toHaveBeenCalledTimes(1); expect(attribution()).toEqual({ source: "google", campaign: "launch", consent: true });
  vi.stubGlobal("location", { search: "?utm_source=other" }); observeAcquisition("registration_started");
  expect(attribution()?.source).toBe("google");
  allow(false); observeAcquisition("checkout_started"); expect(attribution()).toBeUndefined();
  expect(Object.keys(session)).toEqual([]);
});
it("network and storage failure never throws into registration", () => {
  local.setItem(COOKIE_CONSENT_KEY, JSON.stringify({ version: 1, savedAt: Date.now(), support: false, diagnostics: false, analytics: true }));
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  expect(() => observeAcquisition("registration_started")).not.toThrow();
  vi.spyOn(session, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(attribution()).toBeUndefined(); expect(() => observeAcquisition("checkout_started")).not.toThrow();
});
