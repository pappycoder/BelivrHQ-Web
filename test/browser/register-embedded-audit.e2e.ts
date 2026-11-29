import { fixture as attendance } from "../fixtures/attendance-register";
import { fixture as billing } from "../fixtures/billing-register";
import { registerVisualSession } from "../fixtures/register-visual-session";
import { expect, test } from "@playwright/test";
import { workspaceFixture } from "../fixtures/workspace-redesign";
import { registerVisualData } from "../fixtures/register-visual-data";
import { fixture as groups } from "../fixtures/group-register";
import { fixture as forms } from "../fixtures/form-register";
import { fixture as intake } from "../fixtures/intake-register";
import { fixture as events } from "../fixtures/event-register";

for (const width of [1440, 390]) {
  test(`embedded group registries at ${width}px`, async ({page,context}) => {
    await groups(context);
    await context.route("**/api/backend/giving/cell-groups/west-home**",route=>route.fulfill({json:{success:true,data:{data:[{transactionId:"gift-a",cellGroupMeetingDate:"2026-11-08",categoryName:"Offering",receiptNumber:"REC-001",type:"cash",amount:5000}],total:1,categories:[{categoryId:"fund",name:"Offering"}],summary:{allTimeTotal:5000,count:1}}}}));
    await page.setViewportSize({width,height:1000});
    for (const [kind,path] of [["department","/gatherings/groups/worship"],["cell","/gatherings/groups/cell/west-home"]]) {
      await page.goto(path);
      for (const tab of ["Members","Attendance",...(kind === "cell" ? ["Meeting giving"] : [])]) {
        await page.getByRole("tab",{name:tab,exact:true}).click();
        await expect(page.locator("[data-unified-register] table")).toBeVisible();
        await page.screenshot({path:`/tmp/register-audit/embedded-${kind}-${tab.toLowerCase().replaceAll(" ","-")}-${width}.png`,fullPage:true});
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      }
    }
  });
  test(`embedded form submissions at ${width}px`, async ({page,context}) => {
    await forms(context);await page.setViewportSize({width,height:1000});
    await page.goto("/library/forms/form-a");
    await expect(page.getByRole("table",{name:"Form submissions",exact:true})).toBeVisible();
    await page.screenshot({path:`/tmp/register-audit/embedded-form-submissions-${width}.png`,fullPage:true});
  });
  test(`pending registrations at ${width}px`, async ({page,context}) => {
    await intake(context);await page.setViewportSize({width,height:1000});
    for (const kind of ["members","visitors"]) {
      await page.goto(`/people/${kind}`);
      await page.getByRole("tab",{name:/Pending registrations/}).click();
      await expect(page.locator("[data-unified-register] table")).toBeVisible();
      await page.screenshot({path:`/tmp/register-audit/embedded-pending-${kind}-${width}.png`,fullPage:true});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    }
  });
  test(`event ticket tiers at ${width}px`, async ({page,context}) => {
    await events(context);await page.setViewportSize({width,height:1000});
    await page.goto("/gatherings/events/tiers?event=gathering");
    await expect(page.locator("[data-unified-register] table").first()).toBeVisible();
    await page.screenshot({path:`/tmp/register-audit/embedded-event-tiers-${width}.png`,fullPage:true});
  });
}

for (const width of [1440,390]) test(`member and family detail tables at ${width}px`,async({page,context})=>{
 await workspaceFixture(context,{navigation:true});await registerVisualData(context);await page.setViewportSize({width,height:1000});
 await page.goto("/people/families/family-a");await expect(page.getByRole("table",{name:"Family members",exact:true})).toBeVisible();
 await page.screenshot({path:`/tmp/register-audit/embedded-family-${width}.png`,fullPage:true});
 await page.goto("/people/members/member-a");
 for(const tab of ["Giving","Attendance"]){await page.getByRole("tab",{name:tab,exact:true}).click();await expect(page.locator("[data-unified-register] table")).toBeVisible();await page.screenshot({path:`/tmp/register-audit/embedded-member-${tab.toLowerCase()}-${width}.png`,fullPage:true});}
});

for (const width of [1440,390]) test(`asset depreciation and giving statement tables at ${width}px`,async({page,context})=>{
 await registerVisualSession(context);await page.setViewportSize({width,height:1000});
 await page.goto("/operations/assets");await page.getByRole("button",{name:/Main Hall Projector/}).click();
 await page.getByRole("tab",{name:"Depreciation",exact:true}).click();await expect(page.locator("[role=dialog] [data-unified-register] table")).toBeVisible();
 await page.screenshot({path:`/tmp/register-audit/embedded-asset-depreciation-${width}.png`,fullPage:true});
 await page.goto("/giving/statements");await expect(page.locator("[data-unified-register] table")).toBeVisible();
 await page.screenshot({path:`/tmp/register-audit/embedded-giving-statements-${width}.png`,fullPage:true});
});
for(const width of [1440,390]) test(`billing payment registers at ${width}px`,async({page,context})=>{
 await billing(context,{active:true});await page.setViewportSize({width,height:1000});
 for(const path of ["/settings/billing","/subscription"]){await page.goto(path);await expect(page.locator("[data-unified-register] table")).toBeVisible();await page.screenshot({path:`/tmp/register-audit/embedded-${path.replaceAll("/","-").slice(1)}-${width}.png`,fullPage:true});}
});

for (const width of [1440,390]) test(`attendance roster and reported totals at ${width}px`,async({page,context})=>{
 await attendance(context,false,{savedHeadcount:true});await page.setViewportSize({width,height:1000});
 await context.route("**/api/backend/services/second",route=>route.fulfill({json:{success:true,data:{serviceId:"second",name:"Evening service",branchId:"west",isActive:true,category:"mixed",recurrence:"weekly",dayOfWeek:0,createdAt:"2026-10-01T09:00:00Z"}}}));
 await page.goto("/gatherings/attendance/services/second?tab=reported");
 await page.getByRole("tab",{name:"People",exact:true}).click();
 await page.getByRole("tab",{name:/^Record headcount/}).click();
 await expect(page.locator("[data-unified-register] table")).toBeVisible();
 await page.screenshot({path:`/tmp/register-audit/embedded-headcount-history-${width}.png`,fullPage:true});
 for(const kind of ["service","event"]){
   await page.goto(kind==="service"?"/gatherings/attendance/check-in?service=second":"/gatherings/events/check-in?event=second");
   await expect(page.locator("[data-unified-register] table").first()).toBeVisible();
   await page.screenshot({path:`/tmp/register-audit/embedded-${kind}-roster-${width}.png`,fullPage:true});
 }
});
