import { expect, test, type Locator } from "@playwright/test";
import { fixture } from "../fixtures/attendance-register";

test.use({ serviceWorkers: "block", timezoneId: "Africa/Lagos" });

async function fitsInside(box: Locator) {
  const geometry = await box.evaluate(root => {
    const r = root.getBoundingClientRect();
    const icon = Array.from(root.querySelectorAll("svg")).find(svg => getComputedStyle(svg).display !== "none")!;
    const i = icon.getBoundingClientRect();
    return {width:r.width,height:r.height,radius:parseFloat(getComputedStyle(root).borderRadius),left:i.left-r.left,right:r.right-i.right,top:i.top-r.top,bottom:r.bottom-i.bottom,centerX:Math.abs((i.left+i.right-r.left-r.right)/2),centerY:Math.abs((i.top+i.bottom-r.top-r.bottom)/2)};
  });
  expect(geometry.width).toBe(18);
  expect(geometry.height).toBe(18);
  expect(geometry.radius).toBe(5);
  expect(Math.min(geometry.left,geometry.right,geometry.top,geometry.bottom)).toBeGreaterThanOrEqual(2);
  expect(geometry.centerX).toBeLessThan(0.5);
  expect(geometry.centerY).toBeLessThan(0.5);
}

for (const kind of ["service", "event", "department", "cell_group"] as const)
  for (const dark of [false, true])
    for (const width of [390,1440])
      test(`${kind}: rounded checked and mixed indicators fit at ${width}px ${dark ? "dark" : "light"}`,async ({page,context}) => {
        const writes = await fixture(context,false,{memberCount:3});
        const people=[{memberId:"ada",firstName:"Ada",lastName:"Rice",role:"member"},{memberId:"ben",firstName:"Ben",lastName:"Rice",role:"member"},{memberId:"cara",firstName:"Cara",lastName:"Rice",role:"member"}];
        await context.route("**/api/backend/events/second/registrations**",route=>route.fulfill({json:{success:true,data:people.map(person=>({...person,memberName:`${person.firstName} ${person.lastName}`,registrationId:person.memberId,eventId:"second",checkedIn:false,ticketCode:person.memberId,paymentStatus:"paid",quantity:1}))}}));
        await context.route("**/api/backend/admin/departments/second",route=>route.fulfill({json:{success:true,data:{id:"second",name:"Welcome team",branchId:"west",members:people,createdAt:"2026-01-01"}}}));
        await context.route("**/api/backend/admin/cell-groups/second/members",route=>route.fulfill({json:{success:true,data:people}}));
        await context.addInitScript(({dark})=>{
          localStorage.setItem("theme",dark?"dark":"light");
          localStorage.setItem("belivrhq:paper-brand",JSON.stringify({brand:"#7444bf",brandDark:"#bea5ff",soft:"#e9dff8",softDark:"#302044"}));
        },{dark});
        await page.setViewportSize({width,height:900});
        await page.goto(kind==="service"?"/gatherings/attendance/check-in?service=second":kind==="event"?"/gatherings/events/check-in?event=second":kind==="department"?"/gatherings/groups/second?tab=check-in":"/gatherings/groups/cell/second?tab=check-in");
        const selected=page.getByRole("checkbox",{name:"Select Ada Rice",exact:true});
        await expect(selected).toBeDisabled();
        await page.getByRole("button",{name:"Edit attendance",exact:true}).click();
        await selected.check();
        await fitsInside(selected);
        expect(await selected.evaluate(root => {
          const box=root.getBoundingClientRect(), cell=root.closest("td")!.getBoundingClientRect();
          return box.left>=cell.left && box.right<=cell.right;
        })).toBe(true);
        await expect(selected).toHaveCSS("background-color",dark?"rgb(190, 165, 255)":"rgb(116, 68, 191)");
        const all=page.getByRole("checkbox",{name:"Select all visible people",exact:true});
        await expect(all).toHaveAttribute("data-state","indeterminate");
        await fitsInside(all);
        await expect(all.locator(".lucide-minus")).toBeVisible();
        await expect(all.locator(".lucide-check")).not.toBeVisible();
        await selected.focus();
        await page.keyboard.press("Space");
        await expect(selected).not.toBeChecked();
        await selected.check();
        if(width===390) {
          const hit=await selected.evaluate(root=>({width:getComputedStyle(root,"::before").width,height:getComputedStyle(root,"::before").height,overflow:getComputedStyle(root).overflow}));
          expect(hit.width).toBe("44px");expect(hit.height).toBe("44px");expect(hit.overflow).not.toBe("hidden");
        }
        await selected.locator("xpath=ancestor::tr[1]").screenshot({path:`/tmp/checkbox-${kind}-${width}-${dark?"dark":"light"}.png`});
        expect(writes).toHaveLength(0);
        expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      });
