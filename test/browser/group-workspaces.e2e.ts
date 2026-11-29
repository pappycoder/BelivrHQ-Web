import { expect,test,type Page } from "@playwright/test";

import { fixture } from "../fixtures/group-register";

async function option(page: Page, label: string, value: string) {
  await page.getByRole("combobox", { name: label, exact: true }).click();
  await page.getByRole("option", { name: value, exact: true }).click();
}

for (const width of [1280, 320])
  for (const kind of ["department", "cell group"] as const) {
    test(`${kind} register filters, sorts and switches list/cards at ${width}px`, async ({
      page,
      context,
    }) => {
      const { requests } = await fixture(context);
      await page.setViewportSize({ width, height: 900 });
      await page.goto(
        kind === "department"
          ? "/gatherings/groups"
          : "/gatherings/groups/cell",
      );
      const table = page.locator("[data-list-table]");
      await expect(table).toHaveCount(1);
      await expect(
        table.getByRole("checkbox", {
          name: "Select all visible records",
          exact: true,
        }),
      ).toBeVisible();
      await expect(page.getByRole("button", { name: "Display", exact: true }).first()).toBeVisible();
      const search = page.getByRole("textbox", {
        name:
          kind === "department" ? "Search departments…" : "Search cell groups…",
        exact: true,
      });
      await search.fill("Ada West");
      await expect(table).toContainText(
        kind === "department" ? "Worship team" : "West home",
      );
      await expect(table).not.toContainText(
        kind === "department" ? "Welcome team" : "East home",
      );
      await page
        .getByRole("button", { name: "Clear filters", exact: true })
        .click();
      await option(
        page,
        "Leadership",
        kind === "department" ? "Needs a head" : "Needs a leader",
      );
      await expect(table).toContainText(
        kind === "department" ? "Welcome team" : "East home",
      );
      await expect(table).not.toContainText(
        kind === "department" ? "Worship team" : "West home",
      );
      await page
        .getByRole("button", { name: "Clear filters", exact: true })
        .click();
      await option(page, "Branch", "West Branch");
      await option(page, "Sort groups", "Date added");
      await page
        .getByRole("button", { name: "Sort descending", exact: true })
        .click();
      if (kind === "cell group") await option(page, "Meeting day", "Monday");
      await page
        .getByRole("button", { name: "Card view", exact: true })
        .click();
      await expect(table).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "Kanban view", exact: true }),
      ).toHaveCount(0);
      await expect(
        page.getByRole("button", { name: "List view", exact: true }),
      ).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.screenshot({
        path: `/tmp/belivrhq-${kind.replace(" ", "-")}-cards-${width}.png`,
        fullPage: true,
        animations: "disabled",
      });
      await page
        .getByRole("button", { name: "Clear filters", exact: true })
        .click();
      await page
        .getByRole("button", { name: "List view", exact: true })
        .click();
      await page.getByRole("button", { name: "Archived", exact: true }).click();
      await expect
        .poll(() =>
          requests.some((path) =>
            path.includes(
              kind === "department"
                ? "/admin/departments?archived=true"
                : "/admin/cell-groups?archived=true",
            ),
          ),
        )
        .toBe(true);
      await expect(table).toContainText(
        kind === "department" ? "Archived team" : "Archived circle",
      );
    });
  }

