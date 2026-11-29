import { test, expect } from "@playwright/test";
import { detailDesignFixture } from "../fixtures/detail-design";
for (const theme of ["light", "dark"]) for (const width of [390, 1440]) {
  test(`detail cards and gathering tabs are cleaned up at ${width}px in ${theme}`, async ({page, context}, info) => {
    test.setTimeout(180000);
    const state = await detailDesignFixture(context);
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await page.setViewportSize({width, height:1000});
    for (const [id, route] of [["branch","/admin/locations/branch-a"],["event","/gatherings/events/event-a"],["service","/gatherings/attendance/services/service-a"]]) {
      await page.goto(route);
      const frame = page.locator("[data-detail-page]");
      await expect(frame.locator("[data-detail-header]")).toBeVisible();
      await expect(frame.getByText(/^(API aggregate|Record attribute)$/i)).toHaveCount(0);
      if (id !== "branch") {
        const tabs = frame.getByRole("tablist", {name:"Gathering workspace", exact:true});
        await expect(tabs.getByRole("tab")).toHaveText(["Overview","People"]);
        await expect(frame.getByText(/preparation|readiness|welcome desk prepared/i)).toHaveCount(0);
        await tabs.getByRole("tab", {name:"People",exact:true}).click();
        await expect(tabs.getByRole("tab", {name:"People",exact:true})).toHaveAttribute("data-state","active");
        await tabs.getByRole("tab", {name:"Overview",exact:true}).click();
      }
      expect(await frame.evaluate(el => el.scrollWidth - el.clientWidth)).toBeLessThanOrEqual(2);
      await page.screenshot({path:info.outputPath(`${id}-${theme}-${width}.png`), fullPage:true, animations:"disabled"});
    }
    expect(state.writes).toEqual([]);
  });
}
