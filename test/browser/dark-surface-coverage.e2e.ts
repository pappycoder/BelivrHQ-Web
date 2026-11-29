import { test, expect, type Page } from "@playwright/test";
import { readdirSync } from "node:fs";
import path from "node:path";
import { detailDesignFixture } from "../fixtures/detail-design";

test.describe.configure({ mode: "parallel" });
test.use({ trace: "off" });

const theme = process.env.SURFACE_THEME === "light" ? "light" : "dark";
const root = path.join(process.cwd(), "src/app/(paper)");
function pages(directory: string): string[] { return readdirSync(directory, { withFileTypes: true }).flatMap(entry => entry.isDirectory() ? pages(path.join(directory, entry.name)) : entry.name === "page.tsx" ? [path.join(directory, entry.name)] : []); }
const ids: Record<string, string> = { branchId: "branch-a", roleName: "secretary", profileId: "staff-a", serviceId: "service-a", eventId: "event-a", deptId: "department-a", groupId: "group-a", formId: "form-a", sermonId: "sermon-a", assetId: "asset-a", familyId: "family-a", memberId: "member-a", visitorId: "record-a" };
const routes = pages(root).map(file => "/" + path.relative(root, file).replace(/\/page\.tsx$/, "").replace(/\[([^\]]+)\]/g, (_, key: string) => ids[key])).sort();
async function checkSurfaces(page: Page) {
  if (theme === "dark") await expect(page.locator("html")).toHaveClass(/dark/);
  else await expect(page.locator("html")).not.toHaveClass(/dark/);
  const root = await page.locator("[data-paper-root]").count() ? page.locator("[data-paper-root]").first() : page.locator("body");
  await expect(root).toBeVisible();
  await expect(root).toHaveCSS("background-image", /radial-gradient/);
  await expect.poll(() => root.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(theme === "dark" ? "rgb(18, 18, 18)" : "rgb(255, 255, 255)");
  const violations = await page.evaluate(theme => {
    const issues: string[] = [];
    const canvas = document.createElement("canvas"); canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d", { willReadFrequently: true })!;
    const colors = new Map<string, number[]>();
    function rgba(color: string) {
      if (!colors.has(color)) {
        context.clearRect(0, 0, 1, 1); context.fillStyle = color; context.fillRect(0, 0, 1, 1);
        const [r, g, b, a] = context.getImageData(0, 0, 1, 1).data;
        colors.set(color, [r, g, b, a / 255]);
      }
      return colors.get(color)!;
    }
    for (const el of document.querySelectorAll("body *")) {
      if (!(el instanceof HTMLElement) || el.closest("nextjs-portal,.recharts-wrapper,[data-chart]")) continue;
      const rect = el.getBoundingClientRect();
      if (rect.width * rect.height < 800 || !el.getClientRects().length || getComputedStyle(el).visibility === "hidden") continue;
      const style = getComputedStyle(el);
      const rgb = rgba(style.backgroundColor);
      const [r, g, b, alpha = 1] = rgb;
      if (theme === "dark" && alpha > .2 && r > g + 5 && g > b + 4 && ((r < 190) || (r > 220 && g > 200 && r - b > 8))) issues.push(`${el.tagName}.${String(el.className).slice(0, 80)}: ${style.backgroundColor}`);
      if (!el.closest("[data-detail-embedded-form]") && el.matches('[data-detail-header],[data-register-page],[data-paper-form],[data-slot="popover-content"],[data-slot="select-content"],[data-slot="dropdown-menu-content"],[data-sonner-toast].app-toast')) {
        if (alpha >= 1 || alpha <= .2) issues.push(`Expected translucent material: ${el.tagName}: ${style.backgroundColor}`);
        if (!style.backdropFilter.includes("blur")) issues.push(`Missing glass blur: ${el.tagName}: ${style.backdropFilter}`);
      }
      for (const pseudo of ["::before", "::after"]) {
        const p = getComputedStyle(el, pseudo);
        if (p.content !== "none" && p.display !== "none" && /fractalNoise|turbulence/i.test(p.backgroundImage)) issues.push(`Texture on ${el.tagName}${pseudo}`);
      }
    }
    return issues;
  }, theme);
  expect(violations).toEqual([]);
  const grain = page.locator(".grain-overlay");
  if (await grain.count()) expect(await grain.evaluate(el => getComputedStyle(el, "::before").content)).toBe("none");
}
async function checkPortal(page: Page, selector: string) {
  const portal = page.locator(selector).last();
  await expect(portal).toBeVisible();
  await expect(portal).toHaveCSS("background-color", theme === "dark" ? "rgba(29, 33, 39, 0.72)" : "rgba(255, 255, 255, 0.72)");
  await expect(portal).toHaveCSS("backdrop-filter", "blur(26px) saturate(1.65)");
  await expect(portal).toHaveCSS("background-image", /linear-gradient/);
}
for (const width of [390, 1440]) {
  for (let offset = 0; offset < routes.length; offset += 22) test(`${theme}: all workspace page surfaces are neutral and texture-free at ${width}px, routes ${offset + 1}–${Math.min(offset + 22, routes.length)}`, async ({ page, context }, info) => {
    test.setTimeout(360000);
    const state = await detailDesignFixture(context);
    await page.emulateMedia({reducedMotion:"reduce"});
    page.on("dialog",dialog=>void dialog.accept());
    await context.route("**/api/backend/church/integrations", route => route.fulfill({json:{success:true,data:{providers:[{id:"resend",label:"Resend",channels:["email"],fields:[],help:"Email delivery"}],accounts:[],channels:[]}}}));
    await context.route("**/api/backend/giving/dashboard**", route => new URL(route.request().url()).pathname.endsWith("/dashboard") ? route.fulfill({json:{success:true,data:{monthTotal:25000,monthCount:1,allTimeTotal:25000,count:1,trend:[{date:"2026-11-29",total:25000}]}}}) : route.fallback());
    await context.route("**/api/backend/analytics/**", route => {
      const kind = new URL(route.request().url()).pathname.split("/").at(-1);
      const data = kind === "dashboard" ? {totalMembers:1,activeMembers:1,newMembers:1,totalBranches:1,totalAttendance:1,totalGiving:25000,atRiskCount:0,upcomingEvents:1,pendingSubmissions:1,engagementDistribution:{active:1}} : kind === "giving" ? {total:25000,count:1,average:25000,byCategory:[],byBranch:[],byType:[],byStatus:{success:1},topDonors:[],recurring:{active:0,totalMonthlyAmount:0,totalScheduled:0},trend:[]} : kind === "members" ? {total:1,byStatus:{active:1},byGender:{female:1},byAgeGroup:{adult:1},growth:[]} : {total:1,members:1,visitors:0,bySource:{manual:1},byBranch:[],byService:[],firstTimeVisitors:0,returningVisitors:0,trend:[]};
      return route.fulfill({json:{success:true,data}});
    });
    await context.route("**/api/backend/billing/subscription**", route => route.fulfill({json:{success:true,data:{baseCurrency:"USD",gatewayCurrencies:{},catalog:[{id:"essentials",name:"Essentials",monthly:29,annual:290,limits:{members:100,staff:10,locations:1}}],limits:{members:100,staff:10,locations:1},features:[],usage:{members:1,staff:1,locations:1,pendingInvitations:0},payments:[],subscription:{plan:"essentials",cycle:"monthly",paid_until:"2027-01-01"},active:true,gateways:[],latestPayment:null}}}));
    await context.route("**/api/backend/reports/**", route => {
      const kind = new URL(route.request().url()).pathname.split("/").at(-1);
      const data = kind === "financial" ? {grandTotal:25000,transactionCount:1,averageAmount:25000,byCategory:[{name:"Offering",total:25000,count:1}],monthlyTrend:[{month:"2026-11",total:25000}]} : kind === "members" ? {totalMembers:1,newMembersInPeriod:1,activeMembers:1,byStatus:[{status:"active",count:1}],byGender:[{gender:"female",count:1}],monthlyGrowth:[{month:"2026-11",total:1}]} : {totalAttendance:1,serviceCount:1,averagePerService:1,byService:[{name:"Sunday",total:1,serviceCount:1,average:1}],monthlyTrend:[{month:"2026-11",total:1}]};
      return route.fulfill({json:{success:true,data}});
    });
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await page.setViewportSize({ width, height: 1000 });
    const checked: { route: string; heading: string }[] = [];
    for (const route of routes.slice(offset, offset + 22)) await test.step(route, async () => {
      await page.goto(route,{waitUntil:"domcontentloaded"});
      await expect(page.locator("main").first()).toBeVisible();
      await expect(page.locator("main").first()).not.toBeEmpty();
      if (route === "/people/visitors/follow-up") await page.getByRole("button", {name:"List view",exact:true}).click();
      const eventPicker = page.locator("[data-event-picker-control]");
      if (await eventPicker.count()) await eventPicker.first().selectOption("event-a");
      if (route === "/library/forms/submissions") {
        await page.getByRole("combobox", {name:"Form picker"}).click();
        await page.getByRole("option", {name:"Volunteer Signup"}).click();
        await expect(page.locator("[data-unified-register] table")).toBeVisible();
      }
      await checkSurfaces(page);
      if (route === "/insights/reports") {
        const report = page.locator("[data-report-page-preview] article");
        await expect(report).toBeVisible();
        expect(await report.evaluate(el => getComputedStyle(el).backgroundColor)).toBe(theme === "dark" ? "rgb(28, 28, 28)" : "rgb(255, 255, 255)");
        await page.emulateMedia({ media: "print" });
        expect(await report.evaluate(el => getComputedStyle(el).backgroundColor)).toBe("rgb(255, 255, 255)");
        await page.emulateMedia({ media: "screen" });
      }
      checked.push({ route, heading: (await page.locator("h1").allTextContents()).join(" · ") });
      if (["/insights/reports", "/settings/security", "/settings/appearance", "/people/members/new", "/gatherings/events/event-a/edit"].includes(route)) await page.screenshot({ path: info.outputPath(`${route.replaceAll("/", "-")}-${width}.png`), fullPage: true, animations: "disabled" });
    });
    await info.attach("checked-pages", { body: JSON.stringify(checked, null, 2), contentType: "application/json" });
    expect(state.writes).toEqual([]);
  });
  test(`${theme}: modal, edit form, dropdown, menu and date popover are neutral at ${width}px`, async ({ page, context }, info) => {
    const state = await detailDesignFixture(context);
    await page.emulateMedia({reducedMotion:"reduce"});
    page.on("dialog",dialog=>void dialog.accept());
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await page.setViewportSize({ width, height: 1000 });
    await page.goto("/people/visitors");
    await page.getByRole("button", { name: "Add a guest", exact: true }).click();
    const modal = page.locator('[data-paper-form="modal"]');
    await expect(modal).toBeVisible(); await checkPortal(page, '[data-paper-form="modal"]'); await checkSurfaces(page);
    await modal.getByRole("combobox", { name: /Gender/ }).click();
    await checkPortal(page, '[data-slot="select-content"]'); await checkSurfaces(page);
    await page.screenshot({ path: info.outputPath(`form-dropdown-${theme}-${width}.png`), animations: "disabled" });
    await page.keyboard.press("Escape"); await page.keyboard.press("Escape");
    await page.goto("/people/visitors/record-a");
    await page.getByRole("button", { name: "Edit", exact: true }).click();
    await checkPortal(page, '[data-paper-form="modal"]'); await checkSurfaces(page);
    await page.screenshot({ path: info.outputPath(`edit-modal-${theme}-${width}.png`), animations: "disabled" });
    await page.keyboard.press("Escape");
    await page.goto("/giving/donations");
    await page.getByRole("button", { name: "Date range", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Filter giving dates" })).toBeVisible(); await checkPortal(page, '[data-slot="popover-content"]'); await checkSurfaces(page);
    await page.screenshot({ path: info.outputPath(`date-popover-${theme}-${width}.png`), animations: "disabled" });
    await page.keyboard.press("Escape");
    await page.getByRole("button", { name: /Giving actions for gift of/ }).click();
    await expect(page.getByRole("menu")).toBeVisible(); await checkPortal(page, '[data-slot="dropdown-menu-content"]'); await checkSurfaces(page);
    await page.screenshot({ path: info.outputPath(`action-menu-${theme}-${width}.png`), animations: "disabled" });
    expect(state.writes).toEqual([]);
  });
  test(`${theme}: public forms, help and document surfaces are neutral at ${width}px`, async ({ page, context }, info) => {
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await context.route("https://**", route => route.abort());
    await context.route("**/api/backend/**", route => {
      if (route.request().method() !== "GET") return route.abort();
      const path = new URL(route.request().url()).pathname;
      const data = path.endsWith("/meta") ? { churchName: "Grace Community Church", branchName: "Central", title: "Registration", fields: [{id:"name",key:"name",label:"Name",type:"text",required:true}] } : {};
      return route.fulfill({json:{success:true,data}});
    });
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ["/forms/public/theme-check", "/register/public/theme-check", "/docs", "/help", "/help/contact-support", "/help/set-up-your-church", "/terms-and-conditions", "/payment/complete", "/offline"]) {
      await page.goto(route,{waitUntil:"domcontentloaded"}); await expect(page.locator("main").first()).toBeVisible(); await checkSurfaces(page);
      if (route.includes("/public/")) await page.screenshot({path:info.outputPath(`${route.replaceAll("/","-")}-${width}.png`),fullPage:true,animations:"disabled"});
    }
  });
  test(`${theme}: authentication surfaces are neutral at ${width}px`, async ({ page, context }, info) => {
    await context.addInitScript(theme => localStorage.setItem("theme", theme), theme);
    await context.route("https://**", route => route.abort());
    await page.setViewportSize({ width, height: 1000 });
    for (const route of ["/login", "/register", "/forgot-password", "/reset-password", "/accept-invitation", "/subscription"]) {
      await page.goto(route,{waitUntil:"domcontentloaded"}); await expect(page.locator("[data-auth-shell]")).toBeVisible(); await checkSurfaces(page);
    }
    await page.goto("/login");
    await page.screenshot({ path: info.outputPath(`authentication-${theme}-${width}.png`), fullPage: true, animations: "disabled" });
  });
}
