// Shared test fixtures for the Fallout 2d20 creator.
// - Loads index.html straight from disk (no server needed)
// - Serves pdf-lib from node_modules instead of the CDN, and blanks Google Fonts
// - Seeds Math.random so dice rolls are repeatable
// - Replaces the Supabase campaign server with an in-memory fake (see mock-supabase.js)
// - Fails any test whose page throws a JavaScript error
const base = require('@playwright/test');
const path = require('path');
const { pathToFileURL } = require('url');
const { createMockServer } = require('./mock-supabase');

const APP_URL = pathToFileURL(path.join(__dirname, '..', 'index.html')).href;
const PDFLIB = require.resolve('pdf-lib/dist/pdf-lib.min.js');
const KEY = 'fo2d20-creator-v1';
const GKEY = 'fo2d20-gm-v1';

const SEEDED_RANDOM = (seed) => `(() => {
  let s = ${seed} >>> 0;
  Math.random = () => { s |= 0; s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
})();`;

async function wire(page, server, { seed = 42 } = {}) {
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(SEEDED_RANDOM(seed));
  await page.route('**/*', async (route) => {
    const url = route.request().url();
    if (url.includes('pdf-lib'))
      return route.fulfill({ path: PDFLIB, contentType: 'application/javascript' });
    if (url.includes('fonts.googleapis') || url.includes('fonts.gstatic'))
      return route.fulfill({ body: '', contentType: 'text/css' });
    if (url.includes('.supabase.co/')) return server.handle(route);
    if (url.startsWith('file:')) return route.continue();
    return route.abort();
  });
  return errors;
}

const test = base.test.extend({
  server: async ({}, use) => {
    await use(createMockServer());
  },
  app: async ({ page, server }, use) => {
    const errors = await wire(page, server);
    const app = {
      page,
      errors,
      url: APP_URL,
      async open(state, gm) {
        await page.goto(APP_URL);
        await page.evaluate(() => localStorage.clear());
        if (state || gm) {
          await page.evaluate(
            ([k, s, gk, g]) => {
              if (s) localStorage.setItem(k, JSON.stringify(s));
              if (g) localStorage.setItem(gk, JSON.stringify(g));
            },
            [KEY, state, GKEY, gm],
          );
        }
        await page.reload();
      },
      state: () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), KEY),
      gmState: () => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), GKEY),
      bar: () =>
        page
          .locator('#bar')
          .innerText()
          .then((t) => t.replace(/\s+/g, ' ')),
      /** value shown in the stats bar for a label, e.g. stat('Initiative') -> '12' */
      stat: (label) =>
        page.evaluate((l) => {
          const s = [...document.querySelectorAll('#bar .stat')].find(
            (x) => x.querySelector('span').textContent.trim() === l,
          );
          return s ? s.querySelector('b').textContent.trim() : null;
        }, label),
      toast: () => page.locator('#toast').innerText(),
      /** text of the weapon card whose heading contains `name` */
      weapon: (name) => page.locator('.wcard', { hasText: name }).first(),
      /** choose the first <option> whose text matches `re` (works inside closed <details>) */
      async pick(sel, re) {
        const v = await page.locator(sel).evaluate((el, src) => {
          const r = new RegExp(src);
          const o = [...el.options].find((x) => r.test(x.textContent));
          return o ? o.value : null;
        }, re.source);
        if (v === null) throw new Error(`no option matching ${re} in ${sel}`);
        await page.locator(sel).selectOption(v, { force: true });
      },
      /** DR table as {Head:[phys,energy,rad], ...} */
      dr: () =>
        page.evaluate(() => {
          const o = {};
          const t = [...document.querySelectorAll('table')].find(
            (x) => /Physical/.test(x.textContent) && /Left arm/.test(x.textContent) && x.offsetParent,
          );
          t &&
            t.querySelectorAll('tr').forEach((r) => {
              const c = [...r.cells].map((x) => x.textContent.trim());
              if (c[0] !== 'Location') o[c[0]] = c.slice(1);
            });
          return o;
        }),
      tab: (t) => page.click(`[data-tab="${t}"]`),
      gmTab: (t) => page.click(`[data-gtab="${t}"]`),
    };
    await use(app);
    base.expect(errors, 'page threw JavaScript errors').toEqual([]);
  },
});

// A finished, valid level-1 Vault Dweller in Play mode.
// S6 P6 E6 C5 I6 A6 L5 -> HP 11, Defense 1, Initiative 12, Carry 210, Luck 5
function vaultDweller(extra = {}) {
  return Object.assign(
    {
      mode: 'play',
      tab: 'weapons',
      played: 1,
      step: 5,
      name: 'Ace',
      concept: '',
      origin: 'vault',
      traits: [],
      gifted: [],
      d: { STR: 1, PER: 1, END: 1, CHA: 0, INT: 1, AGI: 1, LCK: 0 },
      tags: ['Small Guns', 'Sneak', 'Medicine', 'Lockpick'],
      buy: {
        'Small Guns': 1,
        Sneak: 1,
        Medicine: 1,
        Lockpick: 1,
        Athletics: 3,
        Repair: 3,
        Science: 3,
        Survival: 2,
      },
      perks: ['Ghost'],
      pack: 'Vault-Tec Security',
      picks: {},
      rolls: {},
      trinket: '',
      notes: '',
      xp: 0,
      lv: [],
      lu: null,
    },
    extra,
  );
}

module.exports = { test, expect: base.expect, vaultDweller, APP_URL, KEY, GKEY, wire };
