// Play mode: status trackers, weapons, ammo, mods, armour, inventory, caps, carry weight.
const { test, expect, vaultDweller } = require('./helpers');

test.describe('Play mode — status', () => {
  test('HP, radiation and Luck trackers; radiation lowers max HP', async ({ app, page }) => {
    await app.open(vaultDweller());
    const hp = page.locator('#bar .status > div').nth(0).locator('output');
    const luck = page.locator('#bar .status > div').nth(2).locator('output');
    await expect(hp).toHaveText('11');
    await page.click('[data-hp="-1"]');
    await page.click('[data-hp="-1"]');
    await expect(hp).toHaveText('9');
    await page.click('[data-rad="1"]');
    await page.click('[data-rad="1"]');
    await page.click('[data-rad="1"]');
    await expect(page.locator('#bar')).toContainText('max 8'); // 11 - 3 rads
    await expect(hp).toHaveText('8'); // HP can't sit above the new max
    await page.click('[data-luck="-1"]');
    await expect(luck).toHaveText('4');
    await app.tab('inventory');
    await page.click('#luckfull');
    await expect(luck).toHaveText('5');
    await page.click('#hpfull');
    await expect(hp).toHaveText('8');
  });

  test('state survives a reload', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('[data-hp="-1"]');
    await page.reload();
    await expect(page.locator('#bar .status > div').nth(0).locator('output')).toHaveText('10');
    await expect(page.locator('[data-tab="weapons"]')).toBeVisible();
  });

  test('Edit character returns to Build mode', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('#editchar');
    await expect(page.locator('#steps')).toBeVisible();
    expect((await app.state()).mode).toBe('build');
  });
});

test.describe('Play mode — weapons', () => {
  test('to-hit and damage include SPECIAL, skills and tags', async ({ app, page }) => {
    await app.open(vaultDweller());
    const pistol = app.weapon('10mm Pistol');
    await expect(pistol).toContainText('TN 9'); // AGI 6 + Small Guns 3
    await expect(pistol).toContainText('AGI 6 + Small Guns 3 · tagged');
    await expect(pistol).toContainText('Crit on 1–3'); // tagged: crit at or under rank
    await expect(pistol).toContainText('4 CD');
    await expect(pistol).toContainText('Gun bash');
    await expect(app.weapon('Unarmed Strike')).toContainText('TN 6');
  });

  test('unequipping hides a weapon from the sheet', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.uncheck('[data-weq="kit:Baton#1"]');
    expect((await app.state()).weq['kit:Baton#1']).toBe(false);
    await app.tab('sheet');
    const table = page
      .locator('[data-p="sheet"] h3', { hasText: /^Weapons$/ })
      .locator('xpath=following::table[1]');
    await expect(table).toContainText('10mm Pistol');
    await expect(table).not.toContainText('Baton');
  });

  test('firing uses ammo automatically; extra shots add damage and cost more', async ({ app, page }) => {
    await app.open(vaultDweller());
    const left = () => page.locator('[data-amset="10mm"]').inputValue();
    expect(await left()).toBe('14');
    await page.click('[data-fire="kit:10mm Pistol#1"]');
    expect(await left()).toBe('13');
    await page.click('[data-wx="kit:10mm Pistol#1"][data-v="1"]');
    await expect(app.weapon('10mm Pistol')).toContainText('+1 extra = 5 CD');
    await expect(page.locator('[data-fire="kit:10mm Pistol#1"]')).toHaveText('Fire (uses 2)');
    await page.click('[data-fire="kit:10mm Pistol#1"]');
    expect(await left()).toBe('11');
  });

  test('manual ammo: auto off means firing does not spend', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.locator('#amauto').setChecked(false, { force: true });
    await expect(page.locator('#amauto')).not.toBeChecked();
    await page.click('[data-amd="10mm"][data-v="-1"]');
    expect(await page.locator('[data-amset="10mm"]').inputValue()).toBe('13');
    await page.fill('[data-amset="10mm"]', '30');
    await page.locator('[data-amset="10mm"]').dispatchEvent('change');
    await expect(page.locator('[data-amset="10mm"]')).toHaveValue('30');
  });

  test('ammo reset restores the starting count with an animated button, no dialog', async ({ app, page }) => {
    await app.open(vaultDweller());
    page.on('dialog', () => {
      throw new Error('reset must not open a dialog');
    });
    await page.click('[data-fire="kit:10mm Pistol#1"]');
    await page.click('#amreset');
    await expect(page.locator('[data-amset="10mm"]')).toHaveValue('14');
  });

  test('mods change damage; locked mods need Gun Nut', async ({ app, page }) => {
    await app.open(vaultDweller());
    const rec = page.locator('select[data-wmod="kit:10mm Pistol#1"][data-slot="Receiver"]');
    await expect(rec.locator('option', { hasText: 'Powerful' })).toContainText('needs Gun Nut 1');
    await rec.selectOption('Powerful', { force: true });
    await expect(app.weapon('10mm Pistol')).toContainText('you’d need Gun Nut 1');
    await rec.selectOption('Hardened', { force: true });
    await expect(app.weapon('10mm Pistol')).toContainText('5 CD');
    expect((await app.state()).wmods['kit:10mm Pistol#1']).toMatchObject({ Receiver: 'Hardened' });
    await page
      .locator('select[data-wmod="kit:10mm Pistol#1"][data-slot="Receiver"]')
      .selectOption('', { force: true });
    await expect(app.weapon('10mm Pistol')).toContainText('4 CD');
  });

  test('adding a weapon from the list equips it', async ({ app, page }) => {
    await app.open(vaultDweller());
    await app.pick('#wsel', /^Hunting Rifle/);
    await page.click('#wgo');
    await expect(app.weapon('Hunting Rifle')).toContainText('equipped');
    await expect(app.weapon('Hunting Rifle')).toContainText('TN 9');
  });

  test('melee damage adds the STR 7+ bonus', async ({ app, page }) => {
    await app.open(vaultDweller({ d: { STR: 3, PER: 1, END: 1, CHA: -1, INT: 0, AGI: 1, LCK: 0 } }));
    expect(await app.stat('Melee bonus')).toBe('+1 CD'); // STR 8
    await expect(app.weapon('Unarmed Strike')).toContainText('3 CD');
  });
});

