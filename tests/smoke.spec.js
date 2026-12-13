// Smoke test: every screen renders without JavaScript errors, on phone and desktop.
const { test, expect, vaultDweller } = require('./helpers');

test('every screen renders without errors', async ({ app, page }) => {
  await app.open();
  for (let i = 0; i < 6; i++) {
    await page.click(`[data-go="${i}"]`);
    await expect(page.locator(`.step[data-s="${i}"]`)).toBeVisible();
  }
  await app.open(vaultDweller());
  for (const t of ['weapons', 'armour', 'inventory', 'level', 'sheet']) {
    await app.tab(t);
    await expect(page.locator(`[data-tab="${t}"]`)).toHaveClass(/on/);
  }
  await page.click('#gmopen');
  for (const t of ['camp', 'loot', 'enc', 'combat', 'surv', 'chars']) {
    await app.gmTab(t);
    await expect(page.locator('#gmroom')).not.toBeEmpty();
  }
  // nothing wider than the screen
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
});

test('works with no network for the PDF library (shows a message, no crash)', async ({ app, page }) => {
  await page.route('**/*pdf-lib*', (r) => r.abort());
  await app.open(vaultDweller({ tab: 'sheet' }));
  await page.click('#pdf');
  await expect(page.locator('#status')).not.toBeEmpty({ timeout: 15000 });
});
