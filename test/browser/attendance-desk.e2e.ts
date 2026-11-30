import { test, expect } from "@playwright/test";
import { fixture } from "../fixtures/attendance-register";

test.use({ serviceWorkers: "block", timezoneId: "Africa/Lagos" });
for (const kind of ["service", "event"] as const) {
  for (const dark of [false, true])
    for (const width of [390, 1440]) {
      test(`${kind}: compact desk and visitor workflow at ${width}px in ${dark ? "dark" : "light"}`, async ({
        page,
        context,
      }) => {
        const writes = await fixture(context, false, { visitorAccess: true });
        await context.addInitScript(
          ({ dark }) => {
            localStorage.setItem("theme", dark ? "dark" : "light");
            localStorage.setItem(
              "belivrhq:paper-brand",
              JSON.stringify({
                brand: "#7444bf",
                brandDark: "#bea5ff",
                soft: "#e9dff8",
                softDark: "#302044",
              }),
            );
          },
          { dark },
        );
        await page.setViewportSize({ width, height: 960 });
        await page.goto(
          kind === "service"
            ? "/gatherings/attendance/check-in?service=second"
            : "/gatherings/events/check-in?event=second",
        );
        const workspace = page.getByRole("region", {
          name: "Attendance workspace",
          exact: true,
        });
        const methods = workspace.getByRole("tablist", {
          name: "Attendance method",
          exact: true,
        });
        await expect(methods).toBeVisible();
        await expect(page.locator("html")).toHaveClass(dark ? /dark/ : /light/);
        const selected = methods.getByRole("tab", {
          name: "Check in people",
          exact: true,
        });
        await expect(selected).toHaveCSS(
          "background-color",
          dark ? "rgb(190, 165, 255)" : "rgb(116, 68, 191)",
        );
        expect(
          await methods.evaluate((node) => node.getBoundingClientRect().width),
        ).toBeLessThan(260);
        expect(
          await selected.evaluate((node) => {
            const style = getComputedStyle(node);
            return style.color !== style.backgroundColor;
          }),
        ).toBe(true);
        await expect(
          page.getByRole("complementary", {
            name: "Attendance details",
            exact: true,
          }),
        ).toBeVisible();
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
        await page
          .getByRole("button", { name: "Visitors", exact: true })
          .click();
        await expect(page.getByRole("button", {name:"Visitors", exact:true})).toHaveCSS("color", dark ? "rgb(190, 165, 255)" : "rgb(116, 68, 191)");
        await expect(
          page.getByRole("checkbox", {
            name: "Select Grace Visitor",
            exact: true,
          }),
        ).toBeVisible();
        await expect(
          page.getByRole("checkbox", {
            name: "Select Grace Visitor",
            exact: true,
          }),
        ).toBeDisabled();
        await page
          .getByRole("button", { name: "Edit attendance", exact: true })
          .click();
        await page
          .getByRole("checkbox", { name: "Select Grace Visitor", exact: true })
          .check();
        await methods
          .getByRole("tab", { name: "Record headcount", exact: true })
          .click();
        const headcount = page.getByRole("form", {
          name: "Reported headcount",
          exact: true,
        });
        await headcount
          .getByLabel("Total attendance", { exact: true })
          .fill("42");
        await selected.click();
        await expect(
          page.getByRole("checkbox", {
            name: "Select Grace Visitor",
            exact: true,
          }),
        ).toBeChecked();
        expect(writes).toHaveLength(0);
        await page
          .getByRole("button", { name: "Check in (1)", exact: true })
          .click();
        await expect.poll(() => writes.length).toBe(1);
        expect(writes[0].body.attendanceDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);
        if (kind === "event") {
          expect(writes[0].path).toBe("/events/second/check-in");
          expect(writes[0].body.visitorIds).toEqual(["grace"]);
          expect(writes[0].body.memberIds).toEqual([]);
        } else {
          expect(writes[0].path).toBe("/attendance/bulk");
          expect(writes[0].body.serviceId).toBe("second");
          expect(writes[0].body.records).toEqual([
            { visitorId: "grace", visitorName: "Grace Visitor" },
          ]);
        }
        await expect(
          page.getByRole("checkbox", {
            name: "Select Grace Visitor",
            exact: true,
          }),
        ).toBeDisabled();
        await expect(
          page
            .getByRole("complementary", {
              name: "Attendance details",
              exact: true,
            })
            .getByText("Grace Visitor", { exact: true }),
        ).toBeVisible();
        await page
          .getByRole("button", { name: "Add new visitor", exact: true })
          .click();
        const dialog = page.getByRole("dialog");
        await expect(dialog).toBeVisible();
        await dialog.getByLabel("First Name", { exact: false }).fill("New");
        await dialog.getByLabel("Last Name", { exact: false }).fill("Guest");
        const save = dialog.getByRole("button", { name: /Register Visitor/i });
        await save.scrollIntoViewIfNeeded();
        await page.screenshot({ path: `/tmp/attendance-${kind}-visitor-form-${dark ? "dark" : "light"}-${width}.png`, fullPage: true });
        await save.click();
        await expect(dialog).toBeHidden();
        await expect(page.getByPlaceholder("Search existing visitors…", {exact:true})).toHaveValue("New");
        await expect(
          page.getByRole("checkbox", { name: "Select New Guest", exact: true }),
        ).toBeVisible();
        expect(
          writes.filter((write) => write.path === "/visitors"),
        ).toHaveLength(1);
        expect(
          writes.filter(
            (write) =>
              write.path.includes("check-in") ||
              write.path === "/attendance/bulk",
          ),
        ).toHaveLength(1);
        await methods
          .getByRole("tab", { name: "Record headcount", exact: true })
          .click();
        await expect(
          headcount.getByLabel("Total attendance", { exact: true }),
        ).toHaveValue("42");
        await headcount
          .getByRole("button", { name: "Save headcount", exact: true })
          .click();
        await expect(
          page
            .getByRole("complementary", {
              name: "Attendance details",
              exact: true,
            })
            .getByText("42", { exact: true }),
        ).toBeVisible();
        await expect(page.getByText("General attendance recorded", {exact:true})).toBeHidden();
        await page.evaluate(() => window.scrollTo(0, 0));
        await page.screenshot({
          path: `/tmp/attendance-${kind}-${dark ? "dark" : "light"}-${width}.png`,
          fullPage: true,
        });
        await selected.click();
        await expect(page.getByRole("cell", {name: "New Guest Visitor", exact: true})).toBeVisible();
        await page.screenshot({
          animations: "disabled",
          path: `/tmp/attendance-${kind}-visitors-${dark ? "dark" : "light"}-${width}.png`,
          fullPage: width < 1000,
        });
        expect(
          await page.evaluate(
            () => document.documentElement.scrollWidth <= innerWidth,
          ),
        ).toBe(true);
      });
    }
  test(`${kind}: visitor access and creation follow existing grants`, async ({
    page,
    context,
  }) => {
    const reads: string[] = [];
    await fixture(context);
    page.on("request", (req) => {
      if (req.url().includes("/api/backend/visitors")) reads.push(req.url());
    });
    await page.goto(
      kind === "service"
        ? "/gatherings/attendance/check-in?service=second"
        : "/gatherings/events/check-in?event=second",
    );
    await page.getByRole("button", { name: "Visitors", exact: true }).click();
    await expect(
      page.getByText("Your role does not have access to the visitor list."),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: "Add new visitor", exact: true }),
    ).toHaveCount(0);
    expect(reads).toHaveLength(0);
  });
}

