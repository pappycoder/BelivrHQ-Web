import { LEGACY_BRAND } from "@/lib/brand/identity";
import { type NextRequest, NextResponse } from "next/server";

function getTokenFromRequest(request: NextRequest): string | null {
  const modern = request.cookies.has("belivrhq_token") || request.cookies.has("belivrhq_refresh_token");
  const cookie = request.cookies.get(modern ? "belivrhq_token" : LEGACY_BRAND.cookies.access);
  return cookie?.value || null;
}

export function middleware(request: NextRequest) {
  // Keep bookmarked dashboard URLs on the current workspace entry point.
  if (request.nextUrl.pathname === "/dashboard") {
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    return NextResponse.redirect(url);
  }

  const token = getTokenFromRequest(request);
  // Presence is only a routing hint. The backend verifies the actual session.
  const modern = request.cookies.has("belivrhq_token") || request.cookies.has("belivrhq_refresh_token");
  const authenticated = !!token || !!request.cookies.get(modern ? "belivrhq_refresh_token" : LEGACY_BRAND.cookies.refresh)?.value;
  const { pathname } = request.nextUrl;

  const protectedPaths = [
    // Paper (Abide IA) routes — the workspace.
    "/home",
    "/people",
    "/gatherings",
    "/connect",
    "/library",
    "/insights",
    "/operations",
    "/settings",
    "/search",
    "/giving",
    "/admin",
    "/support",
    "/notifications",
    "/departments",
    "/visitors",
  ];

  const alwaysPublicPaths = ["/forms/public"];

  const isAlwaysPublic = alwaysPublicPaths.some((path) => (pathname === path || pathname.startsWith(`${path}/`)));
  const isProtected = !isAlwaysPublic && protectedPaths.some((path) => (pathname === path || pathname.startsWith(`${path}/`)));

  if (isProtected && !authenticated) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.search = "";
    url.searchParams.set("returnTo", `${pathname}${request.nextUrl.search}`);
    return NextResponse.redirect(url);
  }

  return NextResponse.next();
}

export const config = {
  // Only workspace routing hints need middleware. Static public content,
  // images and API handlers enforce their own publication/auth boundaries.
  matcher: [
    "/dashboard", "/home/:path*", "/people/:path*", "/gatherings/:path*",
    "/connect/:path*", "/library/:path*", "/insights/:path*", "/operations/:path*",
    "/settings/:path*", "/search/:path*", "/giving/:path*", "/admin/:path*",
    "/support/:path*", "/notifications/:path*", "/departments/:path*", "/visitors/:path*",
  ],
};
