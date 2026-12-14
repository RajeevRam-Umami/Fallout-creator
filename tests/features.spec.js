// Dice roller, injuries & conditions, Action Points, needs, stash & favourites, power armour.
const { test, expect, vaultDweller } = require('./helpers');

const gm = (extra = {}) => vaultDweller({ mode: 'gm', gmPrev: 'play', gmTab: 'combat', ...extra });
const foes = (page) =>
  page.evaluate(() =>
    [...document.querySelectorAll('.foe')].map((c) => ({
      id: c.id.slice(2),
      name: c.querySelector('h3').innerText.trim(),
    })),
  );
const CD = { 1: [1, 0], 2: [2, 0], 3: [0, 0], 4: [0, 0], 5: [1, 1], 6: [1, 1] };

test.describe('Dice roller', () => {
  test('counts successes, crits and complications; re-rolls only the picked dice', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('#dicefab');
    await expect(page.locator('#roller [role=dialog]')).toBeVisible();
    await page.click('[data-rn="1"]'); // 3d20
    await page.fill('#rtn', '12');
    await page.fill('#rcrit', '3');
    await page.selectOption('#rcomp', '19');
    await page.click('#rroll');
    const vals = (await page.locator('#roller .dice').first().locator('.die').allInnerTexts()).map(Number);
    expect(vals).toHaveLength(3);
    const succ = vals.reduce((a, v) => a + (v <= 3 ? 2 : v <= 12 ? 1 : 0), 0);
    const comp = vals.filter((v) => v >= 19).length;
    const sum = await page.locator('#roller .rsum').first().innerText();
    expect(sum).toContain(`${succ} success`);
    if (comp) expect(sum).toContain(`${comp} complication`);
    expect(sum).toContain(succ >= 1 ? 'Passed' : 'Failed');
    // pick the second die and re-roll it
    await page.click('[data-rsel="1"]');
    await page.click('#rreroll');
    const after = (await page.locator('#roller .dice').first().locator('.die').allInnerTexts()).map(Number);
    expect(after[0]).toBe(vals[0]);
    expect(after[2]).toBe(vals[2]);
    await page.click('#rclose');
    await expect(page.locator('#roller [role=dialog]')).toHaveCount(0);
  });

  test('combat dice: 1→1, 2→2, 3–4→0, 5–6→1 + Effect', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('#dicefab');
    await page.fill('#rcd', '8');
    await page.click('#rcdroll');
    const faces = page.locator('#roller .die.cd');
    await expect(faces).toHaveCount(8);
    const txt = await faces.allInnerTexts();
    const dmg = txt.reduce((a, t) => a + (parseInt(t, 10) || 0), 0);
    const eff = txt.filter((t) => /E/.test(t)).length;
    await expect(page.locator('#roller .rsum').last()).toContainText(`${dmg} damage · ${eff} Effect`);
    await page.click('#rcdmore');
    await expect(faces).toHaveCount(9);
  });

  test('weapon Roll fills in TN, crit range and damage', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('[data-wroll="kit:10mm Pistol#1"]');
    await expect(page.locator('#rtn')).toHaveValue('9');
    await expect(page.locator('#rcrit')).toHaveValue('3');
    await expect(page.locator('#rcd')).toHaveValue('4');
    await expect(page.locator('#roller')).toContainText('10mm Pistol');
  });

  test('enemy attack Roll fills crit range and damage but leaves the TN to the GM', async ({ app, page }) => {
    await app.open(gm());
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    const lis = await page.locator(`#f-${id} .atk li`).allInnerTexts();
    const pipe = lis.findIndex((t) => t.startsWith('Pipe Gun'));
    await page.click(`[data-aroll="${id}|${pipe}"]`);
    await expect(page.locator('#rtn')).toHaveValue('');
    await expect(page.locator('#rcrit')).toHaveValue('2');
    await expect(page.locator('#rcd')).toHaveValue('3');
  });

  test('AP from a test can be saved to the party pool, reduced by Fatigue', async ({ app, page }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.01;
    }); // every d20 rolls 1
    await app.open(vaultDweller({ surv: { h: 1, t: 1, s: 0, f: 1 } }));
    await page.click('#dicefab');
    await page.fill('#rtn', '10');
    await page.click('#rroll');
    // 2 crits = 4 successes, difficulty 1 → 3 AP, minus 1 Fatigue = 2
    await expect(page.locator('#roller .rsum').first()).toContainText('4 successes');
    await expect(page.locator('#roller .rsum').first()).toContainText('2 AP (−1 fatigue)');
    await page.click('[data-rap="party"]');
    expect((await app.state()).ap).toBe(2);
  });
});

