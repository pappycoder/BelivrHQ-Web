import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { COOKIE_CONSENT_KEY, CONSENT_LIFETIME, hasConsent, parseConsent, readConsent, saveConsent, subscribeConsent } from "./cookie-consent";
let values: Map<string, string>;
beforeEach(() => {
  values = new Map();
  const target = new EventTarget();
  vi.stubGlobal("window", Object.assign(target, { localStorage: { getItem: (key: string) => values.get(key) ?? null, setItem: (key: string, value: string) => values.set(key, value) } }));
});
afterEach(() => vi.unstubAllGlobals());
it("defaults optional integrations off for absent, corrupt, future, old and expired choices", () => {
  for (const raw of [null, "oops", "{}", JSON.stringify({ version: 2, support: true, diagnostics: true, savedAt: 1 }), JSON.stringify({ version: 1, support: "true", diagnostics: true, savedAt: 1 }), JSON.stringify({ version: 1, support: true, diagnostics: true, savedAt: 1001 }), JSON.stringify({ version: 1, support: true, diagnostics: true, savedAt: 1000 - CONSENT_LIFETIME })]) expect(parseConsent(raw, 1000)).toBeNull();
  expect(readConsent()).toBeNull();
  expect(hasConsent("support")).toBe(false);
  expect(hasConsent("diagnostics")).toBe(false);
});
it("persists granular choices, notifies consumers and allows withdrawal", () => {
  const listener = vi.fn();
  const stop = subscribeConsent(listener);
  expect(saveConsent({ support: true, diagnostics: false })).toBe(true);
  expect(hasConsent("support")).toBe(true);
  expect(hasConsent("diagnostics")).toBe(false);
  expect(JSON.parse(values.get(COOKIE_CONSENT_KEY)!)).toMatchObject({ version: 1, support: true });
  saveConsent({ support: false, diagnostics: true });
  expect(hasConsent("support")).toBe(false);
  expect(listener).toHaveBeenCalledTimes(2);
  stop();
  saveConsent({ support: false, diagnostics: false });
  expect(listener).toHaveBeenCalledTimes(2);
});
it("fails closed on blocked storage and keeps an explicit choice in memory when saving fails", () => {
  vi.spyOn(window.localStorage, "getItem").mockImplementation(() => { throw new Error("blocked"); });
  vi.spyOn(window.localStorage, "setItem").mockImplementation(() => { throw new Error("blocked"); });
  expect(hasConsent("support")).toBe(false);
  expect(saveConsent({ support: true, diagnostics: false })).toBe(false);
  expect(hasConsent("support")).toBe(true);
  expect(hasConsent("diagnostics")).toBe(false);
});
