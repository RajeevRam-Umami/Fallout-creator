// Campaign sync: player joins with a code, GM sees the roster and sends items.
// Runs against the in-memory fake server in mock-supabase.js (same rules as supabase/schema.sql).
const { test, expect, vaultDweller, APP_URL, wire } = require('./helpers');

async function gmPage(browser, server) {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  const errors = await wire(page, server);
  await page.goto(APP_URL);
  await page.click('#gmopen');
  await page.click('[data-gtab="camp"]');
  return { page, errors, ctx };
}

async function createCampaign(gm) {
  await gm.page.fill('#gname', 'Test Run');
  await gm.page.click('#gcreate');
  await expect(gm.page.locator('#gmroom')).toContainText('GM-');
  return gm.page.evaluate(() => JSON.parse(localStorage.getItem('fo2d20-gm-v1')));
}

async function join(app, page, code) {
  await app.open(vaultDweller({ tab: 'sheet' }));
  await page.fill('#campcode', code);
  await page.click('#campjoin');
  await expect(page.locator('#campcard')).toContainText(code.toUpperCase(), { timeout: 8000 });
}

const claim = (page) => page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')));

test.describe('Campaign sync', () => {
  test.describe.configure({ timeout: 45000 });

  test('GM creates a campaign and gets a player code and a GM code', async ({ browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    expect(G.code).toMatch(/^[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(G.gm).toMatch(/^GM-[A-Z2-9]{4}-[A-Z2-9]{4}-[A-Z2-9]{4}$/);
    expect(server.db.campaigns.size).toBe(1);
    expect([...server.db.campaigns.values()][0].name).toBe('Test Run');
    expect(gm.errors).toEqual([]);
  });

  test('player joins; GM sees the character with live stats', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code.toLowerCase()); // codes are case-insensitive
    await expect(page.locator('#campcard')).toContainText('Synced at');
    await expect(page.locator('#campcard h3')).toHaveText('Test Run');
    expect(server.db.characters.size).toBe(1);
    await page.click('[data-hp="-1"]');
    await expect.poll(() => [...server.db.characters.values()][0].data.hp, { timeout: 6000 }).toBe(10);
    await gm.page.click('#grefresh');
    const card = gm.page.locator('.pcard', { hasText: 'Ace' });
    await expect(card).toContainText('10 / 11');
    await expect(card).toContainText('Vault Dweller');
    expect(gm.errors).toEqual([]);
  });

  test('GM sends an item, caps and XP; the player receives them', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await gm.page.click('#grefresh');
    const id = [...server.db.characters.keys()][0];
    const send = async (value, q) => {
      const n = server.db.gifts.length;
      // a background roster refresh can repaint mid-way, so set the form until it sticks
      await expect(async () => {
        await gm.page.selectOption(`#ps-${id}`, value);
        await gm.page.fill(`#pq-${id}`, String(q));
        await expect(gm.page.locator(`#ps-${id}`)).toHaveValue(value, { timeout: 200 });
        await expect(gm.page.locator(`#pq-${id}`)).toHaveValue(String(q), { timeout: 200 });
      }).toPass();
      await gm.page.click(`[data-psend="${id}"]`);
      // wait for the send and the roster refresh that follows it to finish repainting
      await expect.poll(() => server.db.gifts.length).toBe(n + 1);
      await expect(gm.page.locator('#toast')).toContainText('Sent');
      await gm.page.waitForTimeout(300);
    };
    await send('Items|Stimpak', 2);
    await send('Caps|Caps', 50);
    await send('XP|XP', 120);
    expect(server.db.gifts.map((g) => g.label)).toEqual(['2 × Stimpak', '50 caps', '+120 XP']);
    await claim(page);
    await expect.poll(async () => (await app.state()).xp).toBe(120);
    const s = await app.state();
    expect(s.capsAdj).toBe(50);
    expect(JSON.stringify(s)).toContain('Stimpak');
    expect(s.giftLog.length).toBe(3);
    expect(server.db.gifts.every((g) => g.claimed)).toBe(true);
    await claim(page); // claiming twice gives nothing extra
    await page.waitForTimeout(300);
    expect((await app.state()).xp).toBe(120);
  });

  test('GM loot and roll tables go to the chosen player', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await gm.page.click('#grefresh');
    const id = [...server.db.characters.keys()][0];
    await gm.page.click(`[data-ptarget="${id}"]`);
    await gm.page.click('[data-gtab="loot"]');
    await expect(gm.page.locator('#gtarget')).toHaveValue(id);
    await gm.page.click('[data-groll="ammo"]');
    await gm.page.click('[data-ggive="ammo"]');
    await expect.poll(() => server.db.gifts.length).toBeGreaterThan(0);
    expect(server.db.gifts[0].payload.src).toBe('table');
    await claim(page);
    await expect.poll(async () => ((await app.state()).giftLog || []).length).toBeGreaterThan(0);
  });

  test('wrong codes are rejected', async ({ app, page, browser, server }) => {
    await app.open(vaultDweller({ tab: 'sheet' }));
    await page.fill('#campcode', 'ZZZZ-ZZZZ');
    await page.click('#campjoin');
    await expect(page.locator('#campcard [role=status]')).toBeVisible({ timeout: 8000 });
    expect((await app.state()).sync).toBeFalsy();
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    if (await gm.page.locator('#gcodesok').isVisible()) await gm.page.click('#gcodesok');
    await expect(gm.page.locator('#gclose')).toBeVisible();
    await gm.page.click('#gclose');
    await gm.page.click('#gclose');
    await gm.page.fill('#gcode', G.code);
    await gm.page.fill('#ggm', 'GM-AAAA-AAAA-AAAA');
    await gm.page.click('#gopen');
    await expect(gm.page.locator('#gmroom')).toContainText('don’t match');
    await expect(gm.page.locator('#gcode')).toHaveValue(G.code); // typed codes survive the error repaint
    await gm.page.fill('#ggm', G.gm.toLowerCase());
    await gm.page.click('#gopen');
    await expect(gm.page.locator('#grefresh')).toBeVisible();
  });

  test('a character’s secret protects it from being overwritten', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    const id = [...server.db.characters.keys()][0];
    const res = await page.evaluate(
      async ([code, id]) => {
        const r = await fetch('https://hwwmftxnpawtkbuxaetf.supabase.co/rest/v1/rpc/save_character', {
          method: 'POST',
          headers: { apikey: 'x', 'content-type': 'application/json' },
          body: JSON.stringify({
            p_code: code,
            p_id: id,
            p_secret: 'someone-else-secret-123',
            p_name: 'Hijack',
            p_data: {},
          }),
        });
        return r.status;
      },
      [G.code, id],
    );
    expect(res).toBe(400);
    expect(server.db.characters.get(id).name).toBe('Ace');
  });

  test('player leaves (two taps); GM can remove a player', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await page.click('#campleave');
    await expect(page.locator('#campleave')).toHaveText('Tap again to leave');
    await page.click('#campleave');
    await expect(page.locator('#campjoin')).toBeVisible();
    await expect.poll(() => server.db.characters.size).toBe(0);
    await page.fill('#campcode', G.code);
    await page.click('#campjoin');
    await expect.poll(() => server.db.characters.size).toBe(1);
    await gm.page.click('#grefresh');
    const id = [...server.db.characters.keys()][0];
    await gm.page.click(`[data-prm="${id}"]`);
    await gm.page.click(`[data-prm="${id}"]`);
    await expect(gm.page.locator('.pcard')).toHaveCount(0);
  });

  test('fresh browser (e.g. incognito): a new player can join from Build step 1', async ({
    app,
    page,
    browser,
    server,
  }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await app.open(); // no character yet
    await page.click('#campcard summary');
    await page.fill('#campcode', G.code);
    await page.click('[data-o="vault"]'); // a re-render must not lose the typed code
    await expect(page.locator('#campcode')).toHaveValue(G.code);
    await page.click('#campjoin');
    await expect(page.locator('#campcard')).toContainText(G.code, { timeout: 8000 });
    await expect.poll(() => server.db.characters.size).toBe(1);
    await page.fill('#nm', 'Newbie');
    await expect.poll(() => [...server.db.characters.values()][0].name, { timeout: 6000 }).toBe('Newbie');
    await page.click('[data-go="1"]');
    await expect(page.locator('#campcard')).toHaveCount(0); // only shown on step 1 and the Play sheet
  });

  test('typing a player code into the GM form explains what to do, and Join as a player gets there', async ({
    app,
    page,
    server,
  }) => {
    await app.open();
    await page.click('#gmopen');
    await page.click('[data-gtab="camp"]');
    await page.fill('#gcode', 'ABCD-EFGH');
    await page.click('#gopen');
    await expect(page.locator('#gmroom')).toContainText('needs the GM code too');
    await page.fill('#ggm', 'WXYZ-2345');
    await page.click('#gopen');
    await expect(page.locator('#gmroom')).toContainText('GM codes start with GM-');
    expect(server.calls).not.toContain('gm_check'); // no server round trip for an obviously wrong code
    await page.click('#gasplayer');
    await expect(page.locator('#campcode')).toBeVisible();
    await expect(page.locator('#campcode')).toBeFocused();
  });

  test('another device picks up a campaign character with just the player code', async ({
    app,
    page,
    browser,
    server,
  }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await page.click('[data-hp="-1"]');
    await expect.poll(() => [...server.db.characters.values()][0].save?.hpCur, { timeout: 6000 }).toBe(10);
    const id = [...server.db.characters.keys()][0];
    // the full save goes to the server, but never this device's secret
    expect([...server.db.characters.values()][0].save.sync).toBeUndefined();

    const ctx = await browser.newContext();
    const other = await ctx.newPage();
    const errors = await wire(other, server);
    await other.goto(APP_URL);
    await other.click('#campcard summary');
    await other.fill('#campcode', G.code);
    await other.click('#campshow');
    await expect(other.locator('.camplist')).toContainText('Ace');
    await other.click(`[data-playas="${id}"]`);
    await expect(other.locator('#htitle')).toHaveText('Ace');
    await expect(other.locator('#bar')).toContainText('10');
    await other.click('[data-tab="sheet"]');
    await expect(other.locator('#campcard h3')).toHaveText('Test Run');
    // both devices can keep saving the same character
    await other.click('[data-hp="-1"]');
    await expect.poll(() => [...server.db.characters.values()][0].data.hp, { timeout: 6000 }).toBe(9);
    await page.fill('#notes', 'From the first device');
    await expect
      .poll(() => [...server.db.characters.values()][0].save.notes, { timeout: 6000 })
      .toBe('From the first device');
    expect(server.db.characters.size).toBe(1);
    expect(errors).toEqual([]);
    await ctx.close();
  });

  test('the device remembers its campaigns: a new character can switch back to the old one', async ({
    app,
    page,
    browser,
    server,
  }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await expect.poll(() => [...server.db.characters.values()][0]?.save?.name, { timeout: 6000 }).toBe('Ace');
    const id = [...server.db.characters.keys()][0];
    await page.click('#wipe');
    await page.click('#wipe');
    await expect(page.locator('#htitle')).toHaveText('Build your wasteland survivor');
    const known = page.locator(`[data-known="${G.code}"]`);
    await expect(known).toContainText('Test Run');
    await known.locator('summary').click();
    await page.click(`[data-playas="${id}"]`);
    await expect(page.locator('#htitle')).toHaveText('Ace');
    expect((await app.state()).sync.code).toBe(G.code);
  });

  test('GM changes the player code: players are signed out and rejoin as the same character', async ({
    app,
    page,
    browser,
    server,
  }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await expect(page.locator('#campcard')).toContainText('Synced at');
    const id = [...server.db.characters.keys()][0];

    await gm.page.click('#gchange summary');
    await gm.page.fill('#gnewcode', 'vault-111');
    await gm.page.click('#gchangego');
    await expect(gm.page.locator('#gchangego')).toHaveText('Tap again: every player is signed out');
    await gm.page.click('#gchangego');
    await expect(gm.page.locator('#gmroom')).toContainText('The player code is now VAULT-111');
    await expect(gm.page.locator('#gmroom .pill.gold').first()).toHaveText('VAULT-111');
    expect((await gm.page.evaluate(() => JSON.parse(localStorage.getItem('fo2d20-gm-v1')))).code).toBe(
      'VAULT-111',
    );
    await expect(gm.page.locator('.pcard', { hasText: 'Ace' })).toBeVisible(); // characters stay

    // the player's next check finds the old code gone
    await claim(page);
    await expect(page.locator('#campkicked')).toContainText('Test Run');
    expect((await app.state()).sync).toBeNull();

    await page.fill('#campcode', G.code);
    await page.click('#campjoin');
    await expect(page.locator('#campcard')).toContainText('No campaign with that code');
    await page.fill('#campcode', 'vault-111');
    await page.click('#campjoin');
    await expect(page.locator('#campcard')).toContainText('Synced at', { timeout: 8000 });
    expect(server.db.characters.size).toBe(1);
    expect((await app.state()).sync.id).toBe(id);
    await page.click('[data-hp="-1"]');
    await expect.poll(() => server.db.characters.get(id).data.hp, { timeout: 6000 }).toBe(10);
    expect(gm.errors).toEqual([]);
  });

  test('GM code changes are validated', async ({ browser, server }) => {
    const gm = await gmPage(browser, server);
    await createCampaign(gm);
    await gm.page.click('#gchange summary');
    await gm.page.fill('#gnewcode', 'no');
    await gm.page.click('#gchangego');
    await gm.page.click('#gchangego');
    await expect(gm.page.locator('#gmroom')).toContainText('Codes are 4–20 letters');
    await gm.page.click('#gchangego');
    await gm.page.click('#gchangego'); // blank: a random code
    await expect(gm.page.locator('#gmroom')).toContainText(/The player code is now [A-Z2-9]{4}-[A-Z2-9]{4}/);
  });

  test('a GM who also plays on the same device sees their character once in the loot list', async ({
    app,
    page,
    browser,
    server,
  }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await page.click('#gmopen');
    await page.click('[data-gtab="camp"]');
    await page.fill('#gcode', G.code);
    await page.fill('#ggm', G.gm);
    await page.click('#gopen');
    await expect(page.locator('.pcard', { hasText: 'Ace' })).toBeVisible();
    await page.click('[data-gtab="loot"]');
    await expect(page.locator('#gtarget option')).toHaveText(['Ace (this device)']);
  });

  test('the header Characters menu picks up a campaign character', async ({ app, page, browser, server }) => {
    const gm = await gmPage(browser, server);
    const G = await createCampaign(gm);
    await join(app, page, G.code);
    await expect.poll(() => [...server.db.characters.values()][0]?.save?.name, { timeout: 6000 }).toBe('Ace');
    const id = [...server.db.characters.keys()][0];
    await page.click('#charmenu');
    await expect(page.locator(`#charmenu-panel [data-menucamp="${G.code}"]`)).toContainText('Playing now');
    await page.click('#charmenu'); // closes
    await expect(page.locator('#charmenu-panel')).toHaveCount(0);
    await page.click('#wipe');
    await page.click('#wipe');
    await page.click('#charmenu');
    await page.locator(`#charmenu-panel [data-playas="${id}"]`).click();
    await expect(page.locator('#htitle')).toHaveText('Ace');
    await expect(page.locator('#charmenu-panel')).toHaveCount(0);
    await page.click('#charmenu');
    await page.click('#charmenu-join');
    await expect(page.locator('#campcard')).toBeVisible();
  });
});
