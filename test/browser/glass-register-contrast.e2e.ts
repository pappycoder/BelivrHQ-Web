import { expect, test } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";
for (const theme of ["light", "dark"]) test(`glass register selection keeps opaque primary foregrounds in ${theme}`,async({page,context},info)=>{
 await registerVisualSession(context);await context.addInitScript(theme=>localStorage.setItem("theme",theme),theme);await page.setViewportSize({width:1440,height:1000});
 await page.goto("/people/families",{waitUntil:"domcontentloaded"});
 const primary=page.getByRole("button",{name:"New household",exact:true});await expect(primary).toBeVisible();const ink=await primary.evaluate(el=>getComputedStyle(el).color);expect(ink).toMatch(/^rgb\(/);
 const boxes=page.locator('[data-unified-register]').getByRole("checkbox");await boxes.first().check();
 for(const box of await boxes.all())await expect(box).toHaveCSS("color",ink);
 await page.getByRole("button",{name:"Clear selection",exact:true}).click();
 await expect(page.getByRole("button",{name:"Archived",exact:true})).toHaveCSS("background-color",theme==="dark"?"rgba(12, 16, 22, 0.42)":"rgba(255, 255, 255, 0.28)");
 await page.getByRole("button",{name:/^Columns/}).click();await expect(page.locator('.register-column-count')).toHaveCSS("color",ink);
 await page.screenshot({path:info.outputPath(`glass-selection-${theme}-1440.png`),animations:"disabled"});
});
