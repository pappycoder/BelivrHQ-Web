import { expect, test } from '@playwright/test';
import { detailDesignFixture } from '../fixtures/detail-design';

// These checks use intercepted API fixtures, not the offline service worker.
test.use({ serviceWorkers: 'block' });

for (const width of [390, 1440]) for (const theme of ['light', 'dark'] as const) {
  for (const area of ['login', 'registration', 'workspace', 'public form'] as const) {
    test(`${area} text stays readable in ${theme} at ${width}px`, async ({ page, context }, info) => {
      await page.setViewportSize({ width, height: 950 });
      if (area === 'workspace') await detailDesignFixture(context);
      else {
        await context.route('https://**', route => route.abort());
        await context.route('**/api/session', route => route.fulfill({ json: { hasSession: false } }));
        await context.route('**/api/backend/**', route => {
          expect(route.request().method()).toBe('GET');
          return route.fulfill({ json: { success: true, data: {
            churchName: 'Grace Church', title: 'Community registration',
            fields: [{ key: 'notes', label: 'Notes', type: 'textarea' }],
          } } });
        });
      }
      await context.addInitScript(value => localStorage.setItem('theme', value), theme);
      await page.goto(area === 'login' ? '/login' : area === 'registration' ? '/register' : area === 'workspace' ? '/people/visitors' : '/forms/public/input-theme');
      if (area === 'workspace') await page.getByRole('button', { name: 'Add a guest', exact: true }).click();
      const field = area === 'login' ? page.getByRole('textbox', { name: /email/i })
        : area === 'registration' ? page.getByRole('textbox', { name: 'Church Name', exact: true })
        : area === 'workspace' ? page.locator('[data-paper-form="modal"] input:not([type=hidden])').first()
        : page.getByRole('textbox', { name: /Notes/i });
      await expect(field).toBeVisible();
      // The field must keep its own ink even within differently coloured content.
      await field.evaluate((el, mode) => { el.parentElement!.style.color = mode === 'dark' ? '#1a1a1a' : '#f5f5f5'; }, theme);
      const ink = theme === 'dark' ? 'rgb(245, 245, 245)' : 'rgb(26, 26, 26)';
      await expect(field).toHaveCSS('color', ink);
      await field.fill('');
      await field.evaluate(el => {
        (el as HTMLElement & { paintedInk: string[] }).paintedInk = [];
        document.addEventListener('input', event => {
          if (event.target !== el) return;
          const mirror = document.querySelector('[data-field-motion]');
          if (mirror) (el as HTMLElement & { paintedInk: string[] }).paintedInk.push(getComputedStyle(mirror).color);
        });
      });
      await field.pressSequentially('Grace', { delay: 35 });
      await field.press('Backspace');
      const samples = await field.evaluate(el => (el as HTMLElement & { paintedInk: string[] }).paintedInk);
      expect(samples.length).toBeGreaterThan(0);
      expect(samples.every(color => color === ink), JSON.stringify(samples)).toBe(true);
      await expect(page.locator('[data-field-motion]')).toHaveCount(0);
      await expect(field).toHaveValue('Grac');
      await expect(field).toHaveCSS('-webkit-text-fill-color', ink);
      await expect(field).toHaveCSS('caret-color', ink);
      await field.evaluate(el => el.parentElement!.style.removeProperty('color'));
      await page.screenshot({ path: info.outputPath(`${area}-${theme}-${width}.png`) });
      if (area === 'login') {
        const password = page.locator('input[type=password]');
        await password.pressSequentially('Synthetic-password');
        await expect(page.locator('[data-field-motion]')).not.toContainText('Synthetic-password');
        await expect(page.locator('[data-field-motion]')).toHaveCount(0);
        await expect(password).toHaveCSS('-webkit-text-fill-color', ink);
        await page.getByRole('button', { name: `Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`, exact: true }).click();
        await expect(field).toHaveValue('Grac');
        await expect(field).toHaveCSS('color', theme === 'dark' ? 'rgb(26, 26, 26)' : 'rgb(245, 245, 245)');
      }
    });
  }
}

test('autofill uses the selected theme ink instead of browser text colours', async ({ page, context, browserName }) => {
  test.skip(browserName !== 'chromium', 'Pseudo-state forcing requires Chromium CDP.');
  await context.route('https://**', route => route.abort());
  await context.route('**/api/session', route => route.fulfill({ json: { hasSession: false } }));
  await context.route('**/api/backend/**', route => route.fulfill({ json: { success: true, data: {} } }));
  await page.goto('/login');
  const field = page.getByRole('textbox', { name: /email/i });
  await field.fill('grace@example.test');
  const cdp = await context.newCDPSession(page);
  await cdp.send('DOM.enable'); await cdp.send('CSS.enable');
  const { root } = await cdp.send('DOM.getDocument');
  const { nodeId } = await cdp.send('DOM.querySelector', { nodeId: root.nodeId, selector: 'input[type=email]' });
  await cdp.send('CSS.forcePseudoState', { nodeId, forcedPseudoClasses: ['autofill'] });
  for (const theme of ['light', 'dark']) {
    const button = page.getByRole('button', { name: `Switch to ${theme} mode`, exact: true });
    if (await button.count()) await button.click();
    await expect(field).toHaveCSS('-webkit-text-fill-color', theme === 'dark' ? 'rgb(245, 245, 245)' : 'rgb(26, 26, 26)');
    await expect(field).toHaveValue('grace@example.test');
  }
});
