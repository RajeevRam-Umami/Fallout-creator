// Saving, loading and the editable PDF sheet.
const fs = require('fs');
const { PDFDocument } = require('pdf-lib');
const { test, expect, vaultDweller } = require('./helpers');

async function download(page, click) {
  const [d] = await Promise.all([page.waitForEvent('download'), page.click(click)]);
  const p = await d.path();
  return { name: d.suggestedFilename(), bytes: fs.readFileSync(p) };
}

async function pdfFields(bytes) {
  const doc = await PDFDocument.load(bytes);
  const out = {};
  for (const f of doc.getForm().getFields()) {
    const n = f.getName();
    try {
      out[n] = f.getText ? f.getText() || '' : f.isChecked ? f.isChecked() : '';
    } catch {
      out[n] = '';
    }
  }
  return { out, pages: doc.getPageCount() };
}

test.describe('Save and load', () => {
  test('save code round-trips a character', async ({ app, page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']).catch(() => {});
    await app.open(vaultDweller({ tab: 'sheet', name: 'Roundtrip', xp: 42 }));
    await page.click('#json');
    await expect(page.locator('#codetxt')).not.toHaveValue('');
    const code = await page.locator('#codetxt').inputValue();
    await page.click('#wipe');
    await expect(page.locator('#wipe')).toHaveText('Tap again to wipe this character'); // two-tap guard
    await page.click('#wipe');
    await expect(page.locator('#steps')).toBeVisible();
    await expect.poll(async () => (await app.state())?.name || '').toBe('');
    await page.click('#loadhdr'); // Build mode header button

    await page.fill('#loadtxt', code);
    await page.click('#loadgo');
    await expect.poll(async () => (await app.state()).name).toBe('Roundtrip');
    expect((await app.state()).xp).toBe(42);
  });

  test('bad save code shows an error and keeps the character', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'sheet' }));
    await page.click('#load');
    await page.fill('#loadtxt', 'not a save code');
    await page.click('#loadgo');
    await expect(page.locator('#status')).toContainText('doesn’t look like a save code');
    expect((await app.state()).name).toBe('Ace');
  });

  test('save to file and load from file', async ({ app, page }, info) => {
    await app.open(vaultDweller({ tab: 'sheet', name: 'Filer' }));
    const f = await download(page, '#savefile');
    expect(f.name).toMatch(/\.json$/);
    const saved = JSON.parse(f.bytes.toString());
    expect(JSON.stringify(saved)).toContain('Filer');
    const tmp = info.outputPath('save.json');
    fs.writeFileSync(tmp, f.bytes);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.click('#loadhdr');
    await page.setInputFiles('#loadfile', tmp);
    await expect.poll(async () => (await app.state())?.name).toBe('Filer');
  });

  test('old saves without mode fields migrate: complete → Play, incomplete → Build', async ({
    app,
    page,
  }) => {
    const old = vaultDweller();
    for (const k of ['mode', 'tab', 'played']) delete old[k];
    await app.open(old);
    await expect(app.weapon('10mm Pistol')).toContainText('TN 9');
    const draft = vaultDweller({ pack: '', step: 3 });
    for (const k of ['mode', 'tab', 'played']) delete draft[k];
    await app.open(draft);
    await expect(page.locator('#steps')).toBeVisible();
  });
});

test.describe('PDF sheet', () => {
  test('downloads a fillable PDF with the character filled in', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'sheet', name: 'Sheet Test' }));
    const f = await download(page, '#pdf');
    expect(f.name).toMatch(/\.pdf$/);
    expect(f.bytes.subarray(0, 5).toString()).toBe('%PDF-');
    const { out, pages } = await pdfFields(f.bytes);
    expect(pages).toBeGreaterThanOrEqual(1);
    const names = Object.keys(out);
    expect(names.length).toBeGreaterThan(40);
    const all = Object.values(out).join(' | ');
    expect(all).toContain('Sheet Test');
    expect(all).toContain('10mm Pistol');
    expect(all).toContain('Small Guns');
    expect(all).toContain('Ghost');
    await expect(page.locator('#status')).toContainText(/PDF/i);
  });

  test('Download updated PDF after a level up', async ({ app, page }) => {
    await app.open(vaultDweller({ tab: 'level' }));
    await page.click('#lvms');
    await page.click('[data-lu="hp"]');
    await page.click('[data-lu="skip"]');
    await page.click('[data-lu="skip"]');
    await page.click('[data-lu="finish"]');
    const f = await download(page, '#pdf2');
    const { out } = await pdfFields(f.bytes);
    expect(Object.values(out).join(' | ')).toMatch(/\b12\b/); // new max HP
  });
});
