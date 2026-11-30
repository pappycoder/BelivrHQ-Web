import type { BrowserContext } from "@playwright/test";
export async function fixture(context: BrowserContext, readOnly = false, options: { savedHeadcount?: boolean; noUpdate?: boolean; memberCount?: number; conflict?: boolean; visitorAccess?: boolean; noVisitorCreate?: boolean; visitorCount?: number } = {}) {
  await context.addInitScript(() => { const get = Storage.prototype.getItem; Storage.prototype.getItem = function(key) { return key.startsWith("belivrhq:tour:") ? "seen" : get.call(this, key); }; });
  let savedHeadcount: Record<string, unknown> | null = options.savedHeadcount ? { id: "head", total: 88, adultCount: 60, childrenCount: 28, maleCount: 40, femaleCount: 48, branchId: "west", contextName: "Gathering" } : null;
  const visitors: Record<string, unknown>[] = Array.from({ length: options.visitorCount ?? 1 }, (_, i) => ({ id: i ? `visitor-${i}` : "grace", churchId: "church", branchId: "west", firstName: i ? `Visitor ${i}` : "Grace", lastName: "Visitor", phone: "+2348000000100", followUpStatus: "new" }));
  const visitorArrivals: Record<string, unknown>[] = [];
  const writes: { path: string; body: Record<string, unknown> }[] = [];
  const person = { memberId: "ada", firstName: "Ada", lastName: "Rice", status: "active" };
  const service = { serviceId: "second", name: "Evening service", branchId: "west", isActive: true, category: "mixed", recurrence: "weekly", dayOfWeek: 0 };
  const event = { eventId: "second", title: "Leaders gathering", branchId: "west", isFree: true, recurrence: "weekly", startDate: "2026-11-08T09:00:00Z", registrationCount: 1 };
  const group = { id: "second", name: "Welcome team", branchId: "west", leaderId: "ada", members: [person], createdAt: "2026-01-01" };
  await context.addCookies([{ name: "belivrhq_token", value: "attendance-workspace", url: "http://127.0.0.1:3107" }]);
  await context.route("https://**", route => route.abort());
  await context.route("**/api/session", route => route.fulfill({ json: { hasSession: true } }));
  await context.route("**/api/backend/**", async route => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname.replace("/api/backend", "");
    if (request.method() !== "GET") writes.push({ path, body: request.postDataJSON() });
    let data: unknown = [];
    if (path === "/profiles/me") data = {
      profileId: "staff", churchId: "church", branchId: "west", memberId: "ada", firstName: "Staff", lastName: "Test", role: ["secretary"], status: "active", isAdminHq: false,
      church: { name: "Grace Church" }, planFeatures: ["attendance", "events", "groups"],
      permissions: [...(options.visitorAccess ? ["visitors:list:read", ...(!options.noVisitorCreate ? ["visitors:new:create"] : [])] : []), "members:all:read", "attendance:services:read", "attendance:records:read", "events:list:read", "events:checkin:read", "events:registrations:read", "departments:read", "cell_groups:read", "cell_groups:details:read", ...(!readOnly ? ["attendance:checkin:create", ...(!options.noUpdate ? ["attendance:records:update"] : []), "events:checkin:create", ...(!options.noUpdate ? ["events:checkin:update"] : []), "departments:update", "cell_groups:create", "cell_groups:update"] : [])],
    };
    else if (path === "/services") data = { data: [{ ...service, serviceId: "first", name: "Morning service" }, service], meta: { total: 2 } };
    else if (path === "/events") data = { data: [{ ...event, eventId: "first", title: "First event" }, event], total: 2 };
    else if (path === "/members" || path === "/members/search") {
      const allMembers = Array.from({ length: options.memberCount ?? 1 }, (_, index) => ({ ...person, memberId: index ? `person-${index}` : "ada", firstName: index ? `Person ${index}` : "Ada" }));
      const term = (url.searchParams.get("search") ?? "").toLowerCase();
      const members = allMembers.filter(member => `${member.firstName} ${member.lastName}`.toLowerCase().includes(term));
      const page = Number(url.searchParams.get("page") ?? 1), limit = Number(url.searchParams.get("limit") ?? 100);
      data = { data: members.slice((page - 1) * limit, page * limit), meta: { total: members.length, totalPages: Math.ceil(members.length / limit) } };
    }
    else if (path === "/visitors") {
      if (request.method() === "POST") { const visitor = { id: `new-${visitors.length}`, churchId: "church", ...request.postDataJSON() }; visitors.push(visitor); data = visitor; }
      else { const q = (url.searchParams.get("search") ?? "").toLowerCase(); const matches = visitors.filter(person => `${person.firstName} ${person.lastName}`.toLowerCase().includes(q)); const page = Number(url.searchParams.get("page") ?? 1), limit = Number(url.searchParams.get("limit") ?? 50); data = { data: matches.slice((page - 1) * limit, page * limit), meta: { total: matches.length, totalPages: Math.ceil(matches.length / limit), page, limit } }; }
    }
    else if (path === "/attendance") data = { data: visitorArrivals.filter(row => row.serviceId === url.searchParams.get("serviceId") && row.checkInAt === `${url.searchParams.get("startDate")?.slice(0, 10)}T09:00:00Z`), meta: { total: visitorArrivals.filter(row => row.serviceId === url.searchParams.get("serviceId")).length } };
    else if (/^\/events\/[^/]+\/attendance$/.test(path)) data = visitorArrivals.filter(row => row.eventId === path.split("/")[2]);
    else if (path.endsWith("/registrations")) data = [{ registrationId: "registration", eventId: "second", memberId: "ada", memberName: "Ada Rice", checkedIn: false, ticketCode: "TICKET-1", paymentStatus: "paid", quantity: 1 }];
    else if (path.endsWith("/attendance/bulk") || path.endsWith("/check-in")) {
      const body = request.postDataJSON(); const ids = body.visitorIds ?? (body.records ?? []).map((record: { visitorId?: string }) => record.visitorId).filter(Boolean);
      for (const id of ids) { const visitor = visitors.find(person => person.id === id); visitorArrivals.push({ attendanceId: `arrival-${visitorArrivals.length}`, serviceId: body.serviceId, eventId: body.visitorIds ? path.split("/")[2] : undefined, visitorId: id, visitorName: visitor ? `${visitor.firstName} ${visitor.lastName}` : "Visitor", checkInAt: `${body.attendanceDate}T09:00:00Z`, category: "unspecified" }); }
      data = { recorded: (body.records ?? []).length, checkedIn: body.visitorIds?.length ?? body.memberIds?.length ?? 0, skipped: 0, errors: [] };
    }
    else if (path === "/admin/departments/second" || path === "/admin/cell-groups/second") data = group;
    else if (path === "/admin/cell-groups/second/members") data = [person];
    else if (path.includes("attendance-sessions") || path.startsWith("/attendance/general")) {
      if (request.method() === "GET") data = { data: savedHeadcount ? [{ ...savedHeadcount, attendanceDate: url.searchParams.get("startDate") ?? "2026-11-11" }] : [], meta: { total: savedHeadcount ? 1 : 0 } };
      else {
        if (options.conflict && request.method() === "POST") {
          savedHeadcount = { id: "head", branchId: "west", total: 75, attendanceDate: request.postDataJSON().attendanceDate };
          return route.fulfill({ status: 409, json: { success: false, error: { message: "Already recorded" } } });
        }
        savedHeadcount = { ...savedHeadcount, id: "head", ...request.postDataJSON() };
        data = savedHeadcount;
      }
    }
    return route.fulfill({ json: { success: true, data } });
  });
  return writes;
}
