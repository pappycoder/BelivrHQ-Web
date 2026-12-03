import { describe, expect, it } from "vitest";
import { isPublicContentPath, isStaticPublicPage } from "./public-content-path";

describe("public content navigation boundary", () => {
  it.each(["/privacy-policy", "/privacy-policy/", "/terms-of-service", "/terms-and-conditions/", "/accept-invitation", "/accept-invitation/", "/help", "/help/contact-support", "/forms/public/token-a", "/forms/public/token-a/", "/register/public/token-a", "/register/public/token-a/"])(
    "keeps %s public during session restoration",
    (path) => {
      expect(isPublicContentPath(path)).toBe(true);
    },
  );
  it.each([
    "/privacy-policy/admin",
    "/terms-of-service/other",
    "/terms-and-conditions-extra",
    "/accept-invitation/other",
    "/forms",
    "/forms/form-a",
    "/forms/form-a/fill",
    "/forms/public",
    "/forms/publicity/token-a",
    "/forms/public/token-a/edit",
    "/admin/users",
  ])("does not exempt %s from authentication", (path) => {
    expect(isPublicContentPath(path)).toBe(false);
  });
});

describe("static public pages defer session restoration", () => {
  it.each(["/", "/help", "/help/import-members", "/privacy-policy", "/terms-of-service/"])("defers on %s", path => {
    expect(isStaticPublicPage(path)).toBe(true);
  });
  it.each(["/help/contact-support", "/help/contact-support/", "/help/get-help-and-report-a-problem", "/help/get-help-and-report-a-problem/", "/login", "/register", "/accept-invitation", "/forms/public/token-a", "/register/public/token-a", "/home", "/support", "/helpful", "/privacy-policy/admin"])("restores normally on %s", path => {
    expect(isStaticPublicPage(path)).toBe(false);
  });
});
