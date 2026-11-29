import { expect, test } from "@playwright/test";
import { detailDesignFixture, detailRoutes } from "../fixtures/detail-design";

for (const width of [320,390,1440]) for (const theme of ["light","dark"]) test(`detail back/tour rows are separated from their headers at ${width}px in ${theme}`,async({page,context},info)=>{
 test.setTimeout(240000);await page.emulateMedia({reducedMotion:"reduce"});const state=await detailDesignFixture(context);await page.setViewportSize({width,height:1000});await context.addInitScript(theme=>localStorage.setItem("theme",theme),theme);
 const checked:{page:string;gap:number}[]=[];
 for(const [id,route] of detailRoutes){
  await page.goto(route);const frame=page.locator("[data-detail-page]");await expect(frame.locator("[data-detail-header]")).toBeVisible();const navigation=frame.getByRole("navigation",{name:"Record navigation",exact:true});
  if(!await navigation.count())continue;
  const gap=await frame.evaluate(el=>{const row=el.querySelector('[aria-label="Record navigation"]')!.getBoundingClientRect(),header=el.querySelector("[data-detail-header]")!.getBoundingClientRect();return header.y-row.bottom;});
  expect(gap,`${id}: back/tour row needs separation before the identity header`).toBeGreaterThanOrEqual(16);expect(gap,`${id}: avoid doubling the page spacing`).toBeLessThanOrEqual(32);checked.push({page:id,gap});
  if(id==="role")await page.screenshot({path:info.outputPath(`role-navigation-${theme}-${width}.png`),fullPage:true,animations:"disabled"});
 }
 expect(checked).toHaveLength(13);await info.attach("navigation-gaps",{body:JSON.stringify(checked,null,2),contentType:"application/json"});expect(state.writes).toEqual([]);
});