test.describe('Injuries, conditions and Action Points', () => {
  test('a 5+ damage hit injures the rolled location; tap to treat', async ({ app, page }) => {
    await app.open(gm());
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    await page.fill(`#fd-${id}`, '7');
    await page.click(`[data-fhit="${id}"]`);
    const log = await page.locator(`#f-${id} [role=status]`).innerText();
    const loc = log.match(/^Location d20 \d+: ([A-Za-z ]+)\./)[1];
    expect(log).toContain(`Critical hit! ${loc} injured.`);
    const tile = page.locator(`#f-${id} .loct.inj`);
    await expect(tile).toHaveCount(1);
    await expect(page.locator(`#f-${id} .injl`)).toContainText(loc);
    await tile.click();
    await expect(page.locator(`#f-${id} .loct.inj`)).toHaveCount(0);
  });

  test('flying insects use the wings-and-legs hit table', async ({ app, page }) => {
    await app.open(gm());
    await page.selectOption('#fsel', 'Bloatfly');
    await page.click('#fadd');
    const fly = (await foes(page))[0].id;
    await expect(page.locator(`#f-${fly} .bodymap`)).toHaveAttribute('data-kind', 'fly');
    await expect(page.locator(`#fl-${fly} option`)).toHaveText([
      'Roll location',
      'Aimed: Head',
      'Aimed: Torso',
      'Aimed: Left wing',
      'Aimed: Right wing',
      'Aimed: Legs',
    ]);
    await expect(page.locator(`#f-${fly} .bodymap .loct`)).toHaveCount(5);
    // a big aimed hit on a wing injures it like a leg
    await page.selectOption(`#fl-${fly}`, { label: 'Aimed: Left wing' });
    await page.fill(`#fd-${fly}`, '9');
    await page.click(`[data-fhit="${fly}"]`);
    await expect(page.locator(`#f-${fly} .loct.inj`)).toHaveCount(1);
    await expect(page.locator(`#f-${fly} .injl`)).toContainText('Left wing');
  });

  test('small hits do not injure; body types get their own locations', async ({ app, page }) => {
    await app.open(gm());
    for (const n of ['Dog', 'Protectron', 'Mister Handy']) {
      await page.selectOption('#fsel', n);
      await page.click('#fadd');
    }
    const list = await foes(page);
    const kind = (name) =>
      page.locator(`#f-${list.find((f) => f.name === name).id} .bodymap`).getAttribute('data-kind');
    expect(await kind('Dog')).toBe('quad');
    expect(await kind('Protectron')).toBe('robot');
    expect(await kind('Mister Handy')).toBe('handy');
    const dog = list.find((f) => f.name === 'Dog').id;
    await expect(page.locator(`#fl-${dog} option`)).toContainText([
      'Roll location',
      'Aimed: Head',
      'Aimed: Body',
      'Aimed: Left front leg',
      'Aimed: Right front leg',
      'Aimed: Left hind leg',
      'Aimed: Right hind leg',
    ]);
    await page.fill(`#fd-${dog}`, '2');
    await page.click(`[data-fhit="${dog}"]`);
    await expect(page.locator(`#f-${dog} .loct.inj`)).toHaveCount(0);
    await expect(page.locator(`#f-${dog} .loct.last`)).toHaveCount(1); // last hit location is highlighted
    // left/right badges on the limbs
    expect(
      await page.locator(`#f-${dog} .bodymap .gil`).evaluateAll((b) => b.map((x) => x.dataset.l)),
    ).toEqual(['L', 'R', 'L', 'R']);
  });

  test('per-location DR incl. poison where the book varies it (mirelurk face); flat poison in the header', async ({
    app,
    page,
  }) => {
    await app.open(gm());
    for (const n of ['Mirelurk', 'Brotherhood Scribe']) {
      await page.selectOption('#fsel', n);
      await page.click('#fadd');
    }
    const list = await foes(page);
    const id = (n) => list.find((f) => f.name === n).id;
    const tile = (n, k) => page.locator(`#f-${id(n)} [data-floc="${k}"] .ldr`);
    await expect(tile('Mirelurk', 'head')).toHaveText('Physical 1 Energy 2 Radiation Imm Poison 2');
    await expect(tile('Mirelurk', 'torso')).toHaveText('Physical 4 Energy 2 Radiation Imm Poison 4');
    await expect(page.locator(`#f-${id('Mirelurk')} .pdr`)).toHaveCount(0);
    // Scribe: armour covers arms, legs and torso, not the head; poison 0 everywhere
    await expect(tile('Brotherhood Scribe', 'head')).toHaveText('Physical 0 Energy 0 Radiation 0');
    await expect(tile('Brotherhood Scribe', 'torso')).toHaveText('Physical 1 Energy 2 Radiation 2');
    await expect(page.locator(`#f-${id('Brotherhood Scribe')} .pdr`)).toHaveText('Poison DR 0');
  });

  test('enemy conditions toggle and explain themselves', async ({ app, page }) => {
    await app.open(gm());
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    await page.click(`#f-${id} .fbody details summary`);
    await page.click(`[data-fcond="${id}"][data-c="stunned"]`);
    await expect(page.locator(`[data-fcond="${id}"][data-c="stunned"]`)).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator(`#f-${id} .fbody`)).toContainText('Loses its normal actions');
  });

  test('party and GM AP pools; party pool caps at 6', async ({ app, page }) => {
    await app.open(gm());
    for (let i = 0; i < 8; i++) {
      const b = page.locator('#enc [data-ap="1"]');
      if (await b.isEnabled()) await b.click();
    }
    await page.click('#enc [data-apgm="1"]');
    await page.click('#enc [data-apgm="1"]');
    const s = await app.state();
    expect(s.ap).toBe(6);
    expect(s.apGM).toBe(2);
  });

  test('player Status tab: body DR, injuries and conditions', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'status' }));
    await expect(page.locator('.bodymap .loct')).toHaveCount(6);
    // icons on: tiles show only the icon; icons off: the name shows
    await expect(page.locator('[data-pinj="larm"] .ln')).not.toBeInViewport();
    await page.click('#icontoggle');
    await expect(page.locator('[data-pinj="larm"] .ln')).toHaveText(/Left arm/);
    await expect(page.locator('[data-pinj="larm"] .lfull')).toBeVisible();
    await page.click('#icontoggle');
    await expect(page.locator('[data-pinj="torso"] .ldr')).toHaveText('Physical 2 Energy 1 Radiation 2');
    await page.click('[data-pinj="lleg"]');
    await expect(page.locator('.injl')).toContainText('Left leg: Falls prone');
    await page.click('[data-pcond="prone"]');
    expect((await app.state()).inj).toEqual(['lleg']);
    expect((await app.state()).cond).toEqual(['prone']);
  });
});

