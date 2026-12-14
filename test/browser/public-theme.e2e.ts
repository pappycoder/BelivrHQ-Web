import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { legalDocuments } from "../../src/lib/legal";
import { detailDesignFixture } from "../fixtures/detail-design";

const form = { churchName: "Grace Community Church", branchName: "Central", title: "Community registration", description: "Tell the team how to reach you.", fields: [{key:"name",id:"name",label:"Full name",type:"text",required:true}] };
const routes = ["/", "/help", "/help/contact-support", "/help/set-up-your-church", ...legalDocuments.map(document => `/${document.slug}`), "/login", "/register", "/forgot-password", "/reset-password", "/accept-invitation", "/subscription", "/payment/complete", "/offline", "/forms/public/theme-token", "/register/public/theme-token", "/missing-theme-page"];
async function publicFixture(context: BrowserContext) {
  const writes: string[] = [];
  await context.route("https://**", route => route.abort());
  await context.route("**/api/session", route => route.fulfill({json:{hasSession:false}}));
  await context.route("**/api/backend/**", route => {
    if (route.request().method() !== "GET") { writes.push(route.request().method()+" "+new URL(route.request().url()).pathname); return route.abort(); }
    const path = new URL(route.request().url()).pathname;
    const data = path.endsWith("/billing/registration/subscription") ? {active:false,subscription:null,gateways:[],gatewayCurrencies:{},catalog:[],features:[],usage:{},limits:{},payments:[]} : path.endsWith("/meta") ? form : path.includes("/pricing/subscriptions") ? {currency:"USD",rateUpdatedAt:null,plans:[{id:"essentials",monthly:5,annual:57},{id:"community",monthly:10,annual:114},{id:"network",monthly:20,annual:228}]} : {};
    return route.fulfill({json:{success:true,data}});
  });
  return writes;
}
async function mode(page: Page, value: "light"|"dark") {
  const current = await page.locator("html").getAttribute("class");
  if (/\bdark\b/.test(current ?? "") !== (value === "dark")) await page.getByRole("button",{name:`Switch to ${value} mode`,exact:true}).click();
  const control = page.getByRole("button",{name:`Switch to ${value === "dark" ? "light" : "dark"} mode`,exact:true});
  await expect(control).toBeVisible(); await expect(control).toBeEnabled();
  if(value === "dark") await expect(page.locator("html")).toHaveClass(/dark/); else await expect(page.locator("html")).not.toHaveClass(/dark/);
  await expect.poll(()=>page.evaluate(()=>localStorage.getItem("theme"))).toBe(value);
  const root = page.locator("[data-public-page]").first();
  await expect(root).toBeVisible();
  await expect.poll(()=>root.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(value === "dark" ? "rgb(18, 18, 18)" : "rgb(255, 255, 255)");
  const box = await control.boundingBox();expect(box!.width).toBeGreaterThanOrEqual(44);expect(box!.height).toBeGreaterThanOrEqual(44);
  const width = page.viewportSize()!.width;expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);
}
for(const width of [320,390,1440]) test(`public pages share a persistent theme switch and solid surfaces at ${width}px`,async({page,context},info)=>{
  test.setTimeout(360000);const writes=await publicFixture(context);await page.emulateMedia({reducedMotion:"reduce"});await page.setViewportSize({width,height:1000});
  await context.addInitScript(()=>{if(!localStorage.getItem("theme"))localStorage.setItem("theme","light");});
  const errors:string[]=[];page.on("pageerror",error=>errors.push(error.message));
  page.on("dialog",dialog=>void dialog.accept());
  const checked:{route:string;theme:string}[]=[];
  for(const route of routes) {
    await page.goto(route,{waitUntil:"domcontentloaded"});
    await expect(page.getByRole("button",{name:/Switch to (light|dark) mode/})).toBeEnabled();
    for(const theme of ["light","dark"] as const){
      await mode(page,theme);checked.push({route,theme});
      expect(await page.evaluate(()=>document.documentElement.scrollWidth),route).toBeLessThanOrEqual(width);
      if(["/","/help","/login","/forms/public/theme-token","/register/public/theme-token","/payment/complete","/terms-and-conditions","/missing-theme-page"].includes(route))await page.screenshot({path:info.outputPath(`${route==='/'?'landing':route.replaceAll('/','-').replace(/^-/,'')}-${theme}-${width}.png`),fullPage:true,animations:"disabled"});
    }
    if(route==="/"){
      await page.reload();await expect(page.locator("html")).toHaveClass(/dark/);
      if(width<760){await page.getByRole("button",{name:"Open navigation",exact:true}).click();const menu=page.locator("#marketing-mobile-navigation");await expect(menu).toBeVisible();await mode(page,"light");await expect(menu).toBeVisible();await mode(page,"dark");await expect(menu).toHaveCSS("background-color","rgba(29, 33, 39, 0.72)");await page.screenshot({path:info.outputPath(`mobile-menu-dark-${width}.png`),animations:"disabled"});await page.keyboard.press("Escape");await expect(menu).toHaveCount(0);}
      await page.getByRole("button",{name:"Explore Network plan",exact:true}).click();const dialog=page.getByRole("dialog");await expect(dialog).toBeVisible();await expect(dialog).toHaveCSS("background-color","rgba(29, 33, 39, 0.72)");await page.screenshot({path:info.outputPath(`pricing-dialog-dark-${width}.png`),animations:"disabled"});await page.keyboard.press("Escape");
    }
  }
  await info.attach("checked-public-pages",{body:JSON.stringify(checked,null,2),contentType:"application/json"});expect(errors).toEqual([]);expect(writes).toEqual([]);
});
for(const width of [390,1440]) for(const kind of ["login","community"] as const) test(`${kind} form retains typed values across theme flips at ${width}px`,async({page,context})=>{
 const writes=await publicFixture(context);await page.setViewportSize({width,height:1000});await page.goto(kind==="login"?"/login":"/forms/public/theme-token");
 const field=kind==="login"?page.getByRole("textbox",{name:/email/i}):page.getByRole("textbox",{name:/Full name/i});const value=kind==="login"?"grace@example.test":"Grace Adeyemi";
 await field.fill(value);await mode(page,"dark");await expect(field).toHaveValue(value);await mode(page,"light");await expect(field).toHaveValue(value);expect(writes).toEqual([]);
});
test("the selected theme and accent continue between public pages and the workspace",async({page,context})=>{
 await detailDesignFixture(context);await context.addInitScript(()=>localStorage.setItem('belivrhq:paper-brand',JSON.stringify({brand:'#a8495a',brandDark:'#d98a97',soft:'#f2dade',softDark:'#33202a'})));
 await page.setViewportSize({width:1440,height:1000});await page.goto('/');await mode(page,'dark');
 await expect(page.locator('main').getByRole('link',{name:'Start for free',exact:true})).toHaveCSS('background-color','rgb(217, 138, 151)');
 await page.goto('/people/members/member-a');await expect(page.locator('[data-detail-header]')).toBeVisible();await expect(page.locator('html')).toHaveClass(/dark/);await expect(page.getByRole('button',{name:'Edit',exact:true})).toHaveCSS('background-color','rgb(217, 138, 151)');
 await page.getByRole('button',{name:'Toggle theme',exact:true}).click();await expect(page.locator('html')).not.toHaveClass(/dark/);await page.goto('/help');await mode(page,'light');
});
