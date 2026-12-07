export const SUPPORT_NAME = "BelivrHQ Support";
export const SUPPORT_CONTACT_PATH = "/help/contact-support";

export const SUPPORT_EMAIL = "support@belivrhq.com";
export const supportEmailLink = (subject = "BelivrHQ support") => `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`;
