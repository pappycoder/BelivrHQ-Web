import { expect,test } from "@playwright/test";
import fs from "node:fs/promises";
import { openRegisterDisplay } from "./register-display";

import { fixture } from "../fixtures/intake-register";

for (const kind of ["members", "visitors"])
  test(`${kind} pending register has sorting, all response columns and direct review actions`, async ({
    page,
    context,
  }) => {
    const { calls } = await fixture(context);
    await page.goto(`/people/${kind}`);
    await page.getByRole("tab", { name: /Pending registrations/ }).click();
    const table = page.locator(`[data-list-table="pending-${kind}"]`);
    await expect(
      table.getByRole("columnheader", { name: "Person", exact: true }),
    ).toBeVisible();
    await expect(
      table.getByRole("button", { name: "Approve", exact: true }),
    ).toHaveCount(2);
    await expect(
      table.getByRole("button", { name: "Decline", exact: true }),
    ).toHaveCount(2);
    await page
      .getByRole("combobox", { name: "Sort registrations", exact: true })
      .click();
    await page.getByRole("option", { name: "First name", exact: true }).click();
    await expect
      .poll(
        () =>
          calls.filter(
            (call) =>
              call.path === "/intake/submissions" && call.sort === "firstName",
          ).length,
      )
      .toBeGreaterThan(0);
    await openRegisterDisplay(page);
    await page
      .getByRole("checkbox", {
        name: "Preferred language",
        exact: true,
      })
      .click();
    await page.keyboard.press("Escape");
    await expect(
      table.getByRole("columnheader", {
        name: "Preferred language",
        exact: true,
      }),
    ).toBeVisible();
    await expect(
      table.getByRole("cell", { name: "English", exact: true }),
    ).toBeVisible();
    await table
      .getByRole("button", { name: "View", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("dialog", { name: "Review registration", exact: true }),
    ).toBeVisible();
    await page.keyboard.press("Escape");
    await table
      .getByRole("button", { name: "Approve", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("dialog", { name: "Accept registration?", exact: true }),
    ).toBeVisible();
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    expect(calls.filter((call) => call.path.endsWith("/accept"))).toHaveLength(
      0,
    );
  });

for (const kind of ["members", "visitors"])
  test(`${kind} pending filters support HQ branch scope, search and clearing while preserving sorting`, async ({
    page,
    context,
  }) => {
    const { calls } = await fixture(context, { hq: true });
    await page.goto(`/people/${kind}`);
    await page.getByRole("tab", { name: /Pending registrations/ }).click();
    const filters = page.getByRole("group", {
      name: "Pending registration filters",
      exact: true,
    });
    await filters
      .getByRole("combobox", {
        name: "Filter registrations by branch",
        exact: true,
      })
      .click();
    await page
      .getByRole("option", { name: "North Branch", exact: true })
      .click();
    await expect(
      page.getByRole("region", { name: "Pending registration summary" }),
    ).toContainText("North Branch");
    await expect(
      page.locator(`[data-list-table="pending-${kind}"]`),
    ).toContainText("No pending registrations.");
    await filters
      .getByRole("combobox", { name: "Sort registrations", exact: true })
      .click();
    await page.getByRole("option", { name: "First name", exact: true }).click();
    await filters
      .getByRole("button", { name: "Sort ascending", exact: true })
      .click();
    await filters.getByRole("textbox").fill("Grace");
    await expect
      .poll(
        () =>
          calls.filter(
            (call) =>
              call.path === "/intake/submissions" &&
              call.branch === "north" &&
              call.search === "Grace" &&
              call.sort === "firstName" &&
              call.order === "asc",
          ).length,
      )
      .toBeGreaterThan(0);
    await filters
      .getByRole("button", { name: "Clear filters", exact: true })
      .click();
    await expect(filters.getByRole("textbox")).toHaveValue("");
    await expect(
      filters.getByRole("combobox", {
        name: "Filter registrations by branch",
        exact: true,
      }),
    ).toContainText("All branches");
    await expect
      .poll(
        () =>
          calls.filter(
            (call) =>
              call.path === "/intake/submissions" &&
              call.branch === null &&
              call.search === "" &&
              call.sort === "firstName" &&
              call.order === "asc",
          ).length,
      )
      .toBeGreaterThan(0);
    await expect(
      page
        .locator(`[data-list-table="pending-${kind}"]`)
        .getByRole("button", { name: "View", exact: true }),
    ).toHaveCount(2);
    await expect(
      page
        .getByRole("region", { name: "Pending registration summary" })
        .getByText("2", { exact: true }),
    ).toHaveCount(2);
    await page.screenshot({
      path: `/tmp/belivrhq-pending-filters-${kind}-desktop.png`,
      fullPage: true,
    });
  });

test("bulk approval confirms once, reports validation failures and keeps the failed registration", async ({
  page,
  context,
}) => {
  const { calls } = await fixture(context, { failAccept: true });
  await page.goto("/people/members");
  await page.getByRole("tab", { name: /Pending registrations/ }).click();
  const table = page.locator('[data-list-table="pending-members"]');
  await table
    .getByRole("checkbox", { name: "Select all visible records", exact: true })
    .check();
  await expect(
    table.getByRole("checkbox", {
      name: "Select all visible rows",
      exact: true,
    }),
  ).toBeChecked();
  await table
    .getByRole("button", { name: "Approve selected", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Approve selected?",
    exact: true,
  });
  await dialog.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(calls.filter((call) => call.path.endsWith("/accept"))).toHaveLength(0);
  await table
    .getByRole("button", { name: "Approve selected", exact: true })
    .click();
  await dialog
    .getByRole("button", { name: "Confirm action", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText(
    "Email is already registered",
  );
  expect(calls.filter((call) => call.path.endsWith("/accept"))).toHaveLength(2);
  await dialog
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
  await expect(table.getByRole("status")).toHaveText("1 selected on this page");
  await expect(
    table.getByRole("button", { name: "View", exact: true }),
  ).toHaveCount(1);
});

test("bulk decline permanently deletes the selected visitor responses after confirmation", async ({
  page,
  context,
}) => {
  const { calls } = await fixture(context);
  await page.goto("/people/visitors");
  await page.getByRole("tab", { name: /Pending registrations/ }).click();
  const table = page.locator('[data-list-table="pending-visitors"]');
  await table
    .getByRole("checkbox", { name: "Select all visible records", exact: true })
    .check();
  await table
    .getByRole("button", { name: "Decline selected permanently", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Decline selected permanently?",
    exact: true,
  });
  await expect(dialog).toContainText(
    "permanently removed and cannot be recovered",
  );
  await dialog
    .getByRole("button", { name: "Confirm action", exact: true })
    .click();
  await expect(table).toContainText("No pending registrations.");
  expect(calls.filter((call) => call.method === "DELETE")).toHaveLength(2);
});

test("member tables preserve default columns and can show every extra business field", async ({
  page,
  context,
}) => {
  await fixture(context);
  await page.goto("/people/members");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const table = page.locator('[data-list-table="people-members-1"]');
  await expect(
    table.getByRole("columnheader", { name: "Date of birth", exact: true }),
  ).toBeHidden();
  await openRegisterDisplay(page);
  await page
    .getByRole("checkbox", { name: "Date of birth", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Region", exact: true })
    .click();
  await page
    .getByRole("checkbox", { name: "Branch", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(
    table.getByRole("columnheader", { name: "Branch", exact: true }),
  ).toBeHidden();
  await expect(
    table.getByRole("cell", { name: "1990-05-01", exact: true }),
  ).toBeVisible();
  await expect(
    table.getByRole("cell", { name: "North", exact: true }),
  ).toBeVisible();
  await page.screenshot({
    path: "/tmp/belivrhq-members-extra-columns.png",
    fullPage: true,
  });
  await openRegisterDisplay(page);
  await page
    .getByRole("button", { name: "Restore defaults", exact: true })
    .click();
    await page.keyboard.press("Escape");
  await expect(
    table.getByRole("columnheader", { name: "Branch", exact: true }),
  ).toBeVisible();
  await expect(
    table.getByRole("columnheader", { name: "Date of birth", exact: true }),
  ).toBeHidden();
  await openRegisterDisplay(page);
  await page
    .getByRole("searchbox", { name: "Find columns", exact: true })
    .fill("WhatsApp");
  await expect(
    page.getByRole("checkbox", { name: "WhatsApp", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("menuitem", { name: "Show all columns", exact: true })
    .click();
  await expect(
    table.getByRole("columnheader", { name: "WhatsApp", exact: true }),
  ).toBeVisible();
  await expect(table.getByRole("columnheader").last()).toHaveText("Manage");
});

test("bulk member archive uses the existing register action and leaves failures selected", async ({
  page,
  context,
}) => {
  const { calls } = await fixture(context, { failArchive: true });
  await page.goto("/people/members");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const table = page.locator('[data-list-table="people-members-1"]');
  await table
    .getByRole("checkbox", { name: "Select all visible records", exact: true })
    .check();
  await table
    .getByRole("button", { name: "Archive selected", exact: true })
    .click();
  const dialog = page.getByRole("dialog", {
    name: "Archive selected?",
    exact: true,
  });
  await dialog
    .getByRole("button", { name: "Confirm action", exact: true })
    .click();
  await expect(dialog.getByRole("alert")).toContainText("outstanding record");
  await dialog
    .getByRole("button", { name: "Close", exact: true })
    .first()
    .click();
  await expect(table.getByRole("status")).toHaveText("1 selected on this page");
  expect(calls.filter((call) => call.path.endsWith("/archive"))).toHaveLength(
    2,
  );
});

test("read-only lists support selected export without exposing mutation actions", async ({
  page,
  context,
}) => {
  const { calls } = await fixture(context, { readOnly: true });
  await page.goto("/people/members");
  await page.getByRole("button", { name: "Table", exact: true }).click();
  const table = page.locator('[data-list-table="people-members-1"]');
  await table.getByRole("checkbox", { name: /^Select Ada/ }).check();
  await expect(
    table.getByRole("button", { name: /Archive selected|Deactivate selected/ }),
  ).toHaveCount(0);
  await table
    .getByRole("button", { name: "Export selected rows", exact: true })
    .click();
  const downloadPromise = page.waitForEvent("download");
  await page
    .getByRole("menuitem", { name: "Export as CSV", exact: true })
    .click();
  const contents = await fs.readFile(
    (await (await downloadPromise).path())!,
    "utf8",
  );
  expect(contents).toContain("Ada");
  expect(contents).not.toContain("Ben");
  expect(calls.filter((call) => call.method !== "GET")).toHaveLength(0);
});

test("native loan tables have selection and optional columns with real record values", async ({
  page,
  context,
}) => {
  await fixture(context);
  await page.goto("/operations/assets/loans");
  const table = page.locator('[data-slot="table"]');
  await expect(
    table.getByRole("checkbox", { name: /Select .*loan-a|Select .*/ }),
  ).toBeVisible();
  await openRegisterDisplay(page);
  await page
    .getByRole("checkbox", { name: "Notes", exact: true })
    .click();
  await page.keyboard.press("Escape");
  await expect(
    table.getByRole("cell", { name: "Keep dry", exact: true }),
  ).toBeVisible();
});

for (const width of [390, 320])
  test(`pending table controls and additional columns fit ${width}px`, async ({
    page,
    context,
  }) => {
    await fixture(context);
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/people/members");
    await page.getByRole("tab", { name: /Pending registrations/ }).click();
    await expect(
      page.locator('[data-list-table="pending-members"]'),
    ).toBeVisible();
    await openRegisterDisplay(page);
    await page
      .getByRole("checkbox", {
        name: "Preferred language",
        exact: true,
      })
      .click();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("menu", { includeHidden: true })).toHaveCount(
      0,
    );
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
    await page.screenshot({
      path: `/tmp/belivrhq-pending-table-${width}.png`,
      fullPage: true,
    });
  });

test("register selection is pruned when search removes selected records", async ({ page, context }) => {
  await fixture(context);
  await page.goto("/people/members");
  const register = page.locator('[data-list-table="people-members-1"]');
  await expect(register).toBeVisible();
  await register.getByRole("checkbox", { name: "Select all visible records", exact: true }).check();
  await expect(register.getByRole("button", { name: "Export selected rows", exact: true })).toBeVisible();
  await page.getByPlaceholder("Search name, email or phone…").fill("no-such-member");
  await expect(page.getByRole("button", { name: "Export selected rows", exact: true })).toHaveCount(0);
  await page.getByPlaceholder("Search name, email or phone…").fill("");
  await expect(register).toBeVisible();
  await expect(register.getByRole("checkbox", { name: "Select all visible records", exact: true })).not.toBeChecked();
});
