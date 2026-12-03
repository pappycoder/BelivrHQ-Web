import { expect, test } from "@playwright/test";
import { assistantFixture, assistantReply } from "../fixtures/assistant";
import { mockTawkWidget } from "../fixtures/tawk-widget";

test.use({ serviceWorkers: "block" });
for (const width of [390,1440]) for (const dark of [false,true]) test(`unified assistant fits ${width}px ${dark ? "dark" : "light"}`,async({page,context})=>{
  await assistantFixture(context,"ai");
  await context.addInitScript(dark=>{localStorage.setItem("theme",dark?"dark":"light");localStorage.setItem("belivrhq:paper-brand",JSON.stringify({brand:"#7444bf",brandDark:"#bea5ff",soft:"#e9dff8",softDark:"#302044"}));},dark);
  await page.route("**/api/backend/assistant/message",route=>route.fulfill({json:{success:true,data:assistantReply("Use the shared visitor list to find an existing visitor.","ai")}}));
  await page.setViewportSize({width,height:844});
  await page.goto("/home");
  await expect(page.locator("[data-support-launcher] .lucide-bot")).toBeVisible();
  await page.getByRole("button",{name:"Ask BelivrHQ",exact:true}).click();
  const dialog=page.getByRole("dialog",{name:"Ask BelivrHQ",exact:true});
  await expect(dialog.getByText(/sent to OpenAI/)).toBeVisible();
  const input=dialog.getByLabel("Your BelivrHQ question");
  await input.fill("How do I welcome a visitor?");
  await dialog.getByRole("tab",{name:"Guides",exact:true}).click();
  await dialog.getByRole("textbox",{name:"Search assistant guides"}).fill("attendance");
  await expect(dialog.getByRole("link",{name:/Check people in/})).toBeVisible();
  await dialog.getByRole("tab",{name:"Support",exact:true}).click();
  await expect(dialog.getByRole("button",{name:"Open live chat",exact:true})).toHaveCount(0);
  await expect(dialog.getByRole("link",{name:"Email support"})).toHaveAttribute("href","mailto:tickets@churchos.p.tawk.email");
  await dialog.getByRole("tab",{name:"Assistant",exact:true}).click();
  await expect(input).toHaveValue("How do I welcome a visitor?");
  await expect(dialog.getByRole("tab",{name:"Assistant",exact:true})).toHaveCSS("background-color",dark?"rgb(190, 165, 255)":"rgb(116, 68, 191)");
  await dialog.getByRole("button",{name:"Send BelivrHQ question"}).click();
  await expect(dialog.getByText("Use the shared visitor list to find an existing visitor.",{exact:true})).toBeVisible();
  await expect(dialog.getByRole("link",{name:"Member guide"})).toBeVisible();
  const rect=await dialog.boundingBox();expect(rect!.x).toBeGreaterThanOrEqual(0);expect(rect!.x+rect!.width).toBeLessThanOrEqual(width);expect(rect!.y+rect!.height).toBeLessThanOrEqual(844);
  expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
  const send=await dialog.getByRole("button",{name:"Send BelivrHQ question"}).boundingBox();expect(send!.y+send!.height).toBeLessThanOrEqual(844);
  await page.screenshot({path:`/tmp/dec3-assistant-${width}-${dark?"dark":"light"}.png`});
  await dialog.getByRole("tab",{name:"Assistant",exact:true}).focus();await page.keyboard.press("ArrowRight");await expect(dialog.getByRole("tab",{name:"Guides",exact:true})).toBeFocused();
});

test("support handoff keeps administrator and consent gates",async({page,context})=>{
  await assistantFixture(context,"guides","active","church_admin");
  let widgets=0;await context.route("https://embed.tawk.to/**",route=>{widgets++;return route.fulfill({contentType:"application/javascript",body:mockTawkWidget});});
  await page.goto("/support");
  await expect(page.locator("[data-support-launcher]")).toBeHidden();
  await page.getByRole("button",{name:"Ask BelivrHQ",exact:true}).click();
  await page.getByRole("tab",{name:"Support",exact:true}).click();
  await page.getByRole("dialog",{name:"Ask BelivrHQ"}).getByRole("button",{name:"Open live chat",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"Ask BelivrHQ"})).toBeHidden();
  const preferences=page.getByRole("dialog",{name:"Cookie preferences"});await expect(preferences).toBeVisible();expect(widgets).toBe(0);
  await preferences.getByRole("switch",{name:"Support chat"}).check();await preferences.getByRole("button",{name:"Save preferences"}).click();
  await page.getByRole("button",{name:"Ask BelivrHQ",exact:true}).click();
  await page.getByRole("dialog",{name:"Ask BelivrHQ"}).getByRole("button",{name:"Open live chat",exact:true}).click();
  await expect(page.getByRole("dialog",{name:"BelivrHQ support chat"})).toBeVisible();expect(widgets).toBe(1);
});

test("workspace navigation retains the conversation without exposing record IDs",async({page,context})=>{
  await assistantFixture(context);
  await page.route("**/api/backend/assistant/message",route=>route.fulfill({json:{success:true,data:assistantReply("Your saved product guidance.")}}));
  await page.goto("/home");await page.getByRole("button",{name:"Ask BelivrHQ",exact:true}).click();
  await page.getByRole("button",{name:"Explain this page",exact:true}).click();
  await expect(page.getByText("Your saved product guidance.",{exact:true})).toBeVisible();
  await page.getByRole("link",{name:"Open Forms",exact:true}).click();
  await expect(page).toHaveURL(/\/library\/forms$/);
  await page.getByRole("button",{name:"Ask BelivrHQ",exact:true}).click();
  await expect(page.getByText("Your saved product guidance.",{exact:true})).toBeVisible();
});
