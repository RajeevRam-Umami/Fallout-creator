// Level up: XP thresholds and the skippable step-by-step flow.
const { test, expect, vaultDweller } = require('./helpers');

test.describe('Level up', () => {
  test('XP unlocks the level-up button at the threshold', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'level' }));
    await expect(page.locator('#lvgo')).toBeDisabled();
    await page.fill('#xpadd', '60');
    await page.click('#xpgo');
    await expect(page.locator('#lvl')).toContainText('40 XP to go');
    await page.fill('#xpadd', '40');
    await page.click('#xpgo');
    await expect(page.locator('#lvgo')).toBeEnabled();
    expect((await app.state()).xp).toBe(100);
  });

  test('full level up: +1 HP, +1 skill rank, new perk', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'level', xp: 100 }));
    await page.click('#lvgo');
    await page.click('[data-lu="hp"]');
    await page.click('[data-lsk="Small Guns"]');
    await page.click('[data-lu="next"]');
    await page.click('[data-lpk="Gun Nut"]');
    await page.click('[data-lu="next"]');
    await expect(page.locator('#lvl')).toContainText('Small Guns');
    await page.click('[data-lu="finish"]');
    await expect(page.locator('#lvl')).toContainText(/Current level\s*2/);
    await expect(page.locator('#bar')).toContainText('max 12');
    await app.tab('weapons');
    await expect(app.weapon('10mm Pistol')).toContainText('TN 10'); // AGI 6 + Small Guns 4
    // with Gun Nut 1 the Powerful receiver no longer warns that you'd need the perk to fit it
    await page
      .locator('select[data-wmod="kit:10mm Pistol#1"][data-slot="Receiver"]')
      .selectOption('Powerful', { force: true });
    await expect(app.weapon('10mm Pistol')).toContainText('6 CD');
    await expect(app.weapon('10mm Pistol')).not.toContainText('you’d need Gun Nut');
    expect((await app.state()).lv[0]).toMatchObject({
      to: 2,
      hp: true,
      skill: 'Small Guns',
      perk: 'Gun Nut',
      skipped: [],
    });
  });

  test('every step can be skipped, and skips are recorded', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'level' }));
    await page.click('#lvms'); // milestone: no XP needed
    for (let i = 0; i < 3; i++) await page.click('[data-lu="skip"]');
    await expect(page.locator('#lvl')).toContainText('You skipped: Max HP, Skill rank, Perk');
    await page.click('[data-lu="finish"]');
    await expect(page.locator('#lvl')).toContainText(
      'Level 2: Max HP skipped; Skill rank skipped; Perk skipped',
    );
    await expect(page.locator('#bar')).toContainText('max 11');
  });

  test('back, cancel and undo', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'level' }));
    await page.click('#lvms');
    await page.click('[data-lu="hp"]');
    await page.click('[data-lu="back"]');
    await expect(page.locator('[data-lu="hp"]')).toBeVisible();
    await page.click('[data-lu="cancel"]');
    await expect(page.locator('#lvl')).toContainText(/Current level\s*1/);
    await page.click('#lvms');
    await page.click('[data-lu="hp"]');
    await page.click('[data-lu="skip"]');
    await page.click('[data-lu="skip"]');
    await page.click('[data-lu="finish"]');
    await expect(page.locator('#bar')).toContainText('max 12');
    await page.click('#lvundo');
    await expect(page.locator('#lvl')).toContainText(/Current level\s*1/);
    await expect(page.locator('#bar')).toContainText('max 11');
  });

  test('skill rank cap is 6 after creation', async ({ app, page }) => {
    const lv = [2, 3, 4].map((to) => ({
      to,
      hp: true,
      skill: 'Small Guns',
      perk: null,
      it: null,
      sk2: [],
      tagp: null,
      skipped: ['Perk'],
    }));
    await app.open(vaultDweller({ tab: 'level', lv }));
    await page.click('#lvms');
    await page.click('[data-lu="hp"]');
    await expect(page.locator('[data-lsk="Small Guns"]')).toBeDisabled();
  });
});
