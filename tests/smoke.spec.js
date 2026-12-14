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

test('desktop uses the full screen width (wide GM combat view)', async ({ app, page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop only');
  await page.setViewportSize({ width: 1600, height: 900 });
  await app.open(vaultDweller({ mode: 'gm', gmPrev: 'play', gmTab: 'combat' }));
  await page.selectOption('#fsel', 'Raider');
  await page.fill('#fcount', '4');
  await page.click('#fadd');
  const w = await page.locator('#enc').evaluate((e) => e.getBoundingClientRect().width);
  expect(w).toBeGreaterThan(1450);
  const tops = await page
    .locator('.foe')
    .evaluateAll((c) => c.map((x) => Math.round(x.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1); // four enemies side by side
});

test('icons toggle: on by default, off restores the plain look, and it is remembered', async ({
  app,
  page,
}) => {
  await app.open(vaultDweller({ tab: 'armour' }));
  const body = page.locator('body');
  await expect(body).toHaveClass(/icons/);
  await expect(page.locator('#icontoggle')).toHaveText('Icons on');
  const visibleIcons = () => page.locator('.ic:visible').count();
  expect(await visibleIcons()).toBeGreaterThan(10);
  // body-part figure on the DR table, with the right part lit
  // location icon (left hand with an L badge) on the DR table
  await expect(
    page.locator('td', { hasText: /^Left arm$/ }).locator('.giw.loc .gil[data-l="L"]'),
  ).toHaveCount(1);
  // with icons on, labels show their short form (the full word stays in the page text)
  const seen = () =>
    page.evaluate(() =>
      [...document.querySelectorAll('th')]
        .filter((t) => t.offsetParent)
        .map((t) => {
          const lf = t.querySelector('.lf');
          const after = lf && getComputedStyle(lf, '::after').content;
          return after && after !== 'none' ? after.replace(/"/g, '') : t.innerText.trim();
        }),
    );
  expect(await seen()).toEqual(expect.arrayContaining(['Phys', 'Enrg', 'Rad']));
  expect(await app.stat('Initiative')).toBe('12');
  await page.click('#icontoggle');
  await expect(page.locator('#icontoggle')).toHaveText('Icons off');
  expect(await seen()).toEqual(expect.arrayContaining(['Physical', 'Energy', 'Radiation']));
  await expect(body).not.toHaveClass(/icons/);
  expect(await visibleIcons()).toBe(0);
  await page.reload();
  await expect(page.locator('#icontoggle')).toHaveText('Icons off');
  // text is unchanged by icons (screen readers and copy/paste)
  expect((await app.dr())['Left arm']).toEqual(['2', '1', '2']);
});
