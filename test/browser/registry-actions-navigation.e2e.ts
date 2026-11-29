import { test, expect } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";

for (const width of [390, 1440])
  for (const [registry, id] of [
    ["people/members", "member-a"],
    ["people/visitors", "record-a"],
    ["people/families", "family-a"],
    ["operations/assets", "asset-a"],
  ]) {
    test(`${registry} opens details directly at ${width}px`, async ({
      page,
      context,
    }, info) => {
      await registerVisualSession(context);
      await page.setViewportSize({ width, height: 1000 });
      await page.goto("/" + registry);
      if (registry === "people/visitors") await page.getByRole("button", { name: "List view", exact: true }).click();
      const record = page.locator("[data-unified-register] tbody tr").first();
      await expect(record).toBeVisible();
      const link = record.locator(`a[href="/${registry}/${id}"]`).first();
      await expect(link).toBeVisible();
      if (registry === "people/members") {
        await expect(record).toHaveAttribute("data-row-clickable", "true");
        await record.focus();
        await page.keyboard.press("Enter");
      } else await link.click();
      await expect(page).toHaveURL(new RegExp("/" + registry + "/" + id + "$"));
      await expect(
        page.locator(
          '[aria-label="Close inspector"],[data-slot="sheet-content"]',
        ),
      ).toHaveCount(0);
      await page.screenshot({
        path: info.outputPath(
          `details-${registry.replaceAll("/", "-")}-${width}.png`,
        ),
        animations: "disabled",
      });
    });
  }

for (const role of ["church_admin", "super_admin", "branch_pastor"]) {
  test(`account billing visibility for ${role}`, async ({ page, context }) => {
    await registerVisualSession(context);
    await context.route("**/api/backend/profiles/me", (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            profileId: "profile-a",
            userId: "user-a",
            churchId: "church-a",
            firstName: "Role",
            lastName: "Test",
            status: "active",
            role: [role],
            isAdminHq: true,
            permissions: ["billing:read", "analytics:dashboard:read"],
            planFeatures: [],
          },
        },
      }),
    );
    await page.goto("/settings/profile");
    await page
      .getByRole("button", { name: "Account menu", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("menuitem", { name: /Plan.*billing/i }),
    ).toHaveCount(role === "church_admin" ? 1 : 0);
  });
}

test("sermon archive, restore and delete actions use confirmed requests", async ({
  page,
  context,
}) => {
  await registerVisualSession(context);
  let archived = false,
    deleted = false;
  const writes: string[] = [];
  await context.route("**/api/backend/sermons**", (route) => {
    const path = new URL(route.request().url()).pathname;
    const method = route.request().method();
    if (method !== "GET") {
      writes.push(method + " " + path);
      if (path.endsWith("/archive")) archived = true;
      if (path.endsWith("/restore")) archived = false;
      if (method === "DELETE") deleted = true;
      return route.fulfill({
        json: {
          success: true,
          data: {
            sermonId: "sermon-a",
            title: "Grace for Today",
            archivedAt: archived ? "2026-11-29" : null,
          },
        },
      });
    }
    if (path.endsWith("/sermons"))
      return route.fulfill({
        json: {
          success: true,
          data: {
            data:
              deleted ||
              (new URL(route.request().url()).searchParams.get("archived") ===
                "true") !==
                archived
                ? []
                : [
                    {
                      sermonId: "sermon-a",
                      title: "Grace for Today",
                      speaker: "Pastor Ada",
                      sermonDate: "2026-11-29",
                      archivedAt: archived ? "2026-11-29" : null,
                    },
                  ],
            total: deleted ? 0 : 1,
          },
        },
      });
    return route.fallback();
  });
  await page.goto("/library/sermons");
  const manage = page
    .locator("[data-unified-register] tbody tr")
    .first()
    .getByRole("button", { name: "Row actions", exact: true })
    .first();
  for (const label of ["Archive sermon", "Restore sermon", "Delete sermon"]) {
    if (label !== "Archive sermon")
      await page.getByRole("combobox", { name: "Records", exact: true }).selectOption({ label: "Archived" });
    await manage.click();
    await page.getByRole("menuitem", { name: label, exact: true }).click();
    expect(writes).toHaveLength(
      label === "Archive sermon" ? 0 : label === "Restore sermon" ? 1 : 2,
    );
    await page
      .getByRole("dialog")
      .getByRole("button", { name: /Confirm/i })
      .click();
    await expect
      .poll(() => writes.length)
      .toBe(
        label === "Archive sermon" ? 1 : label === "Restore sermon" ? 2 : 3,
      );
  }
  expect(writes).toEqual([
    "POST /api/backend/sermons/sermon-a/archive",
    "POST /api/backend/sermons/sermon-a/restore",
    "DELETE /api/backend/sermons/sermon-a",
  ]);
});

