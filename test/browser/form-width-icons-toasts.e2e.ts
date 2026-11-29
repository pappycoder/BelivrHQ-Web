import { test, expect, type BrowserContext } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";
import { mockBotChallenges } from "../fixtures/bot-protection";

async function guest(context: BrowserContext) {
  await context.route("**/api/session", route => route.fulfill({json: {hasSession: false}}));
  await context.route("**/api/backend/**", route => route.fulfill({json: {success: true, data: {}}}));
  await context.route("https://**", route => route.abort());
  await mockBotChallenges(context);
}

for (const width of [390, 922, 1440, 1920]) {
  for (const path of ["/login", "/register", "/forgot-password"]) {
    test(`${path} uses fluid width and separates icons at ${width}px`, async ({page, context}, testInfo) => {
      await guest(context);
      await page.setViewportSize({width, height: 1000});
      await page.goto(path);
      const area = page.locator('[data-auth-form-area]');
      const card = area.locator('> [data-paper-form="page"]');
      await expect(card).toBeVisible();
      const ratio = await card.evaluate(el => el.getBoundingClientRect().width / el.parentElement!.getBoundingClientRect().width);
      expect(ratio).toBeGreaterThan(.89); expect(ratio).toBeLessThan(.91);
      const controls = page.locator('input[data-field-overlay-prefix="true"]');
      await expect(controls.first()).toBeAttached();
      for (const input of await controls.all()) {
        const spacing = await input.evaluate(el => {
          const r = el.getBoundingClientRect(), s = getComputedStyle(el);
          const icons = Array.from(el.parentElement!.children).filter(n => n !== el && n.matches('[data-field-prefix]')).map(n => n.getBoundingClientRect());
          return {padding: parseFloat(s.paddingLeft), needed: icons.length ? Math.max(...icons.map(b => b.right)) - r.x + 6 : 0};
        });
        expect(spacing.padding).toBeGreaterThanOrEqual(spacing.needed);
      }
      if (path === "/login") {
        const password = page.getByLabel("Password", {exact: true});
        await password.fill("Fixture-only-value");
        const rightPadding = await password.evaluate(el => parseFloat(getComputedStyle(el).paddingRight));
        expect(rightPadding).toBeGreaterThanOrEqual(40);
        await page.getByRole("button", {name: "Show password", exact: true}).click();
        await expect(password).toHaveAttribute("type", "text");
        await page.getByRole("button", {name: "Hide password", exact: true}).click();
        await expect(password).toHaveAttribute("type", "password");
        await password.clear();
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({path: testInfo.outputPath(`auth-${path.slice(1)}-${width}.png`), animations: "disabled"});
    });
  }
}

for (const width of [390, 1440]) test(`modal validation toast is closable and expires after three seconds at ${width}px`, async ({page, context}, testInfo) => {
  await registerVisualSession(context);
  await page.setViewportSize({width, height: 1000});
  await page.goto("/people/families");
  await page.getByRole("button", {name: "New household", exact: true}).click();
  const dialog = page.getByRole("dialog");
  const submit = dialog.getByRole("button", {name: "Add Family", exact: true});
  const notifications = page.locator('[data-sonner-toast][data-type="error"]');
  await submit.click();
  await expect(notifications).toHaveCount(1);
  await expect(notifications).toContainText(/required/i);
  await expect(dialog.locator('[data-paper-error-summary]')).toHaveCount(0);
  await expect(dialog.getByLabel("Family Name", {exact: false})).toHaveAttribute("aria-invalid", "true");
  await notifications.locator('[data-close-button]').click();
  await expect(notifications).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('[data-paper-discard]')).toHaveCount(0);
  await submit.click();
  await expect(notifications).toHaveCount(1);
  await page.screenshot({path: testInfo.outputPath(`validation-toast-${width}.png`), animations: "disabled"});
  await expect(notifications).toHaveCount(0, {timeout: 4500});
  await expect(dialog).toBeVisible();
});

test("native page validation uses a closable three-second toast", async ({page, context}) => {
  await registerVisualSession(context);
  await page.goto("/gatherings/events/new");
  await page.getByRole("button", {name: "Create event", exact: true}).click();
  const notification = page.locator('[data-sonner-toast][data-type="error"]');
  await expect(notification).toHaveCount(1);
  await expect(notification.locator('[data-close-button]')).toBeVisible();
  await expect(page.locator('[data-paper-error-summary]')).toHaveCount(0);
  await expect(notification).toHaveCount(0, {timeout: 4500});
});