for (const width of [1280, 320])
  test(`department and cell detail tabs and confirmed removal at ${width}px`, async ({
    page,
    context,
  }) => {
    const { writes, requests } = await fixture(context);
    await page.setViewportSize({ width, height: 900 });
    for (const cell of [false, true]) {
      await page.goto(
        cell
          ? "/gatherings/groups/cell/west-home"
          : "/gatherings/groups/worship",
      );
      await expect(page.getByRole("heading", { level: 1 })).toHaveText(
        cell ? "West home" : "Worship team",
      );
      const tabList = page.getByRole("tablist", {
        name: cell ? "Cell group workspace" : "Department workspace",
        exact: true,
      });
      await expect
        .poll(() =>
          tabList.evaluate((node) => {
            const bounds = node.getBoundingClientRect();
            return Array.from(node.querySelectorAll('[role="tab"]')).every(
              (tab) => {
                const rect = tab.getBoundingClientRect();
                return (
                  rect.top >= bounds.top &&
                  rect.bottom <= bounds.bottom + 1 &&
                  rect.left >= bounds.left &&
                  rect.right <= bounds.right + 1
                );
              },
            );
          }),
        )
        .toBe(true);
      await page.getByRole("tab", { name: "Members", exact: true }).click();
      await expect(
        page.getByText("Total group giving", { exact: true }),
      ).toHaveCount(0);
      await expect(page.locator("[data-list-table]")).toContainText("Ada Rice");
      await page
        .getByRole("button", { name: "Remove Ada Rice", exact: true })
        .click();
      await expect(page.getByRole("dialog")).toContainText("Ada Rice");
      await page.getByRole("button", { name: "Cancel", exact: true }).click();
      expect(writes).toHaveLength(0);
      await page.getByRole("tab", { name: "Attendance", exact: true }).click();
      await expect(page.locator("[data-list-table]")).toContainText("Ada Rice");
      await expect(page.locator('input[type="date"]:visible')).toHaveAttribute(
        "type",
        "date",
      );
      await expect(page.getByRole("spinbutton")).toHaveCount(0);
      await page
        .getByRole("tab", { name: /^Record headcount/ })
        .click();
      await expect(
        page.getByRole("tab", { name: /^Record headcount/ }),
      ).toHaveAttribute("data-state", "active");
      if (cell) {
        expect(
          requests.some((path) => path.startsWith("/giving/cell-groups/")),
        ).toBe(false);
        await page
          .getByRole("tab", { name: "Meeting giving", exact: true })
          .click();
        await expect(
          page.getByText("Total group giving", { exact: true }),
        ).toBeVisible();
        await page
          .getByRole("button", { name: "Record Meeting Giving", exact: true })
          .click();
        await expect(page.getByRole("dialog")).toBeVisible();
        await page.getByRole("button", { name: "Cancel", exact: true }).click();
        await page
          .getByRole("tab", { name: "Attendance", exact: true })
          .click();
        await expect(
          page.getByText("Total group giving", { exact: true }),
        ).toHaveCount(0);
        await expect(
          page.getByRole("button", {
            name: "Record Meeting Giving",
            exact: true,
          }),
        ).toHaveCount(0);
        await page
          .getByRole("tab", { name: /^Record headcount/ })
          .click();
        await expect(
          page.getByText("Total group giving", { exact: true }),
        ).toHaveCount(0);
      }
      await page.getByRole("tab", { name: "Overview", exact: true }).click();
      if (cell)
        await expect(page.getByText("-1, 0", { exact: true })).toBeVisible();
      await page.getByRole("heading", { level: 1 }).click();
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.screenshot({
        path: `/tmp/belivrhq-${cell ? "cell" : "department"}-detail-${width}.png`,
        fullPage: true,
        animations: "disabled",
      });
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
    }
  });

