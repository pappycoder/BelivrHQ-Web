import type { BrowserContext } from "@playwright/test";

/** Browser-only records for reviewing the common design on each real module route. */
export async function registerVisualData(context: BrowserContext) {
  const stamp = "2026-10-01T10:00:00Z";
  const base = { id: "record-a", churchId: "church-a", branchId: "branch-a", branchName: "Main Branch", name: "Sunday Community", description: "Community and worship", status: "active", createdAt: stamp, updatedAt: stamp };
  const person = { ...base, memberId: "member-a", firstName: "Grace", lastName: "Adeyemi", memberName: "Grace Adeyemi", memberFirstName: "Grace", memberLastName: "Adeyemi", email: "grace@example.test", phone: "+2348012345678" };
  const event = { ...base, eventId: "event-a", title: "Community Sunday", startDate: stamp, endDate: stamp, startAt: stamp, endAt: stamp, isPublished: true, registrationRequired: true, ticketingEnabled: true, capacity: 200 };
  const asset = { ...base, id: "asset-a", name: "Main Hall Projector", assetTag: "AV-001", condition: "good", purchasePrice: 250000, currentValue: 200000, salvageValue: 25000, depreciationMethod: "straight_line", categoryName: "Audio Visual" };
  const form = { ...base, id: "form-a", formId: "form-a", title: "Volunteer Signup", status: "published", fields: [{ id: "name", key: "name", name: "Name", label: "Name", type: "text", required: true }], settings: {}, submissionCount: 2 };
  const records: Record<string, unknown> = {
    "/members/member-a/giving": [{ id: "gift-a", amount: 25000, currency: "NGN", categoryId: "category-a", status: "success", createdAt: stamp, givingDate: stamp }],
    "/members/member-a/attendance": [{ id: "check-in-a", serviceName: "Community Sunday", source: "manual", checkInAt: stamp, createdAt: stamp }],
    "/attendance": [{ ...person, attendanceId: "attendance-a", id: "attendance-a", serviceId: "service-a", serviceName: "Sunday Community", checkInAt: stamp, checkedInAt: stamp, checkInTime: stamp, source: "manual", category: "adult", memberName: "Grace Adeyemi" }],
    "/visitors": [{ ...person, visitorId: "visitor-a", visitDate: stamp, firstVisitDate: stamp, followUpStatus: "pending" }],
    "/visitors/follow-up": [{ ...person, visitorId: "visitor-a", visitDate: stamp, followUpStatus: "pending" }],
    "/church/roles": { roles: [{ roleName: "secretary", label: "Secretary", description: "Administrative team", permissions: [], isCustomized: false }] },
    "/pastoral/engagement-scores": [{ ...person, score: 78, factors: {}, calculatedAt: stamp }],
    "/pastoral/risk-scores": [{ ...person, score: 20, level: "low", factors: {}, calculatedAt: stamp }],
    "/pastoral/life-events": [{ ...person, type: "birthday", date: stamp, notified: false }],
    "/profiles": [{ ...person, profileId: "staff-a", userId: "staff-a", role: ["secretary"], roles: ["secretary"] }],
    "/services": [{ ...base, serviceId: "service-a", category: "mixed", recurrence: "weekly", dayOfWeek: 0, startTime: "09:00", endTime: "11:00", isActive: true, attendanceCount: 42 }],
    "/events": [event],
    "/events/management/registrations": [{ ...person, registrationId: "registration-a", eventId: "event-a", eventTitle: "Community Sunday", registeredAt: stamp, checkedIn: false }],
    "/events/management/tickets": [{ ...person, ticketId: "ticket-a", eventId: "event-a", eventTitle: "Community Sunday", tierName: "General admission", ticketCode: "CS-001", status: "valid" }],
    "/events/event-a/tiers": [{ ...base, tierId: "tier-a", name: "General Admission", price: 2500, currency: "NGN", capacity: 200, sold: 42 }],
    "/events/event-a/tickets": [],
    "/admin/departments": [{ ...base, departmentId: "department-a", memberCount: 12, leaderId: "member-a", leaderName: "Grace Adeyemi" }],
    "/admin/cell-groups": [{ ...base, groupId: "group-a", memberCount: 12, leaderId: "member-a", leaderName: "Grace Adeyemi", meetingDay: "Sunday", meetingTime: "17:00", address: "Main Hall" }],
    "/giving/categories": [{ ...base, categoryId: "category-a", name: "General Offering", isActive: true }],
    "/giving/transactions": [{ ...person, transactionId: "giving-a", categoryId: "category-a", categoryName: "General Offering", amount: 25000, currency: "NGN", paymentMethod: "bank_transfer", date: stamp, transactionDate: stamp }],
    "/giving/recurring": [{ ...person, recurringId: "recurring-a", categoryId: "category-a", categoryName: "General Offering", amount: 15000, currency: "NGN", frequency: "monthly", nextPaymentDate: stamp, startDate: stamp }],
    "/assets": [asset],
    "/assets/categories": [{ ...base, id: "category-a", name: "Audio Visual" }],
    "/assets/worklists/loans": [{ ...base, assetId: "asset-a", assetName: asset.name, assetTag: asset.assetTag, borrowerName: "Grace Adeyemi", loanDate: stamp, expectedReturnDate: stamp, status: "borrowed" }],
    "/assets/worklists/maintenance": [{ ...base, assetId: "asset-a", assetName: asset.name, assetTag: asset.assetTag, type: "inspection", scheduledDate: stamp, performedBy: "Facilities Team", cost: 5000, status: "scheduled" }],
    "/forms": [form],
    "/media/library": [{ ...base, assetId: "file-a", filename: "Sunday Guide.pdf", url: "/guide.pdf", mimeType: "application/pdf", sizeBytes: 4096, folder: "guides", permissions: "members" }],
    "/media/library/folders": [{ folder: "guides", count: 1 }],
    "/sermons/series": [{ name: "Faith Foundations", count: 3, latestDate: stamp }],
    "/sermons/speakers": [{ name: "Pastor Ada", count: 3, latestDate: stamp }],
    "/forms/form-a/submissions": [{ id: "submission-a", formId: "form-a", data: { name: "Grace Adeyemi" }, status: "pending", attachments: [], createdAt: stamp }],
    "/sermons": [{ ...base, sermonId: "sermon-a", title: "Grace for Today", speaker: "Pastor Ada", seriesName: "Faith Foundations", sermonDate: stamp, tags: [], status: "published" }],
    "/appointments": [{ ...person, appointmentId: "appointment-a", title: "Pastoral Visit", scheduledAt: stamp, pastorId: "pastor-a", pastorName: "Pastor Ada", personId: "member-a", personName: "Grace Adeyemi", startAt: stamp, endAt: stamp, startsAt: stamp, endsAt: stamp, type: "meeting", status: "scheduled" }],
    "/whatsapp/messages": [{ ...base, messageId: "message-a", recipientPhone: person.phone, phone: person.phone, to: person.phone, content: "Welcome to Community Sunday", direction: "outbound", channel: "whatsapp", status: "delivered", sentAt: stamp }],
    "/templates": [{ ...base, templateId: "template-a", name: "Sunday Welcome", content: "Welcome to Community Sunday", channel: "email", status: "published", variables: [] }],
    "/broadcasts": [{ ...base, broadcastId: "broadcast-a", name: "Sunday Welcome", templateName: "Sunday Welcome", channel: "email", status: "sent", totalRecipients: 42, scheduledAt: stamp }],
  };
  const arrays = new Set(["/sermons/series", "/sermons/speakers", "/assets/categories", "/admin/departments", "/admin/cell-groups", "/events/event-a/tiers", "/events/event-a/tickets"]);
  await context.route("**/api/backend/**", route => {
    const path = new URL(route.request().url()).pathname.replace("/api/backend", "");
    if (route.request().method() !== "GET") throw new Error("Visual review must not write records");
    if (path === "/assets/asset-a") return route.fulfill({json:{success:true,data:asset}});
    if (path === "/assets/asset-a/depreciation/summary") return route.fulfill({json:{success:true,data:{assetId:"asset-a",purchasePrice:250000,totalDepreciation:50000,currentValue:200000,entries:[{id:"year-a",assetId:"asset-a",year:2026,openingValue:250000,depreciationAmount:50000,closingValue:200000,createdAt:stamp}]}}});
    if (/^\/assets\/asset-a\/(loans|maintenance)$/.test(path)) return route.fulfill({json:{success:true,data:[]}});
    if (path === "/forms/form-a") return route.fulfill({ json: { success: true, data: form } });
    if (path === "/events/event-a/registrations") return route.fulfill({ json: { success: true, data: [{ ...person, registrationId: "registration-a", eventId: "event-a", memberName: "Grace Adeyemi", paymentStatus: "paid", quantity: 1, ticketCode: "CS-001", checkedIn: false }] } });
    if (!(path in records)) return route.fallback();
    if (path === "/church/roles") return route.fulfill({ json: { success: true, data: records[path] } });
    const rows = records[path] as unknown[];
    const data = arrays.has(path) ? rows : { data: rows, total: rows.length, meta: { total: rows.length, page: 1, limit: 15, totalPages: 1 } };
    return route.fulfill({ json: { success: true, data } });
  });
}
