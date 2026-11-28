import type { BrowserContext } from "@playwright/test";

export async function fixture(
  context: BrowserContext,
  mode: "staff" | "finance" | "read" = "staff",
  options: { emptyAttendance?: boolean } = {},
) {
  await context.addInitScript(() => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function(key) { return key.startsWith("belivrhq:tour:") ? "seen" : get.call(this, key); }; });
  const requests: string[] = [];
  const writes: string[] = [];
  const members = [
    {
      id: "membership",
      memberId: "ada",
      firstName: "Ada",
      lastName: "Rice",
      role: "member",
      joinedAt: "2026-01-01",
    },
  ];
  const departments = [
    {
      id: "worship",
      name: "Worship team",
      description: "Music ministry",
      branchId: "west",
      branchName: "West Branch",
      headMemberId: "ada",
      headFirstName: "Ada",
      headLastName: "Rice",
      memberCount: 1,
      members,
      createdAt: "2026-01-01",
      updatedAt: "2026-11-01",
    },
    {
      id: "welcome",
      name: "Welcome team",
      description: "Hospitality",
      branchId: "east",
      branchName: "East Branch",
      memberCount: 0,
      members: [],
      createdAt: "2026-03-01",
      updatedAt: "2026-11-01",
    },
  ];
  const groups = [
    {
      id: "west-home",
      name: "West home",
      branchId: "west",
      branchName: "West Branch",
      leaderId: "ada",
      leaderFirstName: "Ada",
      leaderLastName: "Rice",
      meetingDay: "Monday",
      meetingTime: "18:00",
      address: "10 West Road",
      latitude: -1,
      longitude: 0,
      createdAt: "2026-01-01",
      updatedAt: "2026-11-01",
    },
    {
      id: "east-home",
      name: "East home",
      branchId: "east",
      branchName: "East Branch",
      meetingDay: "Tuesday",
      createdAt: "2026-03-01",
      updatedAt: "2026-11-01",
    },
  ];
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "groups-fixture",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({ body: "" }),
  );
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: true } }),
  );
  await context.route("**/api/backend/**", (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace(/^.*\/api\/backend/, "");
    requests.push(path + url.search);
    if (request.method() !== "GET") writes.push(path);
    let data: unknown = {
      data: [],
      total: 0,
      meta: { total: 0, totalPages: 1 },
    };
    if (path === "/profiles/me")
      data = {
        profileId: "staff",
        userId: "staff",
        churchId: "church",
        branchId: "west",
        memberId: "ada",
        firstName: "Staff",
        lastName: "Test",
        status: "active",
        role: [mode === "finance" ? "treasurer" : "secretary"],
        isAdminHq: mode !== "read",
        church: { name: "Grace Church" },
        planFeatures: ["groups", "giving", "attendance"],
        permissions: [
          "departments:read",
          "cell_groups:read",
          "members:all:read",
          ...(mode === "finance"
            ? ["cell_groups:giving:read"]
            : ["cell_groups:details:read"]),
          ...(mode === "staff"
            ? [
                "departments:update",
                "departments:create",
                "departments:delete",
                "cell_groups:update",
                "cell_groups:create",
                "cell_groups:delete",
                "cell_groups:giving:read",
                "cell_groups:giving:create",
              ]
            : []),
        ],
      };
    else if (path === "/admin/departments")
      data = url.searchParams.get("archived")
        ? [
            {
              ...departments[1],
              id: "archived",
              name: "Archived team",
              archivedAt: "2026-11-01",
            },
          ]
        : departments;
    else if (path === "/admin/cell-groups")
      data = url.searchParams.get("archived")
        ? [
            {
              ...groups[1],
              id: "archived",
              name: "Archived circle",
              archivedAt: "2026-11-01",
            },
          ]
        : groups;
    else if (path === "/admin/departments/worship") data = departments[0];
    else if (path === "/admin/cell-groups/west-home") data = groups[0];
    else if (path === "/admin/cell-groups/west-home/members") data = members;
    else if (path.endsWith("/members/ada") && request.method() === "DELETE") {
      members.splice(0);
      data = {};
    } else if (path.endsWith("/attendance/summary"))
      data = { memberCount: 1, totalMeetings: 4, averageAttendance: 1 };
    else if (path.endsWith("/attendance"))
      data = options.emptyAttendance
        ? []
        : [
            {
              id: "arrival",
              memberId: "ada",
              firstName: "Ada",
              lastName: "Rice",
              status: "present",
              meetingDate: "2026-11-08",
              notes: "On time",
            },
            {
              id: "guest-arrival",
              visitorId: "guest",
              firstName: "Zoe",
              lastName: "Guest",
              status: "late",
              meetingDate: "2026-11-09",
              notes: "Bus delay",
            },
            {
              id: "old-arrival",
              memberId: "bob",
              firstName: "Bob",
              lastName: "Rice",
              status: "absent",
              meetingDate: "2026-11-07",
              notes: "Away",
            },
          ];
    else if (path === "/admin/cell-groups/nearest") data = [];
    else if (path === "/giving/cell-groups/west-home")
      data = {
        data: [],
        total: 0,
        categories: [{ categoryId: "fund", name: "Offering" }],
        summary: { allTimeTotal: 5000, count: 1 },
      };
    return route.fulfill({ json: { success: true, data } });
  });
  return { requests, writes };
}