test("giving records can be edited and deleted with the matching grants", async ({
  page,
  context,
}, info) => {
  await registerVisualSession(context);
  const gift = {
    transactionId: "giving-a",
    categoryId: "category-a",
    categoryName: "General Offering",
    amount: 25000,
    currency: "NGN",
    type: "cash",
    status: "success",
    createdAt: "2026-11-29T10:00:00Z",
    givingDate: "2026-11-29",
    memberName: "Grace Adeyemi",
    paymentGateway: "cash",
  };
  const writes: { method: string; body: unknown }[] = [];
  await context.route("**/api/backend/giving/transactions**", (route) => {
    const method = route.request().method();
    if (method !== "GET") {
      const body = method === "PATCH" ? route.request().postDataJSON() : null;
      writes.push({ method, body });
      if (body) Object.assign(gift, body);
      return route.fulfill({ json: { success: true, data: gift } });
    }
    return route.fulfill({
      json: {
        success: true,
        data: { data: [gift], meta: { total: 1, page: 1, totalPages: 1 } },
      },
    });
  });
  await page.goto("/giving/donations");
  const manage = page.getByRole("button", {
    name: /Giving actions for gift of/,
  });
  await manage.click();
  await page
    .getByRole("menuitem", { name: "Edit giving record", exact: true })
    .click();
  const dialog = page.getByRole("dialog");
  await dialog.getByLabel(/Amount/).fill("27000");
  await dialog.getByLabel("Notes", { exact: true }).fill("Corrected gift");
  await page.screenshot({
    path: info.outputPath("edit-giving.png"),
    animations: "disabled",
  });
  await dialog
    .getByRole("button", { name: "Save changes", exact: true })
    .click();
  await expect.poll(() => writes.length).toBe(1);
  expect(writes[0]).toMatchObject({
    method: "PATCH",
    body: { amount: 27000, notes: "Corrected gift", givingDate: "2026-11-29" },
  });
  await expect(dialog).toHaveCount(0);
  await manage.click();
  await page
    .getByRole("menuitem", { name: "Delete giving record", exact: true })
    .click();
  expect(writes).toHaveLength(1);
  await page
    .getByRole("dialog")
    .getByRole("button", { name: /Confirm/i })
    .click();
  await expect.poll(() => writes.length).toBe(2);
  expect(writes[1].method).toBe("DELETE");
});

test("appointment picker offers branch and senior pastors", async ({
  page,
  context,
}) => {
  await registerVisualSession(context);
  await context.route("**/api/backend/appointments/contacts**", (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          data: [
            {
              id: "branch-pastor",
              name: "Pastor Branch",
              role: "branch_pastor",
              kind: "with",
              isPastor: true,
            },
            {
              id: "senior-pastor",
              name: "Pastor Senior",
              role: "senior_pastor",
              kind: "with",
              isPastor: true,
            },
          ],
          total: 2,
        },
      },
    }),
  );
  await page.goto("/connect/appointments");
  await page.getByRole("button", { name: "Book a time", exact: true }).click();
  const picker = page
    .getByRole("dialog")
    .getByRole("combobox", { name: /With/ });
  await picker.click();
  await page.getByRole("option", { name: /Pastor Branch/ }).click();
  await expect(picker).toContainText("Pastor Branch");
  await picker.click();
  await page.getByRole("option", { name: /Pastor Senior/ }).click();
  await expect(picker).toContainText("Pastor Senior");
});

for (const width of [390, 1440])
  test(`notifications are readable and fit at ${width}px`, async ({
    page,
    context,
  }, info) => {
    await registerVisualSession(context);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/people/families");
    await page
      .getByRole("button", { name: "New household", exact: true })
      .click();
    await page
      .getByRole("dialog")
      .getByRole("button", { name: "Add Family", exact: true })
      .click();
    const toast = page.locator("[data-sonner-toast]").first();
    await expect(toast).toBeVisible();
    const rect = await toast.boundingBox();
    expect(rect!.width).toBeGreaterThan(width === 390 ? 340 : 420);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
    expect(
      await toast
        .locator("[data-title]")
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(16);
    expect(
      await toast
        .locator("[data-description]")
        .evaluate((el) => parseFloat(getComputedStyle(el).fontSize)),
    ).toBeGreaterThanOrEqual(15);
    await page.screenshot({
      path: info.outputPath(`notification-${width}.png`),
      animations: "disabled",
    });
  });

for (const width of [390,1440]) test(`full notification popup uses larger type at ${width}px`,async ({page,context},info)=>{
  await registerVisualSession(context);await page.setViewportSize({width,height:1000});
  const notification={id:'notice-a',type:'system',title:'Expanded notification',body:'A longer notification with enough space to read the complete message comfortably.',createdAt:'2026-11-29T09:00:00Z',readAt:'2026-11-29T09:01:00Z'};
  await context.route('**/api/backend/notifications**',route=>{
    const path=new URL(route.request().url()).pathname;
    return route.fulfill({json:{success:true,data:path.endsWith('/unread-count')?{count:0}:path.endsWith('/notice-a')?notification:{data:[notification],total:1,page:1,limit:20,totalPages:1}}});
  });
  await page.goto('/notifications');await page.getByRole('button',{name:'View notification: Expanded notification',exact:true}).click();
  const popup=page.getByRole('dialog');await expect(popup.getByText(notification.body,{exact:true})).toBeVisible();
  expect(await popup.getByText(notification.body,{exact:true}).evaluate(el=>parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
  const bounds=await popup.boundingBox();expect(bounds!.width).toBeGreaterThan(width===390?340:750);expect(bounds!.x+bounds!.width).toBeLessThanOrEqual(width);
  await page.screenshot({path:info.outputPath(`notification-detail-${width}.png`),animations:'disabled'});
});
