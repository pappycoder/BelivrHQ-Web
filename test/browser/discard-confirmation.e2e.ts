import { test, expect } from "@playwright/test";
import { registerVisualSession } from "../fixtures/register-visual-session";

for (const width of [390, 1440]) {
  test(`dirty form confirmation is a focused modal at ${width}px`, async ({page, context}, testInfo) => {
    await registerVisualSession(context);
    page.on('dialog', () => { throw new Error('In-app cancellation must not open a native confirmation'); });
    await page.setViewportSize({width, height: 900});
    await page.goto('/people/families');
    await page.getByRole('button', {name: 'New household', exact: true}).click();
    const form = page.getByRole('dialog');
    await form.getByLabel('Family Name', {exact: false}).fill('Unsaved household');
    await form.getByRole('button', {name: 'Cancel', exact: true}).click();
    const confirmation = page.getByRole('alertdialog');
    await expect(confirmation).toBeVisible();
    await expect(confirmation.getByRole('button', {name: 'Keep editing'})).toBeFocused();
    const rect = await confirmation.boundingBox();
    expect(rect!.x).toBeGreaterThanOrEqual(0);
    expect(rect!.x + rect!.width).toBeLessThanOrEqual(width);
    await page.screenshot({path: testInfo.outputPath(`discard-modal-${width}.png`)});
    await page.keyboard.press('Escape');
    await expect(confirmation).toHaveCount(0);
    await expect(form.getByLabel('Family Name', {exact: false})).toHaveValue('Unsaved household');
    await form.getByRole('button', {name: 'Cancel', exact: true}).click();
    await confirmation.getByRole('button', {name: 'Keep editing'}).click();
    await expect(form).toBeVisible();
    await form.getByRole('button', {name: 'Close', exact: true}).click();
    await confirmation.getByRole('button', {name: 'Discard & close', exact: true}).click();
    await expect(form).toHaveCount(0);
    await expect(confirmation).toHaveCount(0);
  });
}

test('workspace navigation uses the modal and resumes only after confirmation', async ({page, context}) => {
  await registerVisualSession(context);
  await page.goto('/people/members/new');
  await page.getByLabel('First name', {exact: false}).first().fill('Keep this draft');
  // The navigation rail is outside the page presenter and uses the shared draft guard.
  const destination = page.getByRole('link', {name: 'BelivrHQ home', exact: true});
  await destination.click();
  const confirmation = page.getByRole('alertdialog');
  await expect(confirmation).toBeVisible();
  await confirmation.getByRole('button', {name: 'Keep editing'}).click();
  await expect(page).toHaveURL(/\/people\/members\/new$/);
  await destination.click();
  await confirmation.getByRole('button', {name: 'Discard changes', exact: true}).click();
  await expect(page).toHaveURL(/\/home$/, {timeout: 60000});
});

for (const mode of ['light', 'dark'] as const) for (const surface of ['page', 'modal']) {
  test(`${surface} discard modal follows ${mode} theme, app fonts and selected accent`, async ({page, context}, testInfo) => {
    await registerVisualSession(context);
    await context.addInitScript(mode => localStorage.setItem('theme', mode), mode);
    const accent = mode === 'dark' ? {name: 'Sky', color: 'rgb(127, 176, 194)'} : {name: 'Terracotta', color: 'rgb(194, 84, 45)'};
    await page.setViewportSize({width: mode === 'dark' ? 390 : 1440, height: 1000});
    await page.goto('/settings/appearance');
    await page.getByRole('button', {name: accent.name, exact: true}).click();
    await page.goto(surface === 'page' ? '/people/members/new' : '/people/families');
    if (surface === 'page') {
      await page.getByLabel('First name', {exact: false}).first().fill('Unsaved member');
      await page.locator('[data-paper-page-header] a[href="/people/members"]').click();
    } else {
      await page.getByRole('button', {name: 'New household', exact: true}).click();
      await page.getByRole('dialog').getByLabel('Family Name', {exact: false}).fill('Unsaved household');
      await page.getByRole('dialog').getByRole('button', {name: 'Cancel', exact: true}).click();
    }
    const confirmation = page.getByRole('alertdialog');
    await expect(confirmation.locator('[data-discard]')).toHaveCSS('background-color', accent.color);
    const channels = (await confirmation.evaluate(el => getComputedStyle(el).backgroundColor)).match(/[\d.]+/g)!.slice(0,3).map(Number);
    expect(channels.every(value => mode === 'dark' ? value < 100 : value > 200)).toBe(true);
    const appFont = await page.locator('[data-paper-root]').first().evaluate(el => getComputedStyle(el).fontFamily);
    await expect(confirmation.locator('p')).toHaveCSS('font-family', appFont);
    await expect(confirmation.getByRole('heading')).toHaveCSS('font-family', /fraunces/i);
    await page.screenshot({path: testInfo.outputPath(`confirmation-${surface}-${mode}.png`), animations:'disabled'});
    await confirmation.getByRole('button', {name: 'Keep editing'}).click();
    await expect(confirmation).toHaveCount(0);
  });
}

test('existing member edits use one focused modal and preserve changes when kept', async ({page, context}) => {
  await registerVisualSession(context);
  await page.goto('/people/members/member-a');
  await page.getByRole('button', {name:'Edit', exact:true}).click();
  const editor = page.getByRole('dialog');
  const name = editor.getByLabel(/First name/i);
  await name.fill('Uncommitted change');
  await editor.getByRole('button', {name:'Cancel', exact:true}).click();
  const confirmation = page.getByRole('alertdialog');
  await expect(confirmation).toHaveCount(1);
  await confirmation.getByRole('button', {name:'Keep editing'}).click();
  await expect(name).toHaveValue('Uncommitted change');
  await editor.getByRole('button', {name:'Close', exact:true}).click();
  await confirmation.getByRole('button', {name:'Discard & close', exact:true}).click();
  await expect(editor).toHaveCount(0);
  await expect(confirmation).toHaveCount(0);
});
