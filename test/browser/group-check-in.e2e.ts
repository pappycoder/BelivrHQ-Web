import { test, expect } from "@playwright/test";
import { fixture } from "../fixtures/attendance-register";

test.use({serviceWorkers:"block", timezoneId:"Africa/Lagos"});
for(const cell of [false,true]) for(const dark of [false,true]) for(const width of [390,1440]) {
  test(`${cell ? "cell group":"department"}: separate records and check-in ${width} ${dark ? "dark":"light"}`,async({page,context})=>{
    const writes=await fixture(context);
    await context.addInitScript(({dark})=>{localStorage.setItem("theme",dark ? "dark":"light");localStorage.setItem("belivrhq:paper-brand",JSON.stringify({brand:"#7444bf",brandDark:"#bea5ff",soft:"#e9dff8",softDark:"#302044"}));},{dark});
    await page.setViewportSize({width,height:960});
    const resource=cell ? "cell-groups":"departments";
    const records:Record<string,unknown>[]=[];
    await context.route(new RegExp(`/admin/${resource}/second/attendance(?:/bulk|/summary)?(?:\\?.*)?$`),async route=>{
      const request=route.request();
      if(request.method()==="POST") {
        const body=request.postDataJSON(); writes.push({path:new URL(request.url()).pathname.replace("/api/backend",""),body});
        records.push(...(body.memberIds ?? [undefined]).map((memberId: string | undefined) => ({id:`record-${records.length}`,memberId,firstName:"Ada",lastName:"Rice",...body})));
        return route.fulfill({json:{success:true,data:{recorded:body.memberIds?.length ?? 1}}});
      }
      if(request.url().includes("summary")) return route.fulfill({json:{success:true,data:{totalMeetings:0,averageAttendance:0}}});
      return route.fulfill({json:{success:true,data:records}});
    });
    await page.goto(`${cell ? "/gatherings/groups/cell/second":"/gatherings/groups/second"}?tab=attendance`);
    const outer=page.getByRole("tablist",{name:cell ? "Cell group workspace":"Department workspace",exact:true});
    await expect(outer.getByRole("tab",{name:"Attendance",exact:true})).toHaveAttribute("data-state","active");
    await expect(page.getByRole("tablist",{name:"Attendance method",exact:true})).not.toBeVisible();
    await expect(page.getByRole("heading",{name:cell ? "Cell group attendance":"Department meeting attendance",exact:true})).toBeVisible();
    await outer.getByRole("tab",{name:"Check-in",exact:true}).click();
    const methods=page.getByRole("tablist",{name:"Attendance method",exact:true});
    await expect(methods).toBeVisible();
    await expect(methods.getByRole("tab",{name:"Check in people",exact:true})).toHaveCSS("background-color",dark ? "rgb(190, 165, 255)":"rgb(116, 68, 191)");
    await expect(page.locator("html")).toHaveClass(dark ? /dark/:/light/);
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    const main=page.getByRole("region",{name:"Attendance workspace",exact:true});
    const details=page.getByRole("complementary",{name:"Attendance details",exact:true});
    await expect(details).toBeVisible();
    const a=await main.boundingBox(),b=await details.boundingBox();
    expect(a&&b&&(width===390 ? b.y>=a.y+a.height-1:b.x>=a.x+a.width)).toBe(true);
    await methods.getByRole("tab",{name:"Record headcount",exact:true}).click();
    const headcount=page.getByRole("form",{name:"Reported headcount",exact:true});
    await headcount.getByLabel("Total attendance",{exact:true}).fill("24");
    await methods.getByRole("tab",{name:"Check in people",exact:true}).click();
    await page.getByRole("button",{name:"Edit attendance",exact:true}).click();
    await page.getByRole("checkbox",{name:"Select Ada Rice",exact:true}).check();
    await page.getByLabel("Attendance status",{exact:true}).selectOption("late");
    await page.getByLabel("Meeting notes",{exact:true}).fill("Arrived together");
    const date=await page.getByLabel("Meeting date",{exact:true}).inputValue();
    await page.getByRole("button",{name:"Save attendance (1)",exact:true}).click();
    await expect.poll(()=>writes.length).toBe(1);
    expect(writes[0].body).toMatchObject({memberIds:["ada"],meetingDate:date,status:"late",notes:"Arrived together"});
    await expect(page.getByRole("table",{name:"Individual attendance roster",exact:true}).getByRole("cell",{name:"Late",exact:true})).toBeVisible();
    await methods.getByRole("tab",{name:"Record headcount",exact:true}).click();
    await expect(headcount.getByLabel("Total attendance",{exact:true})).toHaveValue("24");
    if((dark && width===390)||(!dark && width===1440)) await page.screenshot({path:`/tmp/group-headcount-${cell ? "cell":"department"}-${dark ? "dark":"light"}-${width}.png`,fullPage:true});
    await headcount.getByRole("button",{name:"Save headcount",exact:true}).click();
    await expect.poll(()=>writes.length).toBe(2);
    expect(writes[1].body.total).toBe(24);
    expect(writes[1].body.attendanceDate).toBe(date);
    await methods.getByRole("tab",{name:"Check in people",exact:true}).click();
    await page.getByRole("button",{name:"Record guest",exact:true}).click();
    const dialog=page.getByRole("dialog",{name:"Record guest attendance",exact:true});
    await dialog.getByLabel("Guest name",{exact:true}).fill("Sample guest");
    if((dark && width===390)||(!dark && width===1440)) await page.screenshot({path:`/tmp/group-guest-${cell ? "cell":"department"}-${dark ? "dark":"light"}-${width}.png`,fullPage:true});
    await dialog.getByRole("button",{name:"Record guest",exact:true}).click();
    await expect.poll(()=>writes.length).toBe(3);
    expect(writes[2].body).toMatchObject({visitorName:"Sample guest",meetingDate:date,status:"late"});
    await expect(dialog).not.toBeVisible();
    await outer.getByRole("tab",{name:"Attendance",exact:true}).click();
    await expect(page.getByRole("cell",{name:"Sample guest",exact:true})).toBeVisible();
    await outer.getByRole("tab",{name:"Check-in",exact:true}).click();
    await expect(page.locator("[data-sonner-toast]")).toHaveCount(0,{timeout:10000});
    await page.screenshot({path:`/tmp/group-check-in-${cell ? "cell":"department"}-${dark ? "dark":"light"}-${width}.png`,fullPage:true});
  });
}