test.describe('Play mode — armour', () => {
  test('worn kit sets DR by location (highest piece counts)', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'armour' }));
    await expect.poll(async () => (await app.dr())['Head']).toEqual(['2', '0', '0']);
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['2', '1', '2']);
  });

  test('raider chest and leg pieces add DR to their own locations', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'armour' }));
    await page.locator('[data-uneq="kit:Vault-Tec Security Armor#1"]').click();
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['0', '1', '2']);
    for (const piece of ['Sturdy Raider Chest Piece', 'Heavy Raider Leg']) {
      await app.pick('#apsel', new RegExp('^' + piece));
      await page.click('#apadd');
      await page.locator('[data-eq^="add:"]').last().click(); // new pieces go in the pack until equipped
    }
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['2', '2', '2']);
    // a leg piece covers one leg only
    await expect
      .poll(async () => {
        const d = await app.dr();
        return [d['Left leg'].join('/'), d['Right leg'].join('/')].sort();
      })
      .toEqual(['0/1/2', '3/3/2']);
    await expect.poll(async () => (await app.dr())['Left arm']).toEqual(['0', '1', '2']);
  });

  test('one piece per location: equipping a second helmet takes the first off', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'armour' }));
    await app.pick('#apsel', /^Heavy Combat Helmet/);
    await page.click('#apadd');
    await expect.poll(async () => (await app.dr())['Head']).toEqual(['2', '0', '0']); // not worn yet
    await page.locator('[data-eq^="add:"]').last().click();
    await expect.poll(async () => (await app.dr())['Head']).toEqual(['4', '4', '0']);
    const eq = (await app.state()).eq;
    expect(Object.keys(eq)).not.toContain('kit:Vault-Tec Security Helmet#1');
    expect(Object.keys(eq).filter((k) => k.startsWith('add:'))).toHaveLength(1);
  });
});

test.describe('Play mode — inventory', () => {
  test('using a Stimpak heals 4 and reduces the count', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    for (let i = 0; i < 6; i++) await page.click('[data-hp="-1"]');
    await page.click('[data-use="kit:Stimpak"]');
    await expect(page.locator('#bar .status > div').nth(0).locator('output')).toHaveText('9');
    await expect(
      page.locator('[data-iq="kit:Stimpak"][data-v="-1"]').locator('xpath=following-sibling::*[1]'),
    ).toHaveText('1');
  });

  test('lasting chems show as active effects and End scene clears scene effects', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    await page.click('[data-use="kit:Calmex"]');
    await expect(page.locator('#invroom')).toContainText('Calmex');
    await expect(page.locator('[data-endfx]').first()).toBeVisible();
    await page.click('[data-use="kit:Purified Water"]');
    await page.click('#endscene');
    expect(
      (await app.state()).fx.some((f) => /Purified Water/.test(f.n || f.name || JSON.stringify(f))),
    ).toBe(false);
  });

  test('caps: spend, gain and set', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    await page.click('[data-caps="1"]');
    await page.click('[data-caps="1"]');
    await page.click('[data-caps="-1"]');
    await expect(page.locator('#capsset')).toHaveValue('1');
    await page.fill('#capsset', '250');
    await page.locator('#capsset').dispatchEvent('change');
    await expect(page.locator('#capsset')).toHaveValue('250');
    await page.reload();
    await expect(page.locator('#capsset')).toHaveValue('250');
  });

  test('adding items updates carry weight; custom items work', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    await expect(page.locator('#invroom')).toContainText('21 / 210 lb');
    await page.click('summary:has-text("Add something not on the list")');
    await page.fill('#cn_n', 'Anvil');
    await page.fill('#cn_w', '150');
    await page.click('#cgo');
    await expect(page.locator('#invroom')).toContainText('171 / 210 lb');
    if (!(await page.locator('#cn_n').isVisible()))
      await page.click('summary:has-text("Add something not on the list")');
    await page.fill('#cn_n', 'Second anvil');
    await page.fill('#cn_w', '150');
    await page.click('#cgo');
    await expect(page.locator('#invroom')).not.toContainText('Not encumbered');
  });

  test('a backpack raises carry weight when equipped', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    await app.pick('#isel', /Backpack/);
    await page.click('#igo');
    const box = page.locator('[data-teq^="add:"]').last();
    if (!(await box.isChecked())) await box.check();
    await expect.poll(() => app.stat('Carry')).not.toBe('210 lb');
    expect(Number((await app.stat('Carry')).replace(/\D/g, ''))).toBeGreaterThan(210);
  });
});
