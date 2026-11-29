import { expect, test } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";
const routes = ["/people/members", "/people/families", "/people/visitors", "/people/visitors/follow-up", "/people/pastoral/engagement", "/people/pastoral/risk", "/people/pastoral/life-events", "/admin/team", "/admin/locations", "/admin/permissions", "/gatherings/attendance/records", "/gatherings/attendance/services", "/gatherings/events/list", "/gatherings/events/registrations", "/gatherings/events/tickets", "/gatherings/events/tiers", "/gatherings/groups", "/gatherings/groups/cell", "/giving/donations", "/giving/schedules", "/giving/funds", "/operations/assets", "/operations/assets/categories", "/operations/assets/loans", "/operations/assets/maintenance", "/library/forms", "/library/forms/submissions", "/library/media", "/library/media/folders", "/library/sermons", "/library/sermons/series", "/library/sermons/speakers", "/connect/appointments", "/connect/messages", "/connect/templates", "/connect/broadcasts"];
for (const path of routes) test(`visual audit ${path}`, async ({page,context}) => {
 await registerVisualSession(context);
 await page.setViewportSize({width:1440,height:1000});
 const errors:string[]=[];page.on("pageerror",e=>errors.push(e.message));
 await page.goto(path);
 if (path === "/people/visitors") await page.getByRole("button", {name:"List view",exact:true}).click();
 if (path === "/people/visitors/follow-up") await page.getByRole("button", {name:"List view",exact:true}).click();
 await expect(page.locator("[data-register-header] h1")).toBeVisible({timeout:30000});
 await page.waitForTimeout(300);
 const eventPicker=page.locator("[data-event-picker-control]");
 if (await eventPicker.count()) await eventPicker.first().selectOption("event-a");
 if (path === "/library/forms/submissions") {
   await page.getByRole("combobox", {name:"Form picker"}).click();
   await page.getByRole("option", {name:"Volunteer Signup"}).click();
   await expect(page.locator("[data-unified-register] table")).toBeVisible();
 }
 await expect(page.locator("[data-register-header] h1")).toBeVisible();
 await expect(page.locator("main")).not.toContainText(/API aggregate|Record attribute|page-capped|live · not stored|legacy tiers board/);
 await page.evaluate(async()=>{await document.fonts.ready;});
 const alignment = await page.locator("[data-unified-register] table").evaluateAll(tables=>tables.flatMap(table=>Array.from(table.querySelectorAll("th[data-register-column]")).flatMap(head=>Array.from(table.querySelectorAll("td[data-register-column]")).filter(cell=>cell.getAttribute("data-register-column")===head.getAttribute("data-register-column")).map(cell=>({header:getComputedStyle(head).textAlign,cell:getComputedStyle(cell).textAlign})))));
 expect(alignment.every(column=>column.header===column.cell)).toBe(true);
 const fonts = await page.evaluate(()=>{const app=document.querySelector("[data-paper-root]");const cell=document.querySelector("[data-unified-register] td");return app&&cell?[getComputedStyle(app).fontFamily.split(",")[0],getComputedStyle(cell).fontFamily.split(",")[0]]:null;});
 if(fonts) expect(fonts[1]).toBe(fonts[0]);
 const actions = page.locator('[data-unified-register] tbody td[data-register-pin="actions"]');
 for (const cell of await actions.all()) {
   if (await cell.locator("button,a").count()) await expect(cell.getByRole("button",{name:/^(Row actions|Giving actions for gift of .+)$/})).toBeVisible();
 }
 await page.screenshot({path:`/tmp/register-audit/${path.replaceAll("/","-").slice(1)}-desktop.png`,fullPage:true});
 await page.setViewportSize({width:390,height:1000});
 await page.screenshot({path:`/tmp/register-audit/${path.replaceAll("/","-").slice(1)}-mobile.png`,fullPage:true});
 expect(errors).toEqual([]);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
});
