/** First-party device preferences. No identifiers, church data or login tokens. */
export const COOKIE_CONSENT_KEY = "belivrhq-cookie-preferences";
export const COOKIE_CONSENT_EVENT = "belivrhq-cookie-preferences-changed";
export const COOKIE_SETTINGS_EVENT = "belivrhq-cookie-settings";
export const CONSENT_LIFETIME = 180 * 24 * 60 * 60 * 1000;
export type CookieChoices = { support: boolean; diagnostics: boolean; analytics?: boolean };
export type CookieConsent = CookieChoices & { version: 1; savedAt: number };
let persistenceFailed = false;
let volatileConsent: CookieConsent | null = null;

export function parseConsent(raw: string | null, now = Date.now()): CookieConsent | null {
  try {
    const value = JSON.parse(raw ?? "null");
    if (value?.version !== 1 || typeof value.support !== "boolean" || typeof value.diagnostics !== "boolean" || !Number.isFinite(value.savedAt) || value.savedAt > now || now - value.savedAt >= CONSENT_LIFETIME) return null;
    return { version: 1, savedAt: value.savedAt, support: value.support, diagnostics: value.diagnostics, analytics: value.analytics === true };
  } catch { return null; }
}
export function readConsent(): CookieConsent | null {
  if (typeof window === "undefined") return null;
  if (persistenceFailed) return parseConsent(volatileConsent ? JSON.stringify(volatileConsent) : null);
  try { return parseConsent(window.localStorage.getItem(COOKIE_CONSENT_KEY)); }
  catch { return parseConsent(volatileConsent ? JSON.stringify(volatileConsent) : null); }
}
export function hasConsent(category: keyof CookieChoices): boolean {
  return readConsent()?.[category] === true;
}
export function saveConsent(choices: CookieChoices): boolean {
  const consent: CookieConsent = { version: 1, savedAt: Date.now(), ...choices };
  let persisted = true;
  volatileConsent = consent;
  try { window.localStorage.setItem(COOKIE_CONSENT_KEY, JSON.stringify(consent)); }
  catch { persisted = false; }
  persistenceFailed = !persisted;
  window.dispatchEvent(new Event(COOKIE_CONSENT_EVENT));
  return persisted;
}
export function subscribeConsent(listener: () => void): () => void {
  const storage = (event: StorageEvent) => {
    if (event.key === COOKIE_CONSENT_KEY || event.key === null) { persistenceFailed = false; listener(); }
  };
  window.addEventListener(COOKIE_CONSENT_EVENT, listener);
  window.addEventListener("storage", storage);
  window.addEventListener("focus", listener);
  return () => {
    window.removeEventListener(COOKIE_CONSENT_EVENT, listener);
    window.removeEventListener("storage", storage);
    window.removeEventListener("focus", listener);
  };
}
export function openCookieSettings(): void {
  window.dispatchEvent(new Event(COOKIE_SETTINGS_EVENT));
}
