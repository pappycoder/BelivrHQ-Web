import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { config, middleware } from "./middleware";

const protectedRoots = ["home", "people", "gatherings", "connect", "library", "insights", "operations", "settings", "search", "giving", "admin", "support", "notifications", "departments", "visitors"];
describe("targeted workspace middleware", () => {
  it.each(protectedRoots)("still guards /%s and nested records", root => {
    for (const path of [`/${root}`, `/${root}/record-a?tab=details`]) {
      expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(true);
      const response = middleware(new NextRequest(`https://example.test${path}`));
      const destination = new URL(response.headers.get("location")!);
      expect(destination.pathname).toBe("/login");
      expect(destination.searchParams.get("returnTo")).toBe(path);
      expect(middleware(new NextRequest(`https://example.test${path}`, { headers: { cookie: "belivrhq_refresh_token=present" } })).headers.get("location")).toBeNull();
    }
  });
  it.each(["/", "/help", "/help/import-members", "/privacy-policy", "/login", "/og.png", "/images/defaults/person.png", "/robots.txt", "/sitemap.xml", "/api/session", "/api/backend/members", "/_next/static/file.js", "/forms/public/token-a"])("does not invoke routing middleware for %s", path => {
    expect(unstable_doesMiddlewareMatch({ config, url: path })).toBe(false);
  });
  it("keeps the bookmarked dashboard redirect", () => {
    expect(unstable_doesMiddlewareMatch({ config, url: "/dashboard" })).toBe(true);
    expect(middleware(new NextRequest("https://example.test/dashboard?tab=all")).headers.get("location")).toBe("https://example.test/home?tab=all");
  });
});
