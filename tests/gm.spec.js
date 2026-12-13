// GM tools: roll tables, giving results to the character, the encounter tracker, errata notes.
const { test, expect, vaultDweller } = require('./helpers');

const gm = (extra = {}) => vaultDweller({ mode: 'gm', gmPrev: 'play', ...extra });
const foes = (page) => page.evaluate(() => [...document.querySelectorAll('.foe')].map((c) => ({ id: c.id.slice(2), name: c.querySelector('h3').innerText.trim() })));

test.describe('GM tools — roll tables', () => {
  test('GM tools open from Play and Build, and go back', async ({ app, page }) => {
    await app.open(vaultDweller());
    await page.click('#gmopen');
    await expect(page.locator('#htitle')).toHaveText('GM tools');
    for (const t of ['camp', 'loot', 'enc', 'combat', 'surv', 'chars']) await expect(page.locator(`[data-gtab="${t}"]`)).toBeVisible();
    await page.click('#gmback');
    await expect(page.locator('[data-tab="weapons"]')).toBeVisible();
    await app.open();
    await page.click('#gmopen');
    await expect(page.locator('#gmback')).toHaveText('Back to building');
  });

  test('every table rolls without errors', async ({ app, page }) => {
    await app.open(gm());
    for (const t of ['loot', 'enc', 'combat', 'surv', 'chars']) {
      await app.gmTab(t);
      const buttons = page.locator('[data-groll]');
      const n = await buttons.count();
      expect(n, `tables on ${t}`).toBeGreaterThan(0);
      for (let i = 0; i < n; i++) {
        const b = buttons.nth(i);
        const id = await b.getAttribute('data-groll');
        await b.click();
        const card = page.locator(`[data-groll="${id}"]`).locator('xpath=ancestor::*[contains(@class,"card")][1]');
        await expect(card, `table ${id}`).toContainText('Rolled');
      }
    }
  });

  test('tapping a row picks it', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'surv' }));
    await page.click('[data-gopen="disease"] summary');
    await page.click('tr[data-gpick="disease"][data-gi="0"]');
    await expect(page.locator('tr[data-gpick="disease"][data-gi="0"]')).toHaveClass(/hit/);
  });

  test('roll results can be added to the character', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'loot' }));
    await page.click('[data-groll="ammo"]');
    const card = page.locator('[data-groll="ammo"]').locator('xpath=ancestor::*[contains(@class,"card")][1]');
    const text = await card.innerText();
    const m = text.match(/Rolled \d+\s+(.+?) \((\d+)\)/);
    expect(m, text).not.toBeNull();
    await page.click('[data-ggive="ammo"]');
    await page.click('#gmback');
    await expect(page.locator('#weapons').locator('xpath=following::*[contains(.,"Ammo")][1]')).toBeVisible();
    const s = await app.state();
    expect(JSON.stringify(s)).toContain(m[1].replace(/ Ammo$/, '').replace(/ rounds?$/i, ''));
  });

  test('errata icons expand an explanation', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'enc' }));
    const icon = page.locator('[data-info]').first();
    await expect(icon).toHaveAttribute('aria-expanded', 'false');
    await icon.click();
    await expect(page.locator('.errnote').first()).toContainText('Errata');
    await page.locator('[data-info]').first().click();
    await expect(page.locator('.errnote')).toHaveCount(0);
  });
});

