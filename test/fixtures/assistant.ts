import type { BrowserContext } from "@playwright/test";

export async function assistantFixture(context: BrowserContext, mode = "guides", status = "active", role = "custom_reader", supportConsent = false) {
  await context.addCookies([{ name: "belivrhq_token", value: "assistant-fixture", url: "http://127.0.0.1:3107" }]);
  await context.route("https://embed.tawk.to/**", route => route.fulfill({ contentType: "application/javascript", body: "" }));
  await context.addInitScript(({ mode, status, role, supportConsent }) => {
    localStorage.setItem("belivrhq-cookie-preferences", JSON.stringify({version:1,savedAt:Date.now(),support:supportConsent,diagnostics:false}));
    const get = Storage.prototype.getItem;
    Storage.prototype.getItem = function(key) { return key.startsWith("belivrhq:tour:") ? "seen" : get.call(this,key); };
    const original = window.fetch.bind(window);
    Object.assign(window, { assistantCalls: [] as unknown[], assistantContextCalls: 0, changeAssistantScope: false });
    window.fetch = async (input, options) => {
      const url = new URL(input instanceof Request ? input.url : String(input), location.origin);
      const path = url.pathname;
      if (!path.startsWith("/api/")) return original(input, options);
      if (path === "/api/session") return Response.json({ hasSession: true });
      // Let route-level fixtures control question responses and failures.
      if (path.endsWith("/assistant/message")) {
        (window as unknown as { assistantCalls: unknown[] }).assistantCalls.push(JSON.parse(String(options?.body)));
        return original(input, options);
      }
      let data: unknown = [];
      if (path.endsWith("/audit") || path.endsWith("/notifications")) data = { data: [], total: 0 };
      if (path.endsWith("/auth/session")) data = { userId: "user-a", email: "staff@example.test" };
      if (path.endsWith("/profiles/me")) data = {
        profileId: "staff-a", userId: "user-a", churchId: "church-a",
        branchId: (window as unknown as { changeAssistantScope: boolean }).changeAssistantScope ? "branch-b" : "branch-a",
        role: [role], status, firstName: "Grace", lastName: "Staff", isAdminHq: false,
        permissions: ["forms:list:read", "forms:submissions:read", ...(role === "church_admin" ? ["billing:read", "offline:read", "emails:read"] : [])], planFeatures: ["forms"],
      };
      if (path.endsWith("/billing/subscription")) data = { active: true, subscription: { plan: "community" }, limits: { members: 300, staff: 5, locations: 1 }, usage: { members: 10, staff: 2, locations: 1, pendingInvitations: 0 }, payments: [], catalog: [], gateways: [], features: ["forms"] };
      if (path.endsWith("/assistant/context")) { (window as unknown as { assistantContextCalls: number }).assistantContextCalls++; data = { mode, knowledgeVersion: "fixture-v1", scope: { roles: ["custom_reader"], location: "Your assigned branch", plan: "community", subscriptionActive: true }, limits: { churchDailyQuestions: 50, userDailyQuestions: 30, resetTimezone: "Africa/Lagos" } }; }
      return Response.json({ success: true, data });
    };
  }, { mode, status, role, supportConsent });
}
export const assistantReply = (answer = "Use Table view to compact rows. Numeric widths stay unchanged.", mode = "guides") => ({
  answer, mode, knowledgeVersion: "fixture-v1", sources: [{ id: "policy:tables", title: "Table display controls" }, { id: "guide:members", title: "Member guide", path: "/help/add-and-update-members" }],
  navigation: [{ title: "Forms", path: "/library/forms", trail: "Forms → All Forms" }, { title: "Forbidden analytics", path: "/analytics", trail: "Analytics" }, { title: "Unsafe external", path: "//evil.example", trail: "Unsafe" }],
  access: [{ label: "forms:submissions:update", status: "missing_permission", detail: "This review grant is absent from your verified permissions." }],
});
