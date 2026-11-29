import { expect, test } from "@playwright/test";
import { fixture as intakeFixture } from "../fixtures/intake-register";
import { detailDesignFixture, detailRoutes } from "../fixtures/detail-design";
for (const theme of ["light", "dark"]) for (const width of [390, 1440]) {
  test(`all detail pages match the shared design at ${width}px in ${theme}`, async ({page,context},info)=>{
    test.setTimeout(240000);
    const state=await detailDesignFixture(context);
    await context.addInitScript(theme=>localStorage.setItem("theme",theme),theme);
    await page.setViewportSize({width,height:1000});
    const errors:string[]=[];page.on("pageerror",error=>errors.push(error.message));
    for(const [id,path,title] of detailRoutes){
      await page.goto(path);
      const frame=page.locator("[data-detail-page]");
      await expect(frame.locator("[data-detail-header]")).toBeVisible();
      await expect(frame.getByRole("heading",{level:1})).toHaveText(title);
      await expect(frame.getByRole("heading",{level:1})).toHaveCount(1);
      if (id === 'asset') await expect(frame.getByRole('tab',{name:'Overview',exact:true})).toHaveAttribute('data-state','active');
      expect(await frame.evaluate(el=>el.scrollWidth-el.clientWidth),path).toBeLessThanOrEqual(2);
      const rect=await frame.boundingBox();expect(rect!.x).toBeGreaterThanOrEqual(0);expect(rect!.x+rect!.width).toBeLessThanOrEqual(width);
      const fullWidthSections = frame.locator(':scope > .space-y-4 > [data-register-section-card], :scope > .space-y-6 > [data-register-section-card]');
      for (const section of await fullWidthSections.all()) {
        const box = await section.boundingBox();
        if (box) expect(Math.abs(box.width-rect!.width), `${id}: standalone sections should align with the page edges`).toBeLessThanOrEqual(2);
      }
      const metrics = frame.locator('[data-detail-metrics]').first();
      if (await metrics.count()) {
        const tiles = metrics.locator(':scope > *');
        if (await tiles.count() > 1) {
          const first = await tiles.nth(0).boundingBox();
          const second = await tiles.nth(1).boundingBox();
          expect(Math.abs(first!.y-second!.y), `${id}: summaries should share a row`).toBeLessThan(2);
          expect(second!.x, `${id}: summaries should use the available width`).toBeGreaterThan(first!.x);
        }
      }
      expect(await frame.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe("rgba(0, 0, 0, 0)");
      await expect(frame.locator("[data-detail-header]")).toHaveCSS("backdrop-filter", "blur(26px) saturate(1.65)");
      await page.screenshot({path:info.outputPath(`${id}-${theme}-${width}.png`),fullPage:true,animations:"disabled"});
    }
    expect(errors).toEqual([]);expect(state.writes).toEqual([]);
  });
}

for (const width of [320, 1440]) test(`record sections preserve content and hierarchy at ${width}px`, async ({page,context},info) => {
  const state = await detailDesignFixture(context);
  await page.setViewportSize({width,height:1000});
  await page.goto('/gatherings/attendance/services/service-a');
  await expect(page.getByRole('tab',{name:'Overview',exact:true})).toHaveAttribute('aria-selected','true');
  await expect(page.getByRole('heading',{name:'The schedule',exact:true})).toBeVisible();
  await expect(page.getByText('Repeats',{exact:true})).toBeVisible();
  await page.goto('/operations/assets/asset-a?tab=overview');
  await expect(page.getByRole('heading',{name:'Identification & custody',exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Purchase & valuation',exact:true})).toBeVisible();
  await expect(page.getByText('Purchase price',{exact:true})).toBeVisible();
  await page.screenshot({path:info.outputPath(`asset-overview-light-${width}.png`),fullPage:true,animations:'disabled'});
  await page.getByRole('tab',{name:'Overview',exact:true}).focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('tab',{name:'Timeline',exact:true})).toHaveAttribute('aria-selected','true');
  await page.keyboard.press('ArrowLeft');
  await expect(page.getByRole('tab',{name:'Overview',exact:true})).toHaveAttribute('aria-selected','true');
  await page.goto('/admin/team/staff-a');
  const account = page.locator('[role="tabpanel"][data-state="active"] [data-detail-fields]');
  await expect(account).toBeVisible();
  await expect(account.locator('[data-detail-field]')).toHaveCount(10);
  await expect(account.locator('dt').first()).toHaveText('First Name');
  await page.goto('/admin/locations/branch-a');
  for (const name of ['Contact information','Location','Branch record']) await expect(page.getByRole('heading',{name,exact:true})).toBeVisible();
  await expect(page.getByRole('link',{name:'office@example.test',exact:true})).toHaveAttribute('href','mailto:office@example.test');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  expect(state.writes).toEqual([]);
});

test("detail actions retain confirmations and tab workspaces keep domain content",async({page,context})=>{
 const state=await detailDesignFixture(context);
 await page.goto('/admin/locations/branch-a');await page.getByRole('button',{name:'More record actions',exact:true}).click();await page.getByRole('menuitem',{name:'Archive branch',exact:true}).click();
 await expect(page.getByRole('dialog')).toBeVisible();expect(state.writes).toEqual([]);await page.getByRole('dialog').getByRole('button',{name:'Cancel',exact:true}).click();
 await page.goto('/gatherings/events/event-a');await page.getByRole('tab',{name:'People',exact:true}).click();await expect(page.getByRole('tab',{name:'Registrations',exact:true})).toBeVisible();await expect(page.getByRole('tab',{name:'Preparation',exact:true})).toHaveCount(0);
 await page.goto('/operations/assets/asset-a?tab=overview');await expect(page.getByRole('tab',{name:'Overview',exact:true})).toHaveAttribute('data-state','active');await expect(page.getByText('Purchase price',{exact:true})).toBeVisible();await page.getByRole('tab',{name:'Depreciation',exact:true}).click();await expect(page).toHaveURL(/tab=depreciation/);await expect(page.getByText('Depreciated',{exact:true})).toBeVisible();
 await page.goto('/gatherings/groups/cell/group-a?tab=members');await expect(page.getByRole('tab',{name:'Members',exact:true})).toHaveAttribute('data-state','active');await page.getByRole('tab',{name:'Meeting giving',exact:true}).click();await expect(page.getByRole('heading',{name:'Group giving',exact:true})).toBeVisible();
 expect(state.writes).toEqual([]);
});

for(const theme of ['light','dark']) for(const width of [390,1440]) test(`compact detail readers at ${width}px in ${theme}`,async({page,context},info)=>{
 test.setTimeout(150000);const state=await detailDesignFixture(context);await context.addInitScript(theme=>localStorage.setItem('theme',theme),theme);await page.setViewportSize({width,height:1000});
 const appointmentTitle='Pastoral Care & Counseling Session for Welcome and Membership Follow-up';
 await context.route('**/api/backend/appointments**',route=>route.fulfill({json:{success:true,data:{data:[{id:'appointment-a',title:appointmentTitle,status:'scheduled',scheduledAt:'2026-12-02T09:30:00Z',pastorName:'Pastor Ada',pastorRole:'senior_pastor',personName:'Grace Adeyemi',whoKind:'person',notes:'Follow-up on new member assimilation.',location:'Counseling Room 2'}],meta:{total:1,page:1,totalPages:1}}}}));
 const notice={id:'notice-a',type:'system',title:'Expanded notification',body:'The complete message remains readable in the shared detail dialog.',createdAt:'2026-11-29T09:00:00Z',readAt:'2026-11-29T09:01:00Z'};
 await context.route('**/api/backend/notifications**',route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({json:{success:true,data:path.endsWith('/unread-count')?{count:0}:path.endsWith('/notice-a')?notice:{data:[notice],total:1,unreadCount:0}}});});
 await context.route('**/api/backend/pastoral/members/member-a/scoring',route=>route.fulfill({json:{success:true,data:{risk:{score:20,level:'low',factors:{attendance:20}},engagement:{score:78,factors:{attendance:78}},suggestions:['Make a welcome call.']}}}));
 async function capture(name:string){const dialog=page.locator('[data-detail-dialog]');await expect(dialog).toBeVisible();const box=await dialog.boundingBox();expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);expect(await dialog.evaluate(el=>el.scrollWidth-el.clientWidth)).toBeLessThanOrEqual(1);await page.screenshot({path:info.outputPath(`${name}-${theme}-${width}.png`),animations:'disabled'});await page.keyboard.press('Escape');}
 await page.goto('/connect/appointments');await page.getByRole('button',{name:/Pastoral Care & Counseling/}).click();await capture('appointment');
 await page.goto('/notifications');await page.getByRole('button',{name:'View notification: Expanded notification',exact:true}).click();await capture('notification');
 await page.goto('/library/forms/form-a');await page.getByRole('button',{name:'Row actions',exact:true}).first().click();await page.getByRole('menuitem',{name:'Read answer',exact:true}).click();await capture('submission');
 await page.goto('/library/media');await page.getByRole('button',{name:'Row actions',exact:true}).first().click();await page.getByRole('menuitem',{name:'Open Sunday Guide.pdf',exact:true}).click();await capture('media');
 await page.goto('/people/pastoral/risk');await page.getByRole('button',{name:/Grace Adeyemi/}).first().click();await capture('scoring');
 expect(state.writes).toEqual([]);
});

for(const theme of ['light','dark']) test(`selected primary accent reaches detail actions and tabs in ${theme}`,async({page,context},info)=>{
 await detailDesignFixture(context);await page.setViewportSize({width:1440,height:1000});await context.addInitScript(theme=>{localStorage.setItem('theme',theme);localStorage.setItem('belivrhq:paper-brand',JSON.stringify({brand:'#a8495a',brandDark:'#d98a97',soft:'#f2dade',softDark:'#33202a'}));},theme);
 await page.goto('/gatherings/events/event-a');const action=page.getByRole('link',{name:'Check-in desk',exact:true});const tab=page.getByRole('tab',{name:'Overview',exact:true});
 const expected=theme==='dark'?'rgb(217, 138, 151)':'rgb(168, 73, 90)';await expect.poll(()=>action.evaluate(el=>getComputedStyle(el).backgroundColor)).toBe(expected);expect(await tab.evaluate(el=>getComputedStyle(el).color)).toBe(expected);expect(await tab.evaluate(el=>getComputedStyle(el).borderBottomColor)).toBe(expected);
 await page.screenshot({path:info.outputPath(`accent-${theme}.png`),animations:'disabled'});
});

for(const width of [390,1440]) for(const theme of ['light','dark']) test(`inbox reader at ${width}px in ${theme}`,async({page,context},info)=>{
 await detailDesignFixture(context);await context.addInitScript(theme=>localStorage.setItem('theme',theme),theme);await page.setViewportSize({width,height:1000});
 const message={id:'mail-a',subject:'Welcome conversation',preview:'A note for the team',body:'Thank you for making room for everyone.',senderId:'staff-a',senderName:'Ada Okoro',recipientId:'profile-a',recipientIds:['profile-a'],recipientName:'Grace Admin',createdAt:'2026-11-29T09:00:00Z',readAt:'2026-11-29T09:01:00Z'};
 await context.route('**/api/backend/email**',route=>{const path=new URL(route.request().url()).pathname;return route.fulfill({json:{success:true,data:path.endsWith('/thread')?{data:[message],truncated:false}:path.endsWith('/unread-count')?{count:0}:path.endsWith('/mail-a')?message:{data:[message],total:1,unreadCount:0}}});});
 await page.goto('/connect/inbox');await page.getByRole('button',{name:/Welcome conversation/}).click();await expect(page.locator('[data-detail-reader]')).toContainText(message.body);await page.screenshot({path:info.outputPath(`inbox-${theme}-${width}.png`),animations:'disabled'});
});

for(const width of [390,1440]) for(const theme of ['light','dark']) test(`pending review at ${width}px in ${theme}`,async({page,context},info)=>{
 test.setTimeout(90000);await intakeFixture(context);await context.addInitScript(theme=>localStorage.setItem('theme',theme),theme);await page.setViewportSize({width,height:1000});
 for(const kind of ['members','visitors']){
  await page.goto(`/people/${kind}`);await page.getByRole('tab',{name:/Pending registrations/}).click();
  await page.locator(`[data-list-table="pending-${kind}"]`).getByRole('button',{name:'Row actions',exact:true}).first().click();await page.getByRole('menuitem',{name:'View',exact:true}).click();
  await expect(page.getByRole('dialog',{name:'Review registration',exact:true})).toBeVisible();await page.screenshot({path:info.outputPath(`pending-${kind}-${theme}-${width}.png`),animations:'disabled'});
  await page.keyboard.press('Escape');
 }
});

test('read-only branch details expose no mutation actions',async({page,context})=>{
 await detailDesignFixture(context);await context.route('**/api/backend/profiles/me',route=>route.fulfill({json:{success:true,data:{profileId:'profile-a',churchId:'church-a',branchId:'branch-a',firstName:'Read',lastName:'Only',role:['secretary'],status:'active',isAdminHq:false,permissions:['branches:read','branches:directory:read'],planFeatures:[]}}}));
 await page.goto('/admin/locations/branch-a');await expect(page.getByRole('heading',{name:'Victoria Island Branch',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Edit branch',exact:true})).toHaveCount(0);await expect(page.getByRole('button',{name:'More record actions',exact:true})).toHaveCount(0);
});

test('finance-only cell details do not request restricted roster data',async({page,context})=>{
 await detailDesignFixture(context);const requests:string[]=[];context.on('request',request=>{if(request.url().includes('/api/backend/'))requests.push(new URL(request.url()).pathname);});
 await context.route('**/api/backend/profiles/me',route=>route.fulfill({json:{success:true,data:{profileId:'profile-a',churchId:'church-a',branchId:'branch-a',firstName:'Finance',lastName:'Viewer',role:['treasurer'],status:'active',isAdminHq:false,permissions:['cell_groups:read','cell_groups:giving:read'],planFeatures:['groups','giving']}}}));
 await page.goto('/gatherings/groups/cell/group-a?tab=giving');await expect(page.getByRole('heading',{name:'Group giving',exact:true})).toBeVisible();await expect(page.getByText('No meeting giving recorded',{exact:true})).toBeVisible();expect(requests.some(path=>/\/group-a\/(members|attendance)/.test(path))).toBe(false);
 await page.getByRole('tab',{name:'Members',exact:true}).click();await expect(page.getByText('Member roster access required',{exact:true})).toBeVisible();
});

for(const width of [390,1440]) for(const theme of ['light','dark']) test(`permission switches and draft bar at ${width}px in ${theme}`,async({page,context},info)=>{
 const state=await detailDesignFixture(context);await context.addInitScript(theme=>localStorage.setItem('theme',theme),theme);await page.setViewportSize({width,height:1000});
 await page.goto('/admin/permissions/secretary');await expect(page.getByRole('switch',{name:'members:all:read',exact:true})).toBeDisabled();const update=page.getByRole('switch',{name:'members:all:update',exact:true});await update.click();await expect(update).toBeChecked();
 const bar=page.locator('[data-workspace-bottom-actions]');await expect(bar.getByRole('button',{name:'Save permissions',exact:true})).toBeVisible();await page.screenshot({path:info.outputPath(`permission-draft-${theme}-${width}.png`),animations:'disabled'});
 await bar.getByRole('button',{name:'Discard',exact:true}).click();await expect(page.getByRole('alertdialog',{name:'Discard unsaved changes?',exact:true})).toBeVisible();await page.getByRole('button',{name:'Keep editing',exact:true}).click();await expect(update).toBeChecked();expect(state.writes).toEqual([]);
});

test('sermon bookmark errors remain recoverable from the detail header',async({page,context})=>{
 await detailDesignFixture(context);let saved=false,attempts=0;const errors:string[]=[];page.on('pageerror',error=>errors.push(error.message));
 await context.route('**/api/backend/sermons/sermon-a/bookmark',route=>{
  if(route.request().method()==='GET')return route.fulfill({json:{success:true,data:{bookmarked:saved}}});
  attempts++;if(attempts===1)return route.fulfill({status:503,json:{success:false,error:{message:'Bookmark temporarily unavailable'}}});saved=true;return route.fulfill({json:{success:true,data:{bookmarked:true}}});
 });
 await page.goto('/library/sermons/sermon-a');await page.getByRole('button',{name:'Save',exact:true}).click();await expect.poll(()=>attempts).toBe(1);await expect(page.getByRole('button',{name:'Save',exact:true})).toBeEnabled();await page.getByRole('button',{name:'Save',exact:true}).click();await expect(page.getByRole('button',{name:'Saved',exact:true})).toBeVisible();expect(attempts).toBe(2);expect(errors).toEqual([]);
});
