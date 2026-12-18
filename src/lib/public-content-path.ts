import { LEGAL_LINKS } from "@/lib/legal/company";
import { isPublicHelpPath } from "@/lib/help/paths";

/** Public pages stay usable while session restoration or expiry completes. */
export function isPublicContentPath(path: string) {
  return (
    /^\/confirm-email\/?$/.test(path) ||
    LEGAL_LINKS.some(
      (link) => path === link.href || path === `${link.href}/`,
    ) ||
    /^\/accept-invitation\/?$/.test(path) ||
    isPublicHelpPath(path) ||
    /^\/(?:forms|register)\/public\/[^/]+\/?$/.test(path)
  );
}

/** These static pages do not consume session state. Restore on account/workspace entry. */
export function isStaticPublicPage(path: string) {
  // These two public support pages expose account-aware live-chat controls.
  const supportContact = [
    "/help/contact-support",
    "/help/get-help-and-report-a-problem",
  ].includes(path.replace(/\/$/, ""));
  return (
    path === "/" ||
    (isPublicHelpPath(path) && !supportContact) ||
    LEGAL_LINKS.some((link) => path === link.href || path === `${link.href}/`)
  );
}