test.describe('GM tools — encounter tracker', () => {
  test('adds numbered enemies in initiative order with Body/Mind stats, no pre-computed TN', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Radroach');
    await page.fill('#fcount', '2');
    await page.click('#fadd');
    await page.selectOption('#fsel', 'Deathclaw');
    await page.click('#fadd');
    const list = await foes(page);
    expect(list.map((f) => f.name)).toEqual(['Deathclaw', 'Radroach 1', 'Radroach 2']);
    const card = page.locator(`#f-${list[0].id}`);
    for (const l of ['Body', 'Mind', 'Melee', 'Guns', 'Other']) await expect(card).toContainText(l);
    await expect(card.locator('.atk')).not.toContainText(/\bTN \d/);
  });

  test('crit ranges: creatures crit at or under Melee/Guns, Other on a 1; characters on tagged skills', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Deathclaw');
    await page.click('#fadd');
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const list = await foes(page);
    const claw = page.locator(`#f-${list.find((f) => f.name === 'Deathclaw').id}`);
    const cells = await claw.locator('.bmrow > div').evaluateAll((d) => d.map((x) => x.innerText.replace(/\s+/g, ' ').trim()));
    const melee = cells.find((c) => c.startsWith('Melee'));
    const n = +melee.split(' ')[1];
    expect(melee).toBe(`Melee ${n} crit 1–${n}`);
    expect(cells.find((c) => c.startsWith('Other'))).toMatch(/crit 1$/);
    expect(cells.find((c) => c.startsWith('Body'))).not.toContain('crit');
    const raider = page.locator(`#f-${list.find((f) => f.name === 'Raider').id}`);
    const sk = await raider.locator('.tn.sk').innerText();
    for (const m of sk.matchAll(/(\d+) tag crit 1–(\d+)/g)) expect(m[2]).toBe(m[1]);
    expect(sk).toMatch(/tag crit 1–\d/);
  });

  test('damage subtracts DR, immunity is respected, enemies can be defeated', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Radscorpion');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    const card = page.locator(`#f-${id}`);
    await page.fill(`#fd-${id}`, '10');
    await page.selectOption(`#ft-${id}`, '3'); // poison
    await page.click(`[data-fhit="${id}"]`);
    await expect(card.locator('[role=status]')).toContainText('immune');
    await expect(card.locator('output')).toContainText('21');
    await page.fill(`#fd-${id}`, '10');
    await page.selectOption(`#ft-${id}`, '0');
    await page.click(`[data-fhit="${id}"]`);
    await expect(card.locator('[role=status]')).toContainText(/10 Physical − \d+ DR = \d+ damage/);
    await page.click(`[data-fhp="${id}"][data-v="-1"]`);
    await page.fill(`#fd-${id}`, '99');
    await page.click(`[data-fhit="${id}"]`);
    await expect(card.locator('[role=status]')).toContainText('Defeated!');
  });

  test('location-based DR for raiders', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    await page.selectOption(`#fl-${id}`, { label: 'Aimed: Head' });
    await page.fill(`#fd-${id}`, '3');
    await page.click(`[data-fhit="${id}"]`);
    await expect(page.locator(`#f-${id} [role=status]`)).toContainText('Aimed at Head. 3 Physical − 0 DR (head) = 3 damage.');
    await expect(page.locator(`#fl-${id}`)).toHaveValue(''); // aiming is per attack: back to rolling
  });

  test('hits roll a d20 hit location by default (core table)', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    const table = [[2, 'Head'], [8, 'Torso'], [11, 'Left arm'], [14, 'Right arm'], [17, 'Left leg'], [20, 'Right leg']];
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      await page.fill(`#fd-${id}`, '0');
      await page.click(`[data-fhit="${id}"]`);
      const log = await page.locator(`#f-${id} [role=status]`).innerText();
      const m = log.match(/^Location d20 (\d+): ([A-Za-z ]+)\./);
      expect(m, log).not.toBeNull();
      const r = +m[1];
      expect(r).toBeGreaterThanOrEqual(1);
      expect(r).toBeLessThanOrEqual(20);
      expect(m[2]).toBe(table.find(([hi]) => r <= hi)[1]);
      seen.add(m[1]);
      // DR follows the rolled location: raiders have 1 on arms and torso, 0 on head and legs
      expect(log).toContain(/arm|Torso/.test(m[2]) ? '− 1 DR' : '− 0 DR');
    }
    expect(seen.size).toBeGreaterThan(1); // it really rolls
  });

  test('Mister Handy uses its own hit location table', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Mister Handy');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    const opts = await page.locator(`#fl-${id} option`).allInnerTexts();
    expect(opts).toEqual(['Roll location', 'Aimed: Optics', 'Aimed: Main body', 'Aimed: Arm 1', 'Aimed: Arm 2', 'Aimed: Arm 3', 'Aimed: Thruster']);
    await page.fill(`#fd-${id}`, '1');
    await page.click(`[data-fhit="${id}"]`);
    await expect(page.locator(`#f-${id} [role=status]`)).toContainText(/^Location d20 \d+: (Optics|Main body|Arm [123]|Thruster)\./);
  });

  test('loot rolls and goes to the character; XP is awarded once', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Raider');
    await page.click('#fadd');
    const [{ id }] = await foes(page);
    await page.fill(`#fd-${id}`, '50');
    await page.click(`[data-fhit="${id}"]`);
    await page.click(`[data-froll="${id}"]`);
    await expect(page.locator(`#f-${id} .lootbox`)).toBeVisible();
    const give = page.locator(`[data-loot="${id}"]:not([disabled])`);
    const n = await give.count();
    for (let i = 0; i < n; i++) await page.locator(`[data-loot="${id}"]:not([disabled])`).first().click();
    await expect(page.locator(`[data-loot="${id}"]:not([disabled])`)).toHaveCount(0);
    await page.click('#encxp');
    const xp = (await app.state()).xp;
    expect(xp).toBeGreaterThan(0);
    await expect(page.locator('#encxp')).toBeDisabled(); // no double award
    await expect(page.locator('#encxp')).toContainText('XP added');
  });

  test('custom enemies, remove and two-tap clear', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.click('summary:has-text("Add a custom enemy")');
    await page.fill('#cf_n', 'Big Bad');
    await page.fill('#cf_hp', '30');
    await page.fill('#cf_i', '9');
    await page.fill('#cf_bm0', '8');
    await page.fill('#cf_dr0', '2');
    await page.click('#cfadd');
    let list = await foes(page);
    expect(list.map((f) => f.name)).toContain('Big Bad');
    await page.fill(`#fd-${list[0].id}`, '5');
    await page.click(`[data-fhit="${list[0].id}"]`);
    await expect(page.locator(`#f-${list[0].id} output`)).toContainText('27');
    await page.selectOption('#fsel', 'Radroach');
    await page.click('#fadd');
    list = await foes(page);
    await page.click(`[data-frm="${list[1].id}"]`);
    expect((await foes(page)).length).toBe(1);
    await page.click('#encclear');
    await expect(page.locator('#encclear')).toHaveText('Tap again to clear');
    await page.click('#encclear');
    expect((await foes(page)).length).toBe(0);
  });

  test('encounter survives a reload', async ({ app, page }) => {
    await app.open(gm({ gmTab: 'combat' }));
    await page.selectOption('#fsel', 'Mole Rat');
    await page.click('#fadd');
    await page.reload();
    expect((await foes(page)).map((f) => f.name)).toEqual(['Mole Rat']);
  });
});
