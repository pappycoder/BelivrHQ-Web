import type { BrowserContext } from "@playwright/test";

const fields = [
  { key: "firstName", label: "First name", type: "text", required: true },
  { key: "lastName", label: "Last name", type: "text", required: true },
  { key: "email", label: "Email", type: "email" },
  { key: "dateOfBirth", label: "Date of birth", type: "date" },
  { key: "custom:language", label: "Preferred language", type: "text" },
];
export async function fixture(
  context: BrowserContext,
  options: {
    readOnly?: boolean;
    hq?: boolean;
    failAccept?: boolean;
    failArchive?: boolean;
  } = {},
) {
  await context.addInitScript(() => {
    const getStored = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) { return key.startsWith("belivrhq:tour:") ? "seen" : getStored.call(this, key); };
  });
  await context.addCookies([
    {
      name: "belivrhq_token",
      value: "list-fixture",
      url: "http://127.0.0.1:3107",
    },
  ]);
  await context.route("https://embed.tawk.to/**", (route) =>
    route.fulfill({ body: "" }),
  );
  await context.route("**/api/session", (route) =>
    route.fulfill({ json: { hasSession: true } }),
  );
  const people = [
    {
      memberId: "member-a",
      churchId: "church",
      branchId: "branch",
      firstName: "Ada",
      lastName: "Rice",
      email: "ada@example.test",
      phone: "+234001",
      dateOfBirth: "1990-05-01",
      city: "Lagos",
      status: "active",
      memberSince: "2020-01-01",
      customFields: { Region: "North" },
      createdAt: "2026-11-07",
      updatedAt: "2026-11-08",
    },
    {
      memberId: "member-b",
      churchId: "church",
      branchId: "branch",
      firstName: "Ben",
      lastName: "Rice",
      email: "ben@example.test",
      status: "active",
      memberSince: "2021-01-01",
      customFields: { Region: "South" },
      createdAt: "2026-11-08",
      updatedAt: "2026-11-08",
    },
  ];
  const pending = new Map(
    ["members", "visitors"].map((kind) => [
      kind,
      [
        {
          id: "pending-a",
          branchId: "branch",
          branchName: "Main Branch",
          createdAt: "2026-11-07T10:00:00Z",
          data: {
            firstName: "Grace",
            lastName: "Adeyemi",
            email: "grace@example.test",
            dateOfBirth: "1992-12-25",
            "custom:language": "English",
          },
        },
        {
          id: "pending-b",
          branchId: "branch",
          branchName: "Main Branch",
          createdAt: "2026-11-08T10:00:00Z",
          data: {
            firstName: "Zoe",
            lastName: "Adams",
            email: "zoe@example.test",
            "custom:language": "French",
          },
        },
      ],
    ]),
  );
  const calls: {
    path: string;
    method: string;
    body?: unknown;
    sort?: string | null;
    order?: string | null;
    branch?: string | null;
    search?: string | null;
  }[] = [];
  await context.route("**/api/backend/**", async (route) => {
    const req = route.request(),
      url = new URL(req.url()),
      path = url.pathname.replace("/api/backend", "");
    const kind = url.searchParams.get("kind") ?? "members";
    const rows = pending.get(kind)!;
    calls.push({
      path,
      method: req.method(),
      body: req.postData() ? req.postDataJSON() : undefined,
      sort: url.searchParams.get("sortBy"),
      order: url.searchParams.get("sortOrder"),
      branch: url.searchParams.get("branchId"),
      search: url.searchParams.get("search"),
    });
    let data: unknown = {
      data: [],
      meta: { total: 0, page: 1, limit: 15, totalPages: 1 },
    };
    if (path === "/profiles/me")
      data = {
        profileId: "staff",
        userId: "user",
        churchId: "church",
        branchId: "branch",
        branch: { name: "Main Branch" },
        church: { name: "Grace Church" },
        firstName: "Staff",
        lastName: "Test",
        role: ["secretary"],
        status: "active",
        isAdminHq: options.hq ?? false,
        planFeatures: ["forms", "giving", "reports", "assets"],
        permissions: [
          "members:all:read",
          "members:read",
          "visitors:list:read",
          "assets:list:read",
          "assets:loans:read",
          "branches:list:read",
          ...(options.readOnly
            ? []
            : [
                "members:new:create",
                "members:all:update",
                "members:all:delete",
                "visitors:new:create",
                "visitors:list:update",
                "visitors:list:delete",
              ]),
        ],
      };
    else if (path === "/branches")
      data = {
        data: [
          { branchId: "branch", name: "Main Branch" },
          { branchId: "north", name: "North Branch" },
        ],
        total: 2,
      };
    else if (path === "/members")
      data = {
        data: people.filter(person => !(person as { archivedAt?: string }).archivedAt && (!url.searchParams.get("search") || `${person.firstName} ${person.lastName}`.toLowerCase().includes(url.searchParams.get("search")!.toLowerCase()))),
        meta: { total: people.length, page: 1, limit: 15, totalPages: 1 },
      };
    else if (/^\/members\/member-[ab]\/archive$/.test(path)) {
      if (options.failArchive && path.includes("member-b"))
        return route.fulfill({
          status: 400,
          json: {
            success: false,
            error: {
              message: "Resolve this member's outstanding record first.",
            },
          },
        });
      Object.assign(
        people.find((person) => path.includes(person.memberId))!,
        { archivedAt: "2026-11-08" },
      );
      data = {};
    } else if (path === "/intake/submissions") {
      const sort = url.searchParams.get("sortBy") ?? "createdAt",
        order = url.searchParams.get("sortOrder") === "asc" ? 1 : -1;
      const branch = url.searchParams.get("branchId");
      const search = url.searchParams.get("search")?.toLowerCase();
      const filtered = rows.filter(
        (row) =>
          (!branch || row.branchId === branch) &&
          (!search ||
            Object.values(row.data).join(" ").toLowerCase().includes(search)),
      );
      const sorted = [...filtered].sort(
        (a, b) =>
          String(
            sort === "createdAt"
              ? a.createdAt
              : (a.data as Record<string, unknown>)[sort],
          ).localeCompare(
            String(
              sort === "createdAt"
                ? b.createdAt
                : (b.data as Record<string, unknown>)[sort],
            ),
          ) * order,
      );
      data = {
        fields,
        data: sorted,
        meta: { total: filtered.length, page: 1, limit: 15, totalPages: 1 },
      };
    } else if (
      /^\/intake\/submissions\/pending-[ab]$/.test(path) &&
      req.method() === "GET"
    ) {
      data = { ...rows.find((row) => path.endsWith(row.id))!, fields };
    } else if (
      /^\/intake\/submissions\/pending-[ab]\/accept$/.test(path) ||
      (/^\/intake\/submissions\/pending-[ab]$/.test(path) &&
        req.method() === "DELETE")
    ) {
      if (options.failAccept && path.endsWith("pending-b/accept"))
        return route.fulfill({
          status: 400,
          json: {
            success: false,
            error: { message: "Email is already registered." },
          },
        });
      const index = rows.findIndex((row) => path.includes(row.id));
      if (index >= 0) rows.splice(index, 1);
      data = { destinationId: "new-record" };
    } else if (path === "/assets/worklists/loans")
      data = {
        data: [
          {
            id: "loan-a",
            assetId: "asset-a",
            assetName: "Camera",
            assetTag: "CAM-1",
            assetArchived: false,
            borrowerName: "Ada Rice",
            loanDate: "2026-11-01",
            expectedReturnDate: "2027-01-01",
            status: "borrowed",
            notes: "Keep dry",
            conditionBefore: "good",
            createdAt: "2026-11-01",
            updatedAt: "2026-11-01",
          },
        ],
        meta: { total: 1, page: 1, limit: 15, totalPages: 1 },
      };
    return route.fulfill({ json: { success: true, data } });
  });
  return { calls };
}
