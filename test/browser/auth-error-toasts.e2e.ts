import { selectSubscriptionOption } from "./subscription-select";
import {expect,test,type Page} from '@playwright/test';
import {mockBotChallenges,verifyBotForm} from '../fixtures/bot-protection';

const password='LayoutOnlyPassword!2026';
const errorToast=(page:Page)=>page.locator('[data-sonner-toast][data-type="error"]');
async function checkError(page:Page,message:RegExp,auto=false){
 const toast=errorToast(page);
 await expect(toast).toHaveCount(1);await expect(toast).toContainText(message);
 await expect(toast).toHaveClass(/app-toast/);await expect(toast.locator('[data-close-button]')).toBeVisible();
 const box=await toast.boundingBox();const width=page.viewportSize()!.width;
 expect(box!.x).toBeGreaterThanOrEqual(0);expect(box!.x+box!.width).toBeLessThanOrEqual(width);
 if(auto){
  await page.mouse.move(2,page.viewportSize()!.height-2);
  // Sonner starts dismissal at three seconds, then completes its exit animation.
  await page.waitForTimeout(1800);await expect(toast).toBeVisible();
  await expect(toast).toHaveCount(0,{timeout:2400});
 }else{await toast.locator('[data-close-button]').click();await expect(toast).toHaveCount(0);}
}
async function account(page:Page){
 await page.getByLabel('First Name',{exact:true}).fill('Layout');await page.getByLabel('Last Name',{exact:true}).fill('Preview');
 await page.getByLabel('Email Address',{exact:true}).fill('layout@example.test');
 await page.getByLabel('Password',{exact:true}).fill(password);await page.getByLabel('Confirm Password',{exact:true}).fill(password);
}
async function church(page:Page){await page.getByLabel('Church Name',{exact:true}).fill('Layout Preview Church');await page.getByRole('button',{name:'Continue',exact:true}).click();await expect(page.getByLabel('First Name',{exact:true})).toBeVisible();}

