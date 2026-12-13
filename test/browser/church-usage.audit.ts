import { expect, test } from "@playwright/test";
for (const width of [390, 1440]) {
  test(`usage limits and upgrade-only errors work at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/__preview/plan?plan=essentials");
    await expect(
      page.getByRole("heading", { name: "Total Usage", exact: true }),
    ).toBeVisible();
    const members = page.locator('[data-usage-resource="members"]');
    await expect(members).toContainText("100 / 100");
    await expect(members).toContainText("20 archived");
    await expect(members).toContainText("Limit reached");
    await expect(page.locator('[data-usage-resource="forms"]')).toContainText(
      "Not included in your Essentials plan",
    );
    await expect(page.locator('[data-usage-resource="storage"]')).toContainText(
      "85 MB / 100 MB",
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    await page.screenshot({
      path: `test-results/church-usage/essentials-${width}.png`,
      fullPage: true,
    });
    await page.evaluate(async () => {
      const response = await fetch("/api/backend/preview/member", {
        method: "POST",
      });
      const body = await response.json();
      window.dispatchEvent(
        new CustomEvent("belivrhq:plan-limit", { detail: body.error }),
      );
    });
    const dialog = page.getByRole("dialog");
    await expect(dialog).toContainText("including archived records");
    await expect(
      dialog.getByRole("link", { name: "Upgrade plan", exact: true }),
    ).toBeVisible();
    await expect(dialog).not.toContainText(/delete|free up|archive a record/i);
    await page.keyboard.press("Escape");
    await expect(dialog).not.toBeVisible();
    await page.goto("/__preview");
    await page.getByRole("button", { name: "Try adding a member" }).click();
    await expect(page.getByRole("status")).toContainText("Upgrade your plan");
    await expect(page.getByRole("status")).not.toContainText(
      /delete|archive a/i,
    );
    await page.goto("/__preview/plan?plan=community");
    await expect(page.locator('[data-usage-resource="members"]')).toContainText(
      "100 / 300",
    );
    await expect(page.locator('[data-usage-resource="storage"]')).toContainText(
      "85 MB / 2 GB",
    );
    await page.goto("/__preview/plan?plan=network");
    await expect(page.locator('[data-usage-resource="members"]')).toContainText(
      "100 / Unlimited",
    );
    await expect(page.locator('[data-usage-resource="storage"]')).toContainText(
      "85 MB / 5 GB",
    );
    await expect(
      page.getByText(/Not included in your Network plan/),
    ).toHaveCount(0);
    await page.screenshot({
      path: `test-results/church-usage/network-${width}.png`,
      fullPage: true,
    });
  });
}
test("staff cannot load church usage and the query is not issued", async ({
  page,
}) => {
  let requests = 0;
  await page.route("**/api/backend/profiles/me", (route) =>
    route.fulfill({
      json: {
        success: true,
        data: {
          profileId: "staff",
          churchId: "usage-preview",
          firstName: "Grace",
          lastName: "Adeyemi",
          role: ["secretary"],
          status: "active",
          permissions: ["billing:read"],
          planFeatures: [],
        },
      },
    }),
  );
  await page.route("**/api/backend/billing/usage", (route) => {
    requests++;
    return route.abort();
  });
  await page.goto("/settings/usage");
  await expect(
    page.getByRole("heading", {
      name: "Total Usage is for church administrators",
    }),
  ).toBeVisible();
  expect(requests).toBe(0);
});

test("published pricing matches storage and unlimited Network allowances", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/#pricing");
  const pricing = page.locator("#pricing");
  await expect(pricing).toContainText("100 MB storage");
  await expect(pricing).toContainText("2 GB storage");
  await expect(pricing).toContainText(
    "Unlimited members, staff and locations · 5 GB storage",
  );
  await expect(pricing).toContainText("Archived records count");
});
