import { expect, test } from "@playwright/test";
import { detailDesignFixture } from "../fixtures/detail-design";

test("visitor Kanban drag proposes a stage change and cancellation preserves the record", async ({ page, context }, info) => {
  const state = await detailDesignFixture(context);
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto("/people/visitors");
  await expect(page.getByRole("button", { name: "Kanban", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.locator(".follow-up-tour-card").hover();
  const handle = await page.getByRole("button", { name: "Drag Grace", exact: true }).boundingBox();
  const column = await page.locator(".follow-up-tour-column-contacted").locator("..").boundingBox();
  expect(handle).not.toBeNull(); expect(column).not.toBeNull();
  await page.mouse.move(handle!.x + handle!.width / 2, handle!.y + handle!.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle!.x + 15, handle!.y + 15, { steps: 4 });
  await page.mouse.move(column!.x + column!.width / 2, column!.y + column!.height / 2, { steps: 12 });
  await page.mouse.up();
  const confirmation = page.getByRole("dialog", { name: "Update follow-up status?" });
  await expect(confirmation).toContainText("Change follow-up status to Contacted?");
  expect(state.writes).toEqual([]);
  await page.screenshot({ path: info.outputPath("pipeline-drag-confirmation-light-1440.png"), animations: "disabled" });
  await confirmation.getByRole("button", { name: "Cancel", exact: true }).click();
  await expect(page.getByRole("combobox", { name: "Status for Grace", exact: true })).toHaveValue("new");
  expect(state.writes).toEqual([]);
});