test.describe('Needs', () => {
  test('eating and drinking move Hunger and Thirst; combat and sleep move them back', async ({
    app,
    page,
  }) => {
    await app.open(vaultDweller({ tab: 'status', surv: { h: 3, t: 2, s: 2, f: 0 } }));
    await expect(page.locator('#needs')).toContainText('Hungry');
    await app.tab('inventory');
    await app.pick('#isel', /^Mutfruit$/);
    await page.click('#igo');
    await page.locator('[data-use="kit:Purified Water"]').click();
    await expect(page.locator('#invroom')).toContainText('Thirst: Quenched'); // purified water: two steps
    expect((await app.state()).surv.t).toBe(0);
    await page.locator('tr', { hasText: 'Mutfruit' }).locator('[data-use]').click();
    expect((await app.state()).surv.h).toBeLessThan(3);
    await app.tab('status');
    await page.click('#needcombat');
    expect((await app.state()).surv).toMatchObject({ t: 1, s: 3 });
    await page.click('#needsleep');
    expect((await app.state()).surv.s).toBe(0);
  });

  test('robots have no needs', async ({ app, page }) => {
    await app.open(vaultDweller({ origin: 'handy', tab: 'status' }));
    await expect(page.locator('.card', { hasText: 'Needs' })).toContainText('Robots don’t get hungry');
  });
});