for(const width of [390,1440])for(const theme of ['light','dark'])test.describe(`${width}px ${theme}`,()=>{
 test.use({viewport:{width,height:900},reducedMotion:'reduce'});
 test.beforeEach(async({context})=>{
  await context.route('**/*',route=>new URL(route.request().url()).hostname==='127.0.0.1'?route.continue():route.abort());
  await context.addInitScript(theme=>{
   localStorage.setItem('theme',theme);
   localStorage.setItem('belivrhq-cookie-preferences',JSON.stringify({version:1,savedAt:Date.now(),support:false,diagnostics:false}));
  },theme);
  await context.route('**/api/session',r=>r.fulfill({json:{hasSession:false}}));
  // Every authentication write stays in the browser fixture; no account, email,
  // actual CAPTCHA service or password-reset backend is contacted by these tests.
  await context.route('**/api/backend/auth/**',r=>r.fulfill({status:503,json:{success:false,error:{message:'Temporarily unavailable. Please retry.'}}}));
  await context.route('**/api/backend/pricing/subscriptions?*',r=>{
   if(new URL(r.request().url()).searchParams.get('currency')!=='USD')return r.fulfill({status:503,json:{success:false,error:{message:'Conversion unavailable'}}});
   return r.fulfill({json:{success:true,data:{currency:'USD',rateUpdatedAt:null,plans:[{id:'essentials',monthly:5,annual:57},{id:'community',monthly:10,annual:114},{id:'network',monthly:20,annual:228}]}}});
  });
  await mockBotChallenges(context);
 });
 test('login required/email/server/network errors are dismissible three-second toasts',async({page})=>{
  await page.goto('/login');await verifyBotForm(page);
  await page.getByRole('button',{name:'Sign In',exact:true}).click();await checkError(page,/fields marked/,true);
  await expect(page.getByLabel('Email Address',{exact:true})).toHaveAttribute('aria-invalid','true');
  await page.getByLabel('Email Address',{exact:true}).fill('not-an-email');await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign In',exact:true}).click();await checkError(page,/@|email/i);
  await page.getByLabel('Email Address',{exact:true}).fill('layout@example.test');
  await page.getByRole('button',{name:'Sign In',exact:true}).click();await checkError(page,/Sign in failed/,true);
  await expect(page.getByLabel('Email Address',{exact:true})).toHaveValue('layout@example.test');
  await page.route('**/api/backend/auth/login',r=>r.abort('failed'));await verifyBotForm(page);
  await page.getByRole('button',{name:'Sign In',exact:true}).click();await checkError(page,/Network error/);
 });
 test('all registration steps use toasts and preserve failed submissions',async({page})=>{
  await page.goto('/register');await page.getByRole('button',{name:'Continue',exact:true}).click();await checkError(page,/fields marked/,true);
  await church(page);await page.getByRole('button',{name:'Continue',exact:true}).click();await checkError(page,/fields marked|first and last/);
  await account(page);await page.getByLabel('Email Address',{exact:true}).fill('not-an-email');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await checkError(page,/@|email/i);
  await page.getByLabel('Email Address',{exact:true}).fill('layout@example.test');await page.getByLabel('Password',{exact:true}).fill('short');await page.getByLabel('Confirm Password',{exact:true}).fill('short');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await checkError(page,/8 characters|8 character|lengthen|at least 8/i);
  await page.getByLabel('Password',{exact:true}).fill(password);await page.getByLabel('Confirm Password',{exact:true}).fill('DifferentPassword!2026');
  await page.getByRole('button',{name:'Continue',exact:true}).click();await checkError(page,/Passwords do not match/,true);
  await expect(page.getByLabel('Confirm Password',{exact:true})).toHaveAttribute('aria-invalid','true');
  await expect(page.locator('form [role="alert"]')).toHaveCount(0);
  await page.getByLabel('Confirm Password',{exact:true}).fill(password);await page.getByRole('button',{name:'Continue',exact:true}).click();
  await selectSubscriptionOption(page, "Subscription currency", "NGN");await checkError(page,/Currency conversion is unavailable/,true);
  await page.getByRole('button',{name:'Retry',exact:true}).click();await checkError(page,/Currency conversion is unavailable/);
  await selectSubscriptionOption(page, "Subscription currency", "USD");
  await page.getByRole('button',{name:'Continue',exact:true}).click();await verifyBotForm(page);
  await page.getByRole('button',{name:'Continue to card verification',exact:true}).click();await checkError(page,/fields marked/,true);
  // This local fixture has no legal acceptance or registration endpoint behind it.
  await page.getByRole('checkbox',{name:/I am at least 18/}).check();
  await page.getByRole('button',{name:'Continue to card verification',exact:true}).click();await checkError(page,/unavailable/i,true);
  await expect(page.getByText('Layout Preview Church',{exact:true})).toBeVisible();
  await expect(page.getByRole('heading',{name:'Review your details',exact:true})).toBeVisible();
 });
 test('forgot-password validation and service failures use the same toast',async({page})=>{
  await page.goto('/forgot-password');await verifyBotForm(page);
  await page.getByRole('button',{name:'Send reset link',exact:true}).click();await checkError(page,/fields marked/,true);
  await page.getByLabel('Email Address',{exact:true}).fill('invalid');await page.getByRole('button',{name:'Send reset link',exact:true}).click();await checkError(page,/@|email/i);
  await page.getByLabel('Email Address',{exact:true}).fill('layout@example.test');await page.getByRole('button',{name:'Send reset link',exact:true}).click();await checkError(page,/Failed to send reset link/,true);
  await expect(page.getByLabel('Email Address',{exact:true})).toHaveValue('layout@example.test');
 });
 test('reset-link uses the workspace error card and password failures use toasts',async({page})=>{
  await page.goto('/reset-password');await expect(page.getByRole('alert').filter({has:page.getByRole('heading',{name:'Reset link unavailable',exact:true})})).toBeVisible();await expect(errorToast(page)).toHaveCount(0);
  await expect(page.getByRole('link',{name:'Request New Reset Link',exact:true})).toBeVisible();
  await page.goto('/reset-password?token=local-test-token');await verifyBotForm(page);
  const save=page.getByRole('button',{name:'Save new password',exact:true});
  await save.click();await checkError(page,/fields marked/);
  await page.getByLabel('New Password',{exact:true}).fill('short');await page.getByLabel('Confirm Password',{exact:true}).fill('short');await save.click();await checkError(page,/at least 8 characters/,true);
  await page.getByLabel('New Password',{exact:true}).fill(password);await page.getByLabel('Confirm Password',{exact:true}).fill('DifferentPassword!2026');await save.click();await checkError(page,/Passwords do not match/,true);
  await expect(page.locator('form p.text-destructive')).toHaveCount(0);
  await page.getByLabel('Confirm Password',{exact:true}).fill(password);await save.click();await checkError(page,/Password reset failed/,true);
  await expect(page.getByLabel('New Password',{exact:true})).toHaveValue(password);
 });
 test('two-factor validation and rejected codes use the app toast',async({page})=>{
  await page.route('**/api/backend/auth/login',r=>r.fulfill({json:{success:true,data:{requiresTwoFactor:true,challengeToken:'local-only-challenge',twoFactorMethod:'totp'}}}));
  await page.goto('/login');await verifyBotForm(page);await page.getByLabel('Email Address',{exact:true}).fill('layout@example.test');await page.getByLabel('Password',{exact:true}).fill(password);
  await page.getByRole('button',{name:'Sign In',exact:true}).click();await expect(page.getByRole('heading',{name:'Verify Your Identity',exact:true})).toBeVisible();await expect(page.getByLabel('Verification Code',{exact:true})).toBeVisible();await verifyBotForm(page);
  await page.getByLabel('Verification Code',{exact:true}).fill('12');await page.getByRole('button',{name:'Verify & Sign In',exact:true}).click();await checkError(page,/6-digit/);
  await page.getByLabel('Verification Code',{exact:true}).fill('123456');await page.getByRole('button',{name:'Verify & Sign In',exact:true}).click();await checkError(page,/Verification failed/,true);
 });
 test('browser verification failures have a dismissible error toast and a retry',async({page})=>{
  await page.route('**/api/backend/bot-protection/*challenge?*',r=>r.fulfill({status:503,json:{error:'Local fixture unavailable'}}));
  await page.goto('/login');await page.locator('[data-bot-protection]').getByRole('checkbox').click();await checkError(page,/Browser verification failed/,true);
  await expect(page.getByRole('button',{name:'Retry verification',exact:true})).toBeVisible();await expect(page.getByRole('button',{name:'Sign In',exact:true})).toBeDisabled();
 });
});
