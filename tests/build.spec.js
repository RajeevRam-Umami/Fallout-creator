// Build mode: origins, S.P.E.C.I.A.L., skills, perks, gear, review.
const { test, expect } = require('./helpers');

test.describe('Build mode', () => {
  test('starts in Build mode with all six origins', async ({ app, page }) => {
    await app.open();
    await expect(page.locator('#steps button')).toHaveCount(6);
    await expect(page.locator('[data-o]')).toHaveCount(6);
    for (const o of ['bos', 'ghoul', 'sm', 'handy', 'surv', 'vault'])
      await expect(page.locator(`[data-o="${o}"]`)).toBeVisible();
    await expect(page.locator('#next')).toHaveText('Next');
  });

  test('S.P.E.C.I.A.L.: 5 points to spend, minimum 4, maximum 10', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('#next');
    await expect(page.locator('#spc b')).toHaveText('5');
    for (let i = 0; i < 4; i++) await page.click('[data-a="STR"][data-v="1"]');
    await page.click('[data-a="PER"][data-v="1"]');
    await expect(page.locator('#spc b')).toHaveText('0');
    await expect(page.locator('[data-a="AGI"][data-v="1"]')).toBeDisabled(); // no points left
    await page.click('[data-a="LCK"][data-v="-1"]'); // drop to 4 for an extra point
    await expect(page.locator('#spc b')).toHaveText('1');
    await expect(page.locator('[data-a="LCK"][data-v="-1"]')).toBeDisabled(); // can't go below 4
    await page.click('[data-a="STR"][data-v="1"]');
    await expect(page.locator('[data-a="STR"][data-v="1"]')).toBeDisabled(); // STR 10 is the cap
    expect((await app.state()).d.STR).toBe(5);
  });

  test('stat presets spend exactly the 5 points', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('#next');
    for (const p of ['bal', 'foc', 'spe']) {
      await page.click(`[data-arr="${p}"]`);
      await expect(page.locator('#spc b')).toHaveText('0');
    }
    await page.click('[data-arr="rst"]');
    await expect(page.locator('#spc b')).toHaveText('5');
  });

  test('Super Mutant: STR/END start at 7 and INT/CHA cap at 6', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="sm"]');
    await page.click('#next');
    const val = (k) => page.locator(`[data-a="${k}"][data-v="1"]`).locator('xpath=preceding-sibling::output');
    await expect(val('STR')).toHaveText('7');
    await expect(val('END')).toHaveText('7');
    await page.click('[data-a="INT"][data-v="1"]');
    await expect(page.locator('[data-a="INT"][data-v="1"]')).toBeDisabled();
    await expect(val('INT')).toHaveText('6');
  });

  test('derived stats follow the core formulas', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('#next');
    // base all 5: HP 10 (END+LCK), Initiative 10 (PER+AGI), Carry 200 (150 + STR×10), Defense 1
    expect(await app.stat('HP')).toBe('10');
    expect(await app.stat('Initiative')).toBe('10');
    expect(await app.stat('Carry')).toBe('200 lb');
    expect(await app.stat('Defense')).toBe('1');
    for (let i = 0; i < 4; i++) await page.click('[data-a="AGI"][data-v="1"]');
    expect(await app.stat('Defense')).toBe('2'); // AGI 9 => Defense 2
    await page.click('[data-a="STR"][data-v="1"]');
    await page.click('[data-a="LCK"][data-v="-1"]');
    await page.click('[data-a="STR"][data-v="1"]');
    expect(await app.stat('Melee bonus')).toBe('+1 CD'); // STR 7
  });

  test('tags: Vault Dweller gets 4, Ghoul gets Survival free, Brotherhood needs a tech tag', async ({
    app,
    page,
  }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('[data-go="2"]');
    await expect(page.locator('#tgc b')).toHaveText('0/4');
    await page.click('[data-go="0"]');
    await page.click('[data-o="ghoul"]');
    await page.click('[data-go="2"]');
    await expect(page.locator('#tgc b')).toHaveText('0/3');
    await expect(page.locator('[data-tag="Survival"]')).toHaveText('Tagged (free)');
    await page.click('[data-go="0"]');
    await page.click('[data-o="bos"]');
    await page.click('[data-go="2"]');
    for (const s of ['Small Guns', 'Sneak', 'Speech', 'Barter']) await page.click(`[data-tag="${s}"]`);
    await page.click('[data-go="5"]');
    await expect(page.locator('#warnB')).toContainText('Brotherhood: tag Energy Weapons, Science or Repair');
  });

  test('skills: 9 + INT points, max rank 3, target number shown', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('[data-go="2"]');
    await expect(page.locator('#skc b')).toHaveText('14'); // INT 5
    await page.click('[data-tag="Small Guns"]');
    const card = page.locator('.skill', { hasText: 'Small Guns' });
    await expect(card).toContainText('Target number 7'); // AGI 5 + rank 2
    await page.click('[data-k="Small Guns"][data-v="1"]');
    await expect(card.locator('output')).toHaveText('3');
    await expect(page.locator('[data-k="Small Guns"][data-v="1"]')).toBeDisabled();
    await expect(page.locator('#skc b')).toHaveText('13');
  });

  test('perks: locked perks are hidden until "Show locked" is ticked', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('[data-go="3"]');
    await expect(page.locator('[data-p="Action Boy / Action Girl"]')).toBeVisible(); // no requirements
    await expect(page.locator('[data-p="Better Criticals"]')).toHaveCount(0); // LCK 9
    await page.check('#pkall');
    await expect(page.locator('[data-p="Better Criticals"]')).toContainText('Missing: LCK 9');
    await page.uncheck('#pkall');
    await page.click('[data-p="Action Boy / Action Girl"]');
    await expect(page.locator('#pkc b')).toHaveText('1/1');
  });

  test('Survivor traits: pick two; Gifted adds +1 to two attributes', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="surv"]');
    await page.click('[data-t="gift"]');
    await page.click('[data-t="small"]');
    await page.click('[data-t="edu"]'); // third pick is ignored
    expect((await app.state()).traits).toEqual(['gift', 'small']);
    await page.click('#next');
    await page.click('[data-g="AGI"]');
    await page.click('[data-g="PER"]');
    expect(await app.stat('Initiative')).toBe('12');
    expect(await app.stat('Carry')).toBe('175 lb'); // Small Frame: 150 + STR×5
  });

  test('gear: pack choices, dice rolls and a valid character reaches Play mode', async ({ app, page }) => {
    await app.open();
    await page.fill('#nm', 'Tester');
    await page.click('[data-o="vault"]');
    await page.click('#next');
    await page.click('[data-arr="bal"]');
    await page.click('#next');
    for (const s of ['Small Guns', 'Sneak', 'Medicine', 'Lockpick']) await page.click(`[data-tag="${s}"]`);
    for (const s of [
      'Small Guns',
      'Sneak',
      'Medicine',
      'Lockpick',
      'Athletics',
      'Athletics',
      'Athletics',
      'Repair',
      'Repair',
      'Repair',
      'Science',
      'Science',
      'Science',
      'Survival',
      'Survival',
    ]) {
      const b = page.locator(`[data-k="${s}"][data-v="1"]`);
      if (await b.isEnabled()) await b.click();
    }
    await page.click('#next');
    await page.click('[data-p="Action Boy / Action Girl"]');
    await page.click('#next');
    await page.click('[data-pk="Vault-Tec Resident"]');
    await expect(page.locator('#packitems')).toContainText('10mm pistol + 6 + 3 CD rounds');
    await page.click('#roll');
    await expect(page.locator('#packitems')).not.toContainText('6 + 3 CD');
    await page.click('#next');
    await expect(page.locator('#warnB')).toContainText('All rules checks pass');
    await page.click('#startplay');
    await expect(page.locator('[data-tab="weapons"]')).toBeVisible();
    await expect(page.locator('#htitle')).toHaveText('Tester');
    await expect(page.locator('.foot')).toBeHidden();
  });

  test('review flags missing choices', async ({ app, page }) => {
    await app.open();
    await page.click('[data-o="vault"]');
    await page.click('[data-go="5"]');
    const warn = page.locator('#warnB');
    await expect(warn).toContainText('S.P.E.C.I.A.L. point');
    await expect(warn).toContainText('Tag 4 more skill');
    await expect(warn).toContainText('Choose your perk');
    await expect(warn).toContainText('Choose an equipment pack');
  });
});