test("finance access has Giving without requesting member or attendance data", async ({
  page,
  context,
}) => {
  const { requests } = await fixture(context, "finance");
  await page.goto("/gatherings/groups/cell/west-home?tab=giving");
  await expect(
    page.getByText("Total group giving", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Members", exact: true }).click();
  await expect(
    page.getByText("Member roster access required", { exact: true }),
  ).toBeVisible();
  await page.getByRole("tab", { name: "Meeting giving", exact: true }).click();
  await expect(
    page.getByText("Total group giving", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("tab", { name: "Attendance", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Record Meeting Giving", exact: true }),
  ).toHaveCount(0);
  expect(
    requests.some((path) => /west-home\/(members|attendance)/.test(path)),
  ).toBe(false);
});

test("read-only members cannot manage rosters or read giving", async ({
  page,
  context,
}) => {
  const { requests } = await fixture(context, "read");
  await page.goto("/gatherings/groups/cell/west-home?tab=members");
  await expect(page.locator("[data-list-table]")).toContainText("Ada Rice");
  await expect(
    page.getByRole("button", { name: "Remove Ada Rice", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("tab", { name: "Meeting giving", exact: true }).click();
  await expect(
    page.getByText("Meeting giving access required", { exact: true }),
  ).toBeVisible();
  await expect(
    page.getByText("Total group giving", { exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Edit group", exact: true }),
  ).toHaveCount(0);
  expect(requests.some((path) => path.startsWith("/giving/cell-groups/"))).toBe(
    false,
  );
});

test("cell roster removal saves only after confirmation", async ({
  page,
  context,
}) => {
  const { writes } = await fixture(context);
  await page.goto("/gatherings/groups/cell/west-home?tab=members");
  await page
    .getByRole("button", { name: "Remove Ada Rice", exact: true })
    .click();
  expect(writes).toHaveLength(0);
  await page
    .getByRole("button", { name: "Confirm action", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() => writes)
    .toEqual(["/admin/cell-groups/west-home/members/ada"]);
  await expect(
    page.getByText("No members match", { exact: true }),
  ).toBeVisible();
});

test("roster bulk removal confirms the named selection once", async ({
  page,
  context,
}) => {
  const { writes } = await fixture(context);
  await page.goto("/gatherings/groups/cell/west-home?tab=members");
  await page
    .getByRole("checkbox", { name: "Select all visible records", exact: true })
    .click();
  await page
    .getByRole("button", {
      name: "Remove selected roster members",
      exact: true,
    })
    .click();
  await expect(page.getByRole("dialog")).toContainText("Ada Rice");
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  expect(writes).toHaveLength(0);
  await page
    .getByRole("button", {
      name: "Remove selected roster members",
      exact: true,
    })
    .click();
  await page
    .getByRole("button", { name: "Confirm action", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect
    .poll(() => writes)
    .toEqual(["/admin/cell-groups/west-home/members/ada"]);
});

for (const cell of [false, true])
  test(`${cell ? "cell group" : "department"} attendance filters, search and sorting share the register layout`, async ({
    page,
    context,
  }) => {
    const { requests } = await fixture(context);
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(
      cell
        ? "/gatherings/groups/cell/west-home?tab=attendance"
        : "/gatherings/groups/worship?tab=attendance",
    );
    const title = cell
      ? "Cell group attendance"
      : "Department meeting attendance";
    const table = page.getByRole("table", { name: title, exact: true });
    await expect(table).toContainText("Zoe Guest");
    await expect(page.locator("[data-list-table]")).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
    await option(page, `Sort ${title.toLowerCase()}`, "Attendee name");
    await page
      .getByRole("button", { name: "Sort ascending", exact: true })
      .click();
    await expect(table.getByRole("row").nth(1)).toContainText("Ada Rice");
    await option(page, `${title} attendee type`, "Visitors");
    await expect(table).not.toContainText("Ada Rice");
    await expect(table).toContainText("Zoe Guest");
    await option(page, `${title} status`, "late");
    await page
      .getByRole("textbox", { name: "Search attendee or notes…", exact: true })
      .fill("zoe bus");
    await expect(table).toContainText("Zoe Guest");
    await page
      .getByRole("button", { name: "Clear filters", exact: true })
      .click();
    await expect(table).toContainText("Bob Rice");
    await page.locator('input[type="date"]:visible').fill("2026-11-08");
    await expect
      .poll(() =>
        requests.some((path) => path.includes("meetingDate=2026-11-08")),
      )
      .toBe(true);
    await expect(page.getByRole("spinbutton")).toHaveCount(0);
    await page.getByRole("heading", { level: 1 }).click();
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({
      path: `/tmp/belivrhq-${cell ? "cell" : "department"}-attendance-320.png`,
      fullPage: true,
      animations: "disabled",
    });
  });

for (const cell of [false, true])
  test(`${cell ? "cell group" : "department"} whole rows open details while checkboxes and Manage stay independent`, async ({
    page,
    context,
  }) => {
    const { writes } = await fixture(context);
    const path = cell ? "/gatherings/groups/cell" : "/gatherings/groups";
    await page.goto(path);
    const table = page.getByRole("table", { name: "Records", exact: true });
    const row = table
      .getByRole("row")
      .filter({ hasText: cell ? "West home" : "Worship team" });
    await expect(row).toHaveAttribute("data-row-clickable", "true");
    await row.getByRole("checkbox").click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await row
      .getByRole("button", {
        name: cell ? "Archive group" : "Archive Worship team",
        exact: true,
      })
      .click();
    await expect(page.getByRole("dialog")).toBeVisible();
    expect(writes).toHaveLength(0);
    await page.getByRole("button", { name: "Cancel", exact: true }).click();
    await row
      .locator('[data-register-column="column-1"]')
      .getByText("West Branch", { exact: true })
      .click();
    await expect(page).toHaveURL(
      new RegExp(`${path}/${cell ? "west-home" : "worship"}$`),
    );
    await page.goto(path);
    const keyboardRow = page
      .getByRole("row")
      .filter({ hasText: cell ? "West home" : "Worship team" });
    await expect(keyboardRow).toHaveAttribute("tabindex", "0");
    await keyboardRow.focus();
    await keyboardRow.press("Enter");
    await expect(page).toHaveURL(
      new RegExp(`${path}/${cell ? "west-home" : "worship"}$`),
    );
  });

test("native table rows handle keyboard, nested controls, disabled views and text selection", async ({
  page,
  context,
}) => {
  await fixture(context);
  await page.goto("/gatherings/groups");
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await page.evaluate(() => {
    const table = document.createElement("table");
    table.id = "row-navigation-fixture";
    table.dataset.slot = "table";
    table.innerHTML =
      '<tbody><tr><td>Native record</td><td><input type="checkbox" aria-label="Fixture checkbox" /></td><td><button aria-label="View fixture">View</button><button aria-label="Fixture action">Action</button></td></tr><tr><td>No detail</td><td><button aria-label="Delete fixture">Delete</button></td></tr></tbody>';
    table.dataset.opens = "0";
    table.dataset.actions = "0";
    table
      .querySelector('[aria-label="View fixture"]')!
      .addEventListener("click", () => {
        table.dataset.opens = String(Number(table.dataset.opens) + 1);
      });
    table
      .querySelector('[aria-label="Fixture action"]')!
      .addEventListener("click", () => {
        table.dataset.actions = String(Number(table.dataset.actions) + 1);
      });
    document.querySelector("main")!.prepend(table);
  });
  const table = page.locator("#row-navigation-fixture");
  const row = table.getByRole("row").first();
  await expect(row).toHaveAttribute("data-row-clickable", "true");
  await row.focus();
  await row.press("Enter");
  await expect(table).toHaveAttribute("data-opens", "1");
  await table.getByRole("checkbox").click();
  await table
    .getByRole("button", { name: "Fixture action", exact: true })
    .click();
  await expect(table).toHaveAttribute("data-actions", "1");
  await expect(table).toHaveAttribute("data-opens", "1");
  await row.getByRole("cell").first().selectText();
  await row.dispatchEvent("click");
  await expect(table).toHaveAttribute("data-opens", "1");
  await page.evaluate(() => window.getSelection()?.removeAllRanges());
  await table
    .getByRole("button", { name: "View fixture", exact: true })
    .evaluate((button: HTMLButtonElement) => {
      button.disabled = true;
    });
  await expect(row).not.toHaveAttribute("data-row-clickable", "true");
  await expect(table.getByRole("row").nth(1)).not.toHaveAttribute(
    "data-row-clickable",
    "true",
  );
});

for (const cell of [false, true])
  test(`${cell ? "cell group" : "department"} attendance empty states use opaque list cards and recovery actions`, async ({
    page,
    context,
  }) => {
    await fixture(context, "staff", { emptyAttendance: true });
    await page.setViewportSize({ width: 320, height: 900 });
    await page.goto(
      cell
        ? "/gatherings/groups/cell/west-home?tab=attendance"
        : "/gatherings/groups/worship?tab=attendance",
    );
    await expect(
      page.getByText(
        cell ? "No attendance for this meeting" : "No meeting attendance yet",
        { exact: true },
      ),
    ).toBeVisible();
    await expect(page.locator("[data-list-table]")).toHaveCount(0);
    if (cell) {
      await page
        .getByRole("button", { name: "Clear attendance filters", exact: true })
        .click();
      await expect(
        page.getByText("No meeting attendance yet", { exact: true }),
      ).toBeVisible();
    }
    const empty = page
      .getByText("No meeting attendance yet", { exact: true })
      .locator('xpath=ancestor::div[contains(@class,"border-dashed")][1]');
    await expect(empty).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
    await page.screenshot({
      path: `/tmp/belivrhq-${cell ? "cell" : "department"}-attendance-empty-320.png`,
      fullPage: true,
      animations: "disabled",
    });
    await page
      .getByRole("tab", { name: /^Record headcount/ })
      .click();
    await expect(
      page.getByText("No reported attendance yet", { exact: true }),
    ).toBeVisible();
    await expect(page.locator('[data-slot="card"]')).not.toHaveCSS(
      "background-color",
      "rgba(0, 0, 0, 0)",
    );
  });

for (const kind of ["native", "grid"]) {
  test(`${kind} table cells follow header alignment and updates`, async ({ context, page }) => {
    await fixture(context, kind === "native" ? "finance" : "staff");
    await page.setViewportSize({ width: 1440, height: 1000 });
    if (kind === "native") {
      await page.route("**/api/backend/giving/cell-groups/west-home**", route => route.fulfill({ json: { success: true, data: { data: [{ transactionId: "gift-a", cellGroupMeetingDate: "2026-11-08", categoryName: "Offering", receiptNumber: "REC-1", type: "cash", amount: 5000 }], total: 1, categories: [{ categoryId: "fund", name: "Offering" }], summary: { allTimeTotal: 5000, count: 1 } } } }));
    }
    await page.goto(kind === "native" ? "/gatherings/groups/cell/west-home?tab=giving" : "/gatherings/groups/cell");
    const table = kind === "native" ? page.locator('table[data-slot="table"]') : page.getByRole("table", { name: "Records", exact: true });
    await expect(table.getByRole("row").nth(1)).toBeVisible();
    const columnGeometry = await table.evaluate(el => {
      const head = Array.from(el.querySelectorAll('thead tr th, [role="columnheader"]')).filter(cell => !(cell as HTMLElement).hidden);
      const rows = Array.from(el.querySelectorAll('tbody tr, [role="row"]')).filter(row => !row.querySelector('[role="columnheader"]'));
      return rows.flatMap(row => Array.from(row.querySelectorAll(':scope > td, :scope > [role="cell"]')).filter(cell => !(cell as HTMLElement).hidden).map((cell, index) => {
        const a = cell.getBoundingClientRect(), b = head[index]?.getBoundingClientRect();
        return b ? Math.max(Math.abs(a.left - b.left), Math.abs(a.right - b.right)) : 0;
      }));
    });
    expect(columnGeometry.every(offset => offset < 1)).toBe(true);
    const header = table.getByRole("columnheader").filter({ hasText: kind === "native" ? "Group total" : "Branch" });
    const index = await header.evaluate(el => Array.from(el.parentElement!.children).indexOf(el));
    const cell = table.getByRole("row").nth(1).getByRole("cell").nth(index);
    for (const alignment of ["right", "center", "left"]) {
      await header.evaluate((el, value) => { (el as HTMLElement).style.textAlign = value; }, alignment);
      await expect(cell).toHaveCSS("text-align", alignment);
    }
    if (kind === "grid") {
      const manage = table.getByRole("columnheader", { name: "Manage", exact: true });
      await expect(manage).toHaveCSS("text-align", "right");
      const actions = table.getByRole("row").nth(1).locator(".row-actions");
      await expect(actions).toHaveCSS("justify-content", "flex-end");
    }
    const checkbox = table.getByRole("row").nth(1).getByRole("checkbox");
    await checkbox.check();
    await expect(checkbox).toBeChecked();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(1440);
  });
}
