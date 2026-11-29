import { expect, test, type Locator } from "@playwright/test";
import { detailDesignFixture } from "../fixtures/detail-design";

async function frosted(surface: Locator, theme: string) {
  await expect(surface).toBeVisible();
  await expect(surface).toHaveCSS("background-color", theme === "dark" ? "rgba(29, 33, 39, 0.72)" : "rgba(255, 255, 255, 0.72)");
  await expect(surface).toHaveCSS("backdrop-filter", "blur(26px) saturate(1.65)");
  expect(await surface.evaluate(el => getComputedStyle(el).boxShadow)).not.toBe("none");
  await expect(surface).toHaveCSS("background-image",/linear-gradient/);
}

for (const width of [390, 1440]) for (const theme of ["light", "dark"]) {
  test(`glass toast, validation, discard, controls and tooltip at ${width}px in ${theme}`, async ({page, context}, info) => {
    const state = await detailDesignFixture(context);
    await page.emulateMedia({reducedMotion:"reduce"});
    await context.addInitScript(theme=>localStorage.setItem("theme",theme),theme);
    await page.setViewportSize({width,height:1000});
    await page.goto("/people/families");
    await page.getByRole("button", {name:"New household",exact:true}).click();
    const modal = page.locator('[data-paper-form="modal"]');
    await frosted(modal,theme);
    const submit = modal.getByRole("button",{name:"Add Family",exact:true});
    await submit.click();
    const toast = page.locator('[data-sonner-toast][data-type="error"]');
    await expect(toast).toHaveAttribute("data-mounted","true");
    await toast.hover({timeout:5000});
    await frosted(toast,theme);
    await expect(toast).toContainText(/required/i);
    const field = modal.getByLabel("Family Name",{exact:false});
    await expect(field).toHaveAttribute("aria-invalid","true");
    expect(await field.evaluate(el=>getComputedStyle(el).borderColor)).not.toBe(await modal.evaluate(el=>getComputedStyle(el).borderColor));
    const rect = await toast.boundingBox();expect(rect!.x).toBeGreaterThanOrEqual(0);expect(rect!.x+rect!.width).toBeLessThanOrEqual(width);
    await page.screenshot({path:info.outputPath(`glass-toast-${theme}-${width}.png`),animations:"disabled"});
    await toast.locator("[data-close-button]").click();await expect(toast).toHaveCount(0);
    await submit.click();await expect(toast).toBeVisible();await expect(toast).toHaveCount(0,{timeout:4500});
    await field.fill("Unsaved household");
    await modal.getByRole("button",{name:"Close",exact:true}).click();
    const discard = page.locator("[data-paper-discard]");
    await frosted(discard,theme);
    await page.screenshot({path:info.outputPath(`glass-discard-${theme}-${width}.png`),animations:"disabled"});
    await discard.getByRole("button",{name:"Keep editing",exact:true}).click();
    await expect(field).toHaveValue("Unsaved household");
    await modal.getByRole("button",{name:"Close",exact:true}).click();
    await discard.getByRole("button",{name:"Discard & close",exact:true}).click();
    await expect(modal).toHaveCount(0);
    if(width>768){
      await page.getByRole("button",{name:"Toggle theme",exact:true}).hover();
      await frosted(page.locator('[data-slot="tooltip-content"]'),theme);
      await page.screenshot({path:info.outputPath(`glass-tooltip-${theme}-${width}.png`),animations:"disabled"});
    } else {
      await expect(page.locator("[data-mobile-nav]")).toHaveCSS("backdrop-filter","blur(26px) saturate(1.65)");
    }
    expect(state.writes).toEqual([]);
  });
}

test("glass respects reduced transparency and print media",async({page,context})=>{
  await detailDesignFixture(context);await page.goto("/people/members/member-a");
  const header=page.locator("[data-detail-header]");
  await expect(header).toHaveCSS("backdrop-filter","blur(26px) saturate(1.65)");
  const cdp=await context.newCDPSession(page);
  await cdp.send("Emulation.setEmulatedMedia",{features:[{name:"prefers-reduced-transparency",value:"reduce"}]});
  await expect(header).toHaveCSS("backdrop-filter","none");
  await expect(page.locator("[data-paper-root]")).toHaveCSS("background-image","none");
  await cdp.send("Emulation.setEmulatedMedia",{features:[]});
  await page.emulateMedia({media:"print"});
  await expect(header).toHaveCSS("backdrop-filter","none");
  await expect(header).toHaveCSS("background-color","rgb(255, 255, 255)");
});
