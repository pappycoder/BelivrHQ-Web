import { hasConsent } from "./cookie-consent";
export const REFERRAL_OPTIONS = [
  ["search", "Google / search"], ["social", "Social media"],
  ["recommendation", "Another church / personal recommendation"], ["event", "Event / conference"],
  ["advertisement", "Online advertisement"], ["other", "Other"], ["prefer_not_to_say", "Prefer not to say"],
] as const;
type Campaign = Partial<Record<"source" | "medium" | "campaign" | "content" | "term", string>>;
const KEY = "belivrhq:acquisition";
const keys = ["source", "medium", "campaign", "content", "term"] as const;
function safeCampaign(value: unknown): Campaign {
  if (!value || typeof value !== "object") return {};
  return Object.fromEntries(keys.flatMap(key => {
    const v = (value as Record<string, unknown>)[key];
    return typeof v === "string" && /^[a-zA-Z0-9 _.-]{1,128}$/.test(v) ? [[key, v]] : [];
  }));
}
export function clearAttribution() { try { for (const k of Object.keys(sessionStorage)) if (k === KEY || k.startsWith(`${KEY}:event:`)) sessionStorage.removeItem(k); } catch { /* Optional. */ } }
export function attribution(): (Campaign & { consent: true }) | undefined {
  if (!hasConsent("analytics")) { clearAttribution(); return; }
  try {
    const saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    const campaign = safeCampaign(saved?.campaign);
    return Object.keys(campaign).length ? { ...campaign, consent: true } : undefined;
  } catch { return; }
}
export function observeAcquisition(event: "landing_visit" | "registration_started" | "checkout_started" | "enterprise_email_clicked") {
  if (!hasConsent("analytics")) { clearAttribution(); return; }
  try {
    let saved = JSON.parse(sessionStorage.getItem(KEY) || "null");
    if (!saved || !/^[a-f0-9-]{36}$/.test(saved.sessionId)) saved = { sessionId: crypto.randomUUID(), campaign: {} };
    if (!Object.keys(safeCampaign(saved.campaign)).length) {
      const params = new URLSearchParams(location.search);
      saved.campaign = safeCampaign(Object.fromEntries(keys.map(k => [k, params.get(`utm_${k}`)])));
    }
    saved.campaign = safeCampaign(saved.campaign);
    sessionStorage.setItem(KEY, JSON.stringify(saved));
    const marker = `belivrhq:acquisition:event:${saved.sessionId}:${event}`;
    if (sessionStorage.getItem(marker)) return;
    sessionStorage.setItem(marker, "1");
    void fetch("/api/backend/acquisition/events", {
      method: "POST", credentials: "omit", headers: { "Content-Type": "application/json", "X-BelivrHQ-Client": "web" },
      body: JSON.stringify({ consent: true, sessionId: saved.sessionId, campaign: saved.campaign, event }),
      keepalive: true,
    }).catch(() => {});
  } catch { /* Storage, networking and analytics never block account creation. */ }
}
