import { test, expect, type Locator } from '@playwright/test';
import { subscriptionFixture } from '../fixtures/subscription';

async function toggleWithKeyboard(details: Locator) {
  const trigger = details.locator('summary');
  await expect(trigger).toHaveCSS('list-style-type','none');
  await expect(details).toHaveCSS('border-radius','16px');
  await trigger.focus();
  await trigger.press('Enter');
  await expect(details).toHaveAttribute('open','');
  await expect(details.locator('.glass-disclosure-body')).toBeVisible();
  await trigger.press('Space');
  await expect(details).not.toHaveAttribute('open','');
  await expect(details.locator('.glass-disclosure-body')).not.toBeVisible();
  await expect(details.locator('.glass-disclosure-body')).toHaveCount(1);
}
for (const width of [320,1440]) for (const theme of ['light','dark']) {
  test.describe(`${width}px ${theme}`,()=>{
    test.use({viewport:{width,height:1000},reducedMotion:'reduce'});
    test.beforeEach(async({context})=>{
      await context.addInitScript(theme=>localStorage.setItem('theme',theme),theme);
    });
    test('registration terms retain native keyboard behavior and mounted content',async({page,context},info)=>{
      const state=await subscriptionFixture(context);
      await page.goto('/subscription');
      const details=page.locator('details.glass-disclosure').filter({hasText:'Payment and refund terms'});
      await expect(details).toBeVisible();
      await toggleWithKeyboard(details);
      await details.screenshot({path:info.outputPath(`glass-row-closed-${width}-${theme}.png`)});
      await details.locator('summary').click();
      await details.screenshot({path:info.outputPath(`glass-row-open-${width}-${theme}.png`)});
      await expect(details).toContainText('Automatic renewal can be cancelled');
      expect(state.checkouts).toEqual([]);
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await details.scrollIntoViewIfNeeded();
      await page.screenshot({path:info.outputPath('registration-terms.png')});
    });
    test('plan details, progressive headers and payment history share Glass row',async({page,context},info)=>{
      await subscriptionFixture(context,true);
      await page.goto('/subscription');
      const detail=page.locator('details.glass-disclosure').filter({hasText:'Plan details'}).first();
      await toggleWithKeyboard(detail);
      await page.getByRole('button',{name:'Choose Community',exact:true}).click();
      const billing=page.getByRole('button',{name:'Billing options',exact:true});
      await expect(billing).toHaveClass(/glass-disclosure-trigger/);
      await expect(billing).toHaveAttribute('aria-expanded','true');
      await expect(billing).toBeFocused();
      await page.getByRole('button',{name:'Review payment',exact:true}).click();
      const history=page.locator('details[aria-label="Subscription payment history"]');
      await toggleWithKeyboard(history);
      await history.locator('summary').click();
      await expect(page.getByText('₦10,000',{exact:true})).toBeVisible();
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
      await history.scrollIntoViewIfNeeded();
      await page.screenshot({path:info.outputPath('billing-history.png')});
    });
    if(width===320) test('help and legal contents use the shared disclosure',async({page,context})=>{
      await subscriptionFixture(context);
      await page.goto('/help/set-up-your-church');
      for(const title of ['Browse help topics','On this page']) await toggleWithKeyboard(page.locator('details.glass-disclosure').filter({has:page.getByText(title,{exact:true})}));
      await page.goto('/privacy-policy');
      await toggleWithKeyboard(page.locator('details.glass-disclosure').filter({has:page.getByText('On this page',{exact:true})}));
      expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth)).toBe(true);
    });
  });
}
test('native help and FAQ disclosures remain usable without JavaScript',async({browser})=>{
  const context=await browser.newContext({javaScriptEnabled:false,viewport:{width:320,height:900}});
  const page=await context.newPage();
  await page.goto('/privacy-policy');
  await toggleWithKeyboard(page.locator('details.glass-disclosure').filter({hasText:'On this page'}));
  // Navigate first, then focus the actual FAQ control. The old #faq fragment
  // does not name a section on the landing page.
  await page.goto('/', {waitUntil:'domcontentloaded'});
  await expect(page.getByRole('heading',{level:1})).toBeVisible();
  await expect(page.locator('[data-home-preloader]')).toBeHidden();
  const faq=page.locator('#questions details.glass-disclosure').first();
  const summary=faq.locator('summary');
  const body=faq.locator('.glass-disclosure-body');
  await expect(faq).toBeVisible();
  await summary.focus();
  await expect(summary).toBeFocused();
  // Exercise the native no-JS keyboard contract on both documents.
  await summary.press('Enter');
  await expect(faq).not.toHaveAttribute('open','');
  await expect(body).not.toBeVisible();
  await summary.press('Space');
  await expect(faq).toHaveAttribute('open','');
  await expect(body).toBeVisible();
  // Retain real pointer coverage without WebKit's stalled no-JS RAF wait.
  // Hit-test the visible, focused native summary before sending mouse input.
  const box=await summary.boundingBox();
  expect(box).not.toBeNull();
  const point={x:box!.x+box!.width/2,y:box!.y+box!.height/2};
  expect(await summary.evaluate((el,point)=>el.contains(document.elementFromPoint(point.x,point.y)),point)).toBe(true);
  await page.mouse.click(point.x,point.y);
  await expect(faq).not.toHaveAttribute('open','');
  await expect(body).not.toBeVisible();
  await expect(body).toHaveCount(1);
  await context.close();
});