for(const cell of [false,true]) test(`${cell ? "cell group":"department"}: date discard modal and tab draft retention`,async({page,context})=>{
  const writes=await fixture(context);
  await page.goto(`${cell ? "/gatherings/groups/cell/second":"/gatherings/groups/second"}?tab=check-in`);
  const date=page.getByLabel("Meeting date",{exact:true});
  const original=await date.inputValue();
  await page.getByRole("button",{name:"Edit attendance",exact:true}).click();
  await page.getByRole("checkbox",{name:"Select Ada Rice",exact:true}).check();
  await date.fill("2026-11-08");
  await page.getByRole("alertdialog").getByRole("button",{name:"Keep editing",exact:true}).click();
  await expect(date).toHaveValue(original);
  await expect(page.getByRole("checkbox",{name:"Select Ada Rice",exact:true})).toBeChecked();
  const tabs=page.getByRole("tablist",{name:cell ? "Cell group workspace":"Department workspace",exact:true});
  await tabs.getByRole("tab",{name:"Attendance",exact:true}).click();
  await tabs.getByRole("tab",{name:"Check-in",exact:true}).click();
  await expect(page.getByRole("checkbox",{name:"Select Ada Rice",exact:true})).toBeChecked();
  await date.fill("2026-11-08");
  await page.getByRole("alertdialog").getByRole("button",{name:"Discard changes",exact:true}).click();
  await expect(date).toHaveValue("2026-11-08");
  await expect(page.getByRole("checkbox",{name:"Select Ada Rice",exact:true})).not.toBeChecked();
  await expect(page.getByRole("checkbox",{name:"Select Ada Rice",exact:true})).toBeDisabled();
  expect(writes).toHaveLength(0);
});
