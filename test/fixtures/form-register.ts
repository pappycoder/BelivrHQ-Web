import type { BrowserContext } from "@playwright/test";
import { workspaceFixture } from "./workspace-redesign";

export async function fixture(context: BrowserContext) {
  await workspaceFixture(context, { navigation: true });
  const form = { id: "form-a", title: "Volunteer application", churchId: "church", status: "published", isPublic: true, fields: [{ key: "name", label: "Full name", type: "text", required: true }, { key: "team", label: "Team", type: "text" }], submissionCount: 2, createdAt: "2026-11-01T09:00:00Z", updatedAt: "2026-11-01T09:00:00Z" };
  const records = ["Ada Volunteer", "Ben Volunteer"].map((name, index) => ({ id: `response-${index}`, formId: form.id, churchId: "church", data: { name, team: index ? "Music" : "Welcome" }, status: "pending", attachments: [], createdAt: "2026-11-01T09:00:00Z" }));
  await context.route("**/api/backend/profiles/me", route => route.fulfill({ json: { success: true, data: { profileId: "register-reader", userId: "register-reader", churchId: "church", firstName: "Grace", lastName: "Adeyemi", status: "active", role: ["secretary"], isAdminHq: true, church: { name: "Grace Church" }, planFeatures: ["forms"], permissions: ["forms:list:read", "forms:submissions:read"] } } }));
  await context.route("**/api/backend/forms**", route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith("/submissions")) {
      const search = url.searchParams.get("search")?.toLowerCase() ?? "";
      const data = records.filter(row => row.data.name.toLowerCase().includes(search));
      return route.fulfill({ json: { success: true, data: { data, meta: { total: data.length, page: 1, limit: 15, totalPages: 1 } } } });
    }
    return route.fulfill({ json: { success: true, data: url.pathname.endsWith("/form-a") ? form : { data: [form], meta: { total: 1, page: 1, limit: 100, totalPages: 1 } } } });
  });
}
