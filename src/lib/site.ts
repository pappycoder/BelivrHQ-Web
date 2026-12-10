import { BRAND_NAME } from "./brand/identity";
export const SITE_NAME = BRAND_NAME;
export const SITE_DESCRIPTION =
  "Bring your church’s people, attendance, giving and branches together. BelivrHQ makes room for more ministry, with plans from $10 USD per month.";
export const SITE_TITLE = "BelivrHQ: Make church management easier, one step at a time.";
export const BRAND_COLOR = "#06494a";

export function getSiteUrl(): string {
  const configured = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  const url = new URL(configured || (production ? `https://${production}` : "https://www.belivrhq.com"));
  if (!["https:", "http:"].includes(url.protocol) || url.username || url.password)
    throw new Error("NEXT_PUBLIC_SITE_URL must be an HTTP(S) public origin.");
  // Public metadata on the legacy deployment shares the established custom domain.
  // This does not redirect or change session/API origins.
  if (url.hostname === "church-os-web.vercel.app" || url.hostname === "belivrhq.com") return "https://www.belivrhq.com";
  return url.origin;
}

export function absoluteUrl(path: string): string {
  return new URL(path, `${getSiteUrl()}/`).toString();
}
