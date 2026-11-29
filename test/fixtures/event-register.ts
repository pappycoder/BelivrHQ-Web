import type { BrowserContext } from "@playwright/test";

const allPermissions = [
  "events:calendar:read",
  "events:list:read",
  "events:all:read",
  "events:create",
  "events:update",
  "events:delete",
  "events:registrations:read",
  "events:registrations:create",
  "events:checkin:read",
  "events:checkin:create",
  "events:tickets:read",
  "events:tickets:create",
  "events:tickets:update",
  "events:tickets:delete",
  "attendance:services:read",
  "branches:read",
];
export async function fixture(
  context: BrowserContext,
  options: {
    permissions?: string[];
    eventCount?: number;
    failServices?: boolean;
    failTiers?: boolean;
    failTickets?: boolean;
    empty?: boolean;
    hq?: boolean;
    dark?: boolean;
    planFeatures?: string[];
  } = {},
) {
  const state = {
    reads: [] as string[],
    writes: [] as string[],
    failServices: !!options.failServices,
  };
  const event = {
    eventId: "gathering",
    churchId: "church",
    branchId: "west",
    branchName: "West Branch",
    title: "Community Gathering",
    description: "A welcoming community event.",
    type: "conference",
    isFree: true,
    startDate: "2026-11-01T08:00:00Z",
    capacity: 100,
    registrationCount: 5,
    createdAt: "2026-10-20T08:00:00Z",
    updatedAt: "2026-10-20T08:00:00Z",
    archivedAt: null as string | null,
  };
  const events = options.empty
    ? []
    : [
        event,
        ...Array.from({ length: (options.eventCount ?? 5) - 1 }, (_, i) => ({
          ...event,
          eventId: `event-${i}`,
          title: `Community session ${i + 1}`,
          type: i % 2 ? "training" : "lifecycle",
          startDate: new Date(Date.UTC(2026, 10, 1, 10 + i)).toISOString(),
        })),
      ];
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "events-visual",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.addInitScript(
    ({ dark }) => {
      // Mocked API tests opt out of generated PWA registration as well as SW traffic.
      // Playwright's block mode resolves register() without a registration object.
      delete (Navigator.prototype as { serviceWorker?: ServiceWorkerContainer })
        .serviceWorker;
      localStorage.setItem("theme", dark ? "dark" : "light");
      localStorage.setItem(
        "belivrhq:appearance:v1:profile:church",
        JSON.stringify({ accent: "#7c3aed" }),
      );
    },
    { dark: options.dark },
  );
  await context.route("https://**", (route) => route.abort());
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "Object.assign(window.Tawk_API,{showWidget(){},hideWidget(){},maximize(){},shutdown(){}});window.Tawk_API?.onLoad?.();",
    }),
  );
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: true } }),
  );
  await context.route("**/api/backend/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    if (request.method() === "GET") state.reads.push(url.pathname + url.search);
    else state.writes.push(path);
    const eventMutation = path.match(/\/events\/([^/]+)\/(archive|restore)$/);
    if (request.method() !== "GET" && eventMutation) {
      const row = events.find((item) => item.eventId === eventMutation[1]);
      if (row)
        row.archivedAt =
          eventMutation[2] === "archive" ? "2026-11-08T08:00:00Z" : null;
      return route.fulfill({ json: { success: true, data: row } });
    }
    if (
      (options.failTiers && path.endsWith("/tiers")) ||
      (options.failTickets && path.endsWith("/tickets"))
    )
      return route.fulfill({
        status: 500,
        json: { success: false, error: { message: "Unavailable" } },
      });
    let data: unknown = [];
    if (path.endsWith("/auth/session"))
      data = { userId: "user", email: "events@example.test" };
    else if (path.endsWith("/profiles/me"))
      data = {
        profileId: "profile",
        userId: "user",
        churchId: "church",
        branchId: "west",
        branch: { name: "West Branch" },
        firstName: "Event",
        lastName: "Staff",
        role: ["church_admin"],
        status: "active",
        isAdminHq: !!options.hq,
        planFeatures: options.planFeatures ?? ["events", "tickets", "attendance", "reports"],
        permissions: options.permissions ?? allPermissions,
      };
    else if (path.endsWith("/services")) {
      if (state.failServices)
        return route.fulfill({
          status: 500,
          json: { success: false, error: { message: "Unavailable" } },
        });
      data = {
        data: options.empty
          ? []
          : [
              {
                serviceId: "sunday",
                name: "Sunday Worship",
                dayOfWeek: 0,
                isActive: true,
                startTime: "09:00",
                endTime: "10:30",
                churchId: "church",
                branchId: "west",
              },
            ],
        meta: { total: 1, totalPages: 1, page: 1, limit: 100 },
      };
    } else if (path.endsWith("/branches"))
      data = {
        data: [
          { branchId: "west", name: "West Branch" },
          { branchId: "east", name: "East Branch" },
        ],
        meta: { total: 2 },
      };
    else if (path.endsWith("/events/gathering/tiers"))
      data = [
        {
          id: "tier",
          name: "General Admission",
          price: 2500,
          capacity: 100,
          description: "Standard seating",
        },
      ];
    else if (path.endsWith("/events/gathering/registrations"))
      data = [
        {
          registrationId: "reg",
          memberId: "member",
          memberName: "Grace Member",
          paymentStatus: "paid",
          quantity: 1,
          checkedIn: false,
          createdAt: "2026-10-28T09:00:00Z",
        },
      ];
    else if (path.endsWith("/events/gathering")) data = event;
    else if (path.endsWith("/events")) {
      const search = url.searchParams.get("search")?.toLowerCase();
      const archived = url.searchParams.get("archived") === "true";
      const filtered = events.filter(
        (item) =>
          !!item.archivedAt === archived &&
          (!search || item.title.toLowerCase().includes(search)) &&
          (!url.searchParams.get("type") ||
            item.type === url.searchParams.get("type")) &&
          (!url.searchParams.get("branchId") ||
            item.branchId === url.searchParams.get("branchId")) &&
          (!url.searchParams.get("startDate") ||
            new Date(item.startDate) >=
              new Date(url.searchParams.get("startDate")!)) &&
          (!url.searchParams.get("endDate") ||
            new Date(item.startDate) <=
              new Date(url.searchParams.get("endDate")!)),
      );
      const page = Number(url.searchParams.get("page") ?? 1),
        limit = Number(url.searchParams.get("limit") ?? 100);
      data = {
        data: filtered.slice((page - 1) * limit, page * limit),
        total: filtered.length,
      };
    } else if (path.endsWith("/unread-count")) data = { count: 0 };
    else if (
      path.endsWith("/notifications") ||
      path.endsWith("/tickets") ||
      path.endsWith("/attendance-sessions")
    )
      data = {
        data: [],
        total: 0,
        meta: { total: 0, totalPages: 0, page: 1, limit: 20 },
      };
    await route.fulfill({ json: { success: true, data } });
  });
  return state;
}