for (const kind of ["service", "event"] as const) {
  test(`${kind}: failed visitor saves remain selected for retry`, async ({
    page,
    context,
  }) => {
    const writes = await fixture(context, false, { visitorAccess: true });
    let fail = true;
    await context.route(
      kind === "service"
        ? "**/api/backend/attendance/bulk"
        : "**/api/backend/events/second/check-in",
      (route) => {
        if (fail) {
          fail = false;
          return route.fulfill({
            status: 503,
            json: { success: false, error: { message: "Try again" } },
          });
        }
        return route.fallback();
      },
    );
    await page.goto(
      kind === "service"
        ? "/gatherings/attendance/check-in?service=second"
        : "/gatherings/events/check-in?event=second",
    );
    await page.getByRole("button", { name: "Visitors", exact: true }).click();
    await page
      .getByRole("button", { name: "Edit attendance", exact: true })
      .click();
    const visitor = page.getByRole("checkbox", {
      name: "Select Grace Visitor",
      exact: true,
    });
    await visitor.check();
    await page
      .getByRole("button", { name: "Check in (1)", exact: true })
      .click();
    await expect(
      page.getByText("Visitor check-in could not be completed", {
        exact: true,
      }),
    ).toBeVisible();
    await expect(visitor).toBeChecked();
    await expect(
      page.getByRole("button", { name: "Check in (1)", exact: true }),
    ).toBeEnabled();
    await page
      .getByRole("button", { name: "Check in (1)", exact: true })
      .click();
    await expect.poll(() => writes.length).toBe(1);
    await expect(visitor).toBeDisabled();
  });
  test(`${kind}: visitor rows honor branch, archive and conversion filters`, async ({
    page,
    context,
  }) => {
    await fixture(context, false, {
      visitorAccess: true,
      noVisitorCreate: true,
    });
    await context.route("**/api/backend/visitors?**", (route) =>
      route.fulfill({
        json: {
          success: true,
          data: {
            data: [
              {
                id: "grace",
                firstName: "Grace",
                lastName: "Visitor",
                branchId: "west",
              },
              {
                id: "foreign",
                firstName: "Other",
                lastName: "Branch",
                branchId: "east",
              },
              {
                id: "converted",
                firstName: "Converted",
                lastName: "Guest",
                branchId: "west",
                convertedMemberId: "member",
              },
              {
                id: "archived",
                firstName: "Archived",
                lastName: "Guest",
                branchId: "west",
                archivedAt: "2026-11-01",
              },
            ],
            meta: { total: 4, totalPages: 1 },
          },
        },
      }),
    );
    await page.goto(
      kind === "service"
        ? "/gatherings/attendance/check-in?service=second"
        : "/gatherings/events/check-in?event=second",
    );
    await page.getByRole("button", { name: "Visitors", exact: true }).click();
    await expect(
      page.getByRole("checkbox", { name: "Select Grace Visitor", exact: true }),
    ).toBeVisible();
    for (const name of ["Other Branch", "Converted Guest", "Archived Guest"])
      await expect(
        page.getByRole("checkbox", { name: `Select ${name}`, exact: true }),
      ).toHaveCount(0);
    await expect(
      page.getByRole("button", { name: "Add new visitor", exact: true }),
    ).toHaveCount(0);
  });
}