test.describe('Stash and favourites', () => {
  test('stashed items stop counting toward carry weight and can’t be used', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'inventory' }));
    await page.click('summary:has-text("Add something not on the list")');
    await page.fill('#cn_n', 'Anvil');
    await page.fill('#cn_w', '100');
    await page.click('#cgo');
    await expect(page.locator('#invroom')).toContainText('121 / 210 lb');
    await page.locator('tr', { hasText: 'Anvil' }).locator('[data-stash]').click();
    await expect(page.locator('#invroom')).toContainText('21 / 210 lb');
    await expect(page.locator('#invroom')).toContainText('stashed 100 lb');
    await page.locator('tr', { hasText: 'Stimpak' }).locator('[data-stash]').click();
    await expect(page.locator('tr', { hasText: 'Stimpak' }).locator('[data-use]')).toBeDisabled();
  });

  test('favourite weapons go to the top; only unequipped weapons can be stashed', async ({ app, page }) => {
    await app.open(vaultDweller());
    await expect(page.locator('[data-stash="kit:10mm Pistol#1"]')).toHaveCount(0); // equipped
    await page.click('[data-wfav="kit:Baton#1"]');
    await expect(page.locator('.wcard').first()).toContainText('Baton');
    await expect(page.locator('[data-wfav="kit:Baton#1"]')).toHaveAttribute('aria-pressed', 'true');
    await page.uncheck('[data-weq="kit:Baton#1"]');
    await page.click('[data-stash="kit:Baton#1"]');
    await expect(page.locator('.wcard', { hasText: 'Baton' })).toContainText('stashed');
  });
});

test.describe('Power armour', () => {
  test('frame first, then pieces; DR, STR 11 and weight while powered', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'armour' }));
    const add = async (re) => {
      await app.pick('#apsel', re);
      await page.click('#apadd');
    };
    await add(/^T-45 Power Armor Chest Piece/);
    await page.locator('[data-eq^="add:"]').last().click();
    await expect(page.locator('#armroom')).toContainText('Wear the frame first');
    await add(/^Power Armor Frame/);
    await page.locator('tr', { hasText: 'Power Armor Frame' }).locator('[data-eq]').click();
    // the frame takes armour pieces off (clothing stays)
    expect(Object.keys((await app.state()).eq)).not.toContain('kit:Vault-Tec Security Armor#1');
    expect(Object.keys((await app.state()).eq)).toContain('kit:Vault Jumpsuit#1');
    await page.locator('tr', { hasText: 'T-45 Power Armor Chest Piece' }).locator('[data-eq]').click();
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['8', '7', '9']);
    expect(await app.stat('Carry')).toBe('260 lb'); // STR 11
    expect(await app.stat('Melee bonus')).toBe('+3 CD');
    await expect(page.locator('#pa')).toContainText('14/14');
    // a hit that does 5+ after DR damages the piece
    await page.fill('#padmg', '14');
    await page.selectOption('#paloc', '1');
    await page.click('#pahit');
    await expect(page.locator('#pa')).toContainText('14 − 8 DR = 6');
    await expect(page.locator('#pa')).toContainText('Damaged');
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['0', '1', '2']); // falls back to the jumpsuit
    await page.click('[data-parep]');
    await expect.poll(async () => (await app.dr())['Torso']).toEqual(['8', '7', '9']);
    // unpowered: normal STR
    await page.locator('#papow').setChecked(false, { force: true });
    expect(await app.stat('Carry')).not.toBe('260 lb');
    // taking the frame off takes the pieces with it
    await page.locator('tr', { hasText: 'Power Armor Frame' }).locator('[data-uneq]').click();
    expect(Object.keys((await app.state()).eq).filter((k) => k.startsWith('add:'))).toHaveLength(0);
  });
});
