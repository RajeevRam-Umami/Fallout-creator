// The editable PDF character sheet, built with pdf-lib (loaded on first use).
import { SKILLS } from '../data/attributes';
import { TRAITS } from '../data/origins';
import { PERKS } from '../data/perks';
import { damageResistanceTable, drSummary, equipSlots, locationNames, wornApparel } from './apparel';
import {
  attribute,
  characterLevel,
  currentOrigin,
  derivedStats,
  isRobot,
  isTagSkill,
  perkRank,
  skillRank,
  xpForLevel,
} from './character';
import { needsTrinket, startingGear } from './gear';
import { activeEffects, currentCaps, currentHP, itemInventory, weightInfo } from './inventory';
import { describeLevelUp } from './level-up';
import {
  downloadBlob,
  downloadErrorMessage,
  downloadsCapability,
  isStandalonePage,
  requestDownloads,
} from './save';
import { character, setSheetStatus } from './store';
import { ammoCount, ammoTypes, weaponSheetRows } from './weapons';

/** the character flattened into the values printed on the sheet */
export function sheetSummary() {
  const o = currentOrigin(),
    stats = derivedStats(),
    { pack, tag } = startingGear();
  const hand = isRobot()
    ? [
        ['Optics', '1-2'],
        ['Main body', '3-8'],
        ['Arm 1', '9-11'],
        ['Arm 2', '12-14'],
        ['Arm 3', '15-17'],
        ['Thruster', '18-20'],
      ]
    : [
        ['Head', '1-2'],
        ['Torso', '3-8'],
        ['Left arm', '9-11'],
        ['Right arm', '12-14'],
        ['Left leg', '15-17'],
        ['Right leg', '18-20'],
      ];
  const tr =
    character.origin === 'surv'
      ? character.traits
          .map((t) => TRAITS.find((x) => x.id === t))
          .filter((t) => t.id !== 'perk')
          .map((t) => `${t.n}: ${t.g} Catch: ${t.b}`)
          .join('\n')
      : '';
  const caps = currentCaps();
  return {
    name: character.name,
    origin: o ? o.n : '',
    level: characterLevel(),
    xp: character.xp,
    xpNext: xpForLevel(characterLevel() + 1),
    special: stats.S,
    skills: SKILLS.map(([s, a]) => ({
      name: s,
      attr: a,
      tag: isTagSkill(s),
      rank: skillRank(s),
      tn: attribute(a) + skillRank(s),
    })),
    hp: stats.hp,
    hpNow: currentHP(),
    rads: character.rads || 0,
    luckPts: stats.luck,
    defense: stats.def,
    initiative: stats.init,
    melee: stats.melee ? '+' + stats.melee + ' CD' : '-',
    carry: stats.carry,
    caps,
    dr: { poison: stats.poison === 'Immune' ? 'Immune' : stats.poison },
    drLoc: damageResistanceTable().map((r) => ({
      phys: r.p,
      energy: r.e,
      rad: r.r === 'Immune' ? 'Imm.' : r.r,
    })),
    locations: hand,
    armorText: wornApparel()
      .map(
        (w) =>
          `${w.a.n}${w.s != null && equipSlots(w.a)[0] != null ? ' (' + locationNames()[w.s] + ')' : ''}: ${drSummary(w.a)}`,
      )
      .join('\n'),
    weapons: weaponSheetRows(),
    traitText: o ? `${o.trait}\n${o.tt}${tr ? '\n\nSurvivor traits\n' + tr : ''}` : '',
    perksText:
      [...new Set([...character.perks, ...character.lv.map((e) => e.perk).filter(Boolean)])]
        .map((n) => {
          const p = PERKS.find((x) => x[0] === n);
          return `${n} (rank ${perkRank(n)}/${p[1]}): ${p[3]}`;
        })
        .join('\n\n') +
      (character.lv.length
        ? '\n\nLEVEL LOG\n' + character.lv.map((e) => `L${e.to}: ${describeLevelUp(e)}`).join('\n')
        : ''),
    gearText: (() => {
      const L = itemInventory().filter((i) => i.q > 0);
      const tools = L.filter((i) => !i.it || i.it.cat === 'tool').map(
        (i) =>
          (i.q > 1 ? i.q + ' × ' : '') +
          i.n +
          (i.it && i.it.e.note ? ' (' + i.it.e.note + ')' : '') +
          (i.it && i.it.e.pack ? ' (+' + i.it.e.pack + '×STR carry)' : ''),
      );
      return [
        ...tools,
        ...(character.trinket && needsTrinket()
          ? [
              '',
              'Trinket: ' +
                character.trinket +
                ' (once per quest, out of combat, reflect on it to regain 1 Luck Point)',
            ]
          : []),
        '',
        'Carrying ' + Math.round(weightInfo().total) + ' / ' + stats.carry + ' lb',
      ].join('\n');
    })(),
    ammoText: [
      ...ammoTypes().map((t) => t + ': ' + ammoCount(t)),
      '',
      ...itemInventory()
        .filter((i) => i.q > 0 && i.it && i.it.cat !== 'tool')
        .map((i) => i.q + ' × ' + i.n),
    ].join('\n'),
    conditions: [
      ...activeEffects().map((f) => f.n + ' (' + (f.dur || 'active') + ')'),
      ...(character.addict || []).map((a) => 'Addicted: ' + a),
    ].join('\n'),
    notes: [character.concept, character.notes].filter(Boolean).join('\n\n'),
  };
}
let pdfLibPromise = null;
function loadPdfLib() {
  if ((window as any).PDFLib) return Promise.resolve((window as any).PDFLib);
  if (pdfLibPromise) return pdfLibPromise;
  const urls = [
    'https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    'https://unpkg.com/pdf-lib@1.17.1/dist/pdf-lib.min.js',
    'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js',
  ];
  pdfLibPromise = urls.reduce(
    (p, u) =>
      p.catch(
        () =>
          new Promise((res, rej) => {
            if ((window as any).PDFLib) return res((window as any).PDFLib);
            const s = document.createElement('script');
            s.src = u;
            const t = setTimeout(() => rej(new Error('timeout')), 12000);
            s.onload = () => {
              clearTimeout(t);
              (window as any).PDFLib ? res((window as any).PDFLib) : rej(new Error('no lib'));
            };
            s.onerror = () => {
              clearTimeout(t);
              rej(new Error('load failed'));
            };
            document.head.appendChild(s);
          }),
      ),
    Promise.reject(new Error('start')),
  );
  pdfLibPromise.catch(() => {
    pdfLibPromise = null;
  });
  return pdfLibPromise;
}
/** link to the built PDF when the host can't download it */
export let pdfFallbackUrl = '';
/** build the sheet and download it */
export async function downloadPdfSheet() {
  pdfFallbackUrl = '';
  setSheetStatus('Building PDF…');
  try {
    await loadPdfLib();
  } catch (e) {
    setSheetStatus('Couldn’t load the PDF tool — check your internet connection and try again.');
    return;
  }
  try {
    const bytes = await buildPdfSheet((window as any).PDFLib, sheetSummary());
    const fn =
      (character.name || 'character')
        .replace(/[^\w \-]/g, '')
        .trim()
        .replace(/\s+/g, ' ') + ' - Fallout sheet.pdf';
    const blob = new Blob([bytes], { type: 'application/pdf' });
    if (isStandalonePage()) {
      downloadBlob(blob, fn);
      setSheetStatus('Saved ' + fn + ' to your downloads.');
      return;
    }
    if (!downloadsCapability) await requestDownloads();
    if (downloadsCapability) {
      setSheetStatus('Check for a prompt to allow the download…');
      try {
        await downloadsCapability.save({ filename: fn, data: blob });
        setSheetStatus('Saved ' + fn + '.');
        return;
      } catch (e) {
        setSheetStatus(downloadErrorMessage(e));
        return;
      }
    }
    pdfFallbackUrl = URL.createObjectURL(blob);
    setSheetStatus('');
  } catch (e) {
    setSheetStatus('Could not build the PDF: ' + e.message);
  }
}
// Builds a fillable A4 character sheet. c = flat character summary.
async function buildPdfSheet(PDFLib, c) {
  const { PDFDocument, StandardFonts, rgb } = PDFLib;
  const doc = await PDFDocument.create();
  doc.setTitle((c.name || 'Character') + ' - Fallout 2d20 character sheet');
  const font = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const form = doc.getForm();
  const BLUE = rgb(0.11, 0.23, 0.42),
    GOLD = rgb(0.95, 0.76, 0.19),
    INK = rgb(0.1, 0.1, 0.12),
    LINE = rgb(0.62, 0.66, 0.74),
    PALE = rgb(0.94, 0.95, 0.98),
    WHITE = rgb(1, 1, 1);
  const W = 595,
    H = 842,
    M = 28;
  let n = 0;
  const S = (v) => (v === undefined || v === null ? '' : String(v));

  function page() {
    return doc.addPage([W, H]);
  }
  function txt(p, s, x, y, o: any = {}) {
    p.drawText(S(s), { x, y, size: o.size || 8, font: o.bold ? bold : font, color: o.color || INK });
  }
  function band(p, title, x, y, w) {
    p.drawRectangle({ x, y: y - 14, width: w, height: 14, color: BLUE });
    txt(p, title.toUpperCase(), x + 5, y - 10.5, { size: 8, bold: true, color: WHITE });
    return y - 14;
  }
  // text field; y is TOP edge
  function field(p, name, x, y, w, h, value, o: any = {}) {
    const f = form.createTextField(name + '_' + n++);
    if (o.multi) f.enableMultiline();
    if (o.center) f.setAlignment(1);
    f.setText(S(value));
    f.addToPage(p, {
      x,
      y: y - h,
      width: w,
      height: h,
      font,
      borderColor: LINE,
      borderWidth: 0.6,
      backgroundColor: o.bg || WHITE,
      textColor: INK,
    });
    f.setFontSize(o.size || (o.multi ? 8 : h > 18 ? 11 : 8));
    return f;
  }
  function box(p, name, label, x, y, w, h, value, o: any = {}) {
    txt(p, label, x, y - 8, { size: 6.5, bold: true, color: BLUE });
    field(p, name, x, y - 10, w, h, value, Object.assign({ center: true }, o));
  }
  function check(p, name, x, y, on) {
    const cb = form.createCheckBox(name + '_' + n++);
    cb.addToPage(p, {
      x,
      y: y - 9,
      width: 9,
      height: 9,
      borderColor: BLUE,
      borderWidth: 0.8,
      backgroundColor: WHITE,
      textColor: BLUE,
    });
    if (on) cb.check();
  }

  // ---------- PAGE 1 ----------
  const p = page();
  p.drawRectangle({ x: 0, y: H - 58, width: W, height: 58, color: BLUE });
  p.drawRectangle({ x: 0, y: H - 62, width: W, height: 4, color: GOLD });
  txt(p, 'WASTELAND CHARACTER SHEET', M, H - 26, { size: 15, bold: true, color: WHITE });
  txt(p, 'Fallout: The Roleplaying Game (2d20)', M, H - 40, { size: 8, color: GOLD });
  let y = H - 72;
  box(p, 'name', 'NAME', M, y, 200, 18, c.name, { center: false });
  box(p, 'origin', 'ORIGIN', M + 208, y, 150, 18, c.origin, { center: false });
  box(p, 'level', 'LEVEL', M + 366, y, 40, 18, c.level || 1);
  box(p, 'xp', 'XP', M + 414, y, 60, 18, c.xp || 0);
  box(p, 'xpnext', 'NEXT LEVEL', M + 482, y, 57, 18, c.xpNext || 100);

  // S.P.E.C.I.A.L.
  y -= 36;
  y = band(p, 'S.P.E.C.I.A.L.', M, y, W - 2 * M);
  const sp = ['STR', 'PER', 'END', 'CHA', 'INT', 'AGI', 'LCK'],
    spn = ['Strength', 'Perception', 'Endurance', 'Charisma', 'Intelligence', 'Agility', 'Luck'];
  const cw = (W - 2 * M) / 7;
  sp.forEach((k, i) => {
    const x = M + i * cw;
    p.drawRectangle({ x: x + 2, y: y - 44, width: cw - 4, height: 40, color: PALE });
    txt(p, spn[i], x + 6, y - 12, { size: 7, bold: true, color: BLUE });
    field(p, 'special_' + k, x + (cw - 34) / 2, y - 15, 34, 26, c.special && c.special[k], {
      center: true,
      size: 14,
    });
  });
  y -= 52;

  // Skills (left) and stats (right)
  const LW = 262,
    RX = M + LW + 12,
    RW = W - M - RX;
  let ly = band(p, 'Skills', M, y, LW);
  txt(p, 'SKILL', M + 4, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'ATTR', M + 140, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'TAG', M + 176, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'RANK', M + 202, ly - 9, { size: 6, bold: true, color: BLUE });
  txt(p, 'TN', M + 236, ly - 9, { size: 6, bold: true, color: BLUE });
  ly -= 12;
  (c.skills || []).forEach((s, i) => {
    const rh = 15.4;
    if (i % 2 === 0) p.drawRectangle({ x: M, y: ly - rh, width: LW, height: rh, color: PALE });
    txt(p, s.name, M + 4, ly - 10.5, { size: 8 });
    txt(p, s.attr, M + 140, ly - 10.5, { size: 7.5, color: BLUE });
    check(p, 'tag_' + s.name.replace(/\W/g, ''), M + 178, ly - 3, s.tag);
    field(p, 'rank_' + s.name.replace(/\W/g, ''), M + 200, ly - 1.5, 24, rh - 3, s.rank, { center: true });
    field(p, 'tn_' + s.name.replace(/\W/g, ''), M + 230, ly - 1.5, 28, rh - 3, s.tn, { center: true });
    ly -= rh;
  });
  txt(p, 'TN = attribute + rank. Roll 2d20: each die at or under TN is a success.', M, ly - 9, {
    size: 6.2,
    color: BLUE,
  });
  txt(p, 'Tagged skill: a die at or under the rank is a critical (2 successes).', M, ly - 17, {
    size: 6.2,
    color: BLUE,
  });

  let ry = band(p, 'Health & stats', RX, y, RW);
  ry -= 4;
  const bw = (RW - 12) / 4;
  box(p, 'hpmax', 'MAX HP', RX, ry, bw, 22, c.hp);
  box(p, 'hpnow', 'CURRENT HP', RX + bw + 4, ry, bw, 22, c.hpNow ?? c.hp);
  box(p, 'luckmax', 'LUCK PTS', RX + 2 * (bw + 4), ry, bw, 22, c.luckPts);
  box(p, 'lucknow', 'LUCK NOW', RX + 3 * (bw + 4), ry, bw, 22, c.luckPts);
  ry -= 38;
  box(p, 'defense', 'DEFENSE', RX, ry, bw, 22, c.defense);
  box(p, 'init', 'INITIATIVE', RX + bw + 4, ry, bw, 22, c.initiative);
  box(p, 'melee', 'MELEE BONUS', RX + 2 * (bw + 4), ry, bw, 22, c.melee);
  box(p, 'carry', 'CARRY (LBS)', RX + 3 * (bw + 4), ry, bw, 22, c.carry);
  ry -= 38;
  box(p, 'rads', 'RADS TAKEN', RX, ry, bw, 22, c.rads || 0);
  box(p, 'poison', 'POISON DR', RX + bw + 4, ry, bw, 22, c.dr && c.dr.poison);
  box(p, 'caps', 'CAPS', RX + 2 * (bw + 4), ry, bw * 2 + 4, 22, c.caps);
  ry -= 40;
  ry = band(p, 'Damage resistance by location', RX, ry, RW);
  const cols = ['LOCATION', 'd20', 'PHYS', 'ENERGY', 'RAD'],
    cx = [RX + 4, RX + 82, RX + 116, RX + 162, RX + 208];
  cols.forEach((t, i) => txt(p, t, cx[i], ry - 9, { size: 6, bold: true, color: BLUE }));
  ry -= 12;
  (c.locations || []).forEach((L, i) => {
    const rh = 15;
    if (i % 2 === 0) p.drawRectangle({ x: RX, y: ry - rh, width: RW, height: rh, color: PALE });
    txt(p, L[0], RX + 4, ry - 10.5, { size: 8 });
    txt(p, L[1], RX + 82, ry - 10.5, { size: 7, color: BLUE });
    ['phys', 'energy', 'rad'].forEach((k, j) =>
      field(
        p,
        'dr_' + k + '_' + i,
        cx[j + 2],
        ry - 1.5,
        36,
        rh - 3,
        (c.drLoc && c.drLoc[i] ? c.drLoc[i][k] : c.dr && c.dr[k]) ?? 0,
        { center: true },
      ),
    );
    ry -= rh;
  });
  ry -= 6;
  ry = band(p, 'Injuries / conditions', RX, ry, RW);
  field(p, 'injuries', RX, ry - 2, RW, Math.max(30, ry - (ly - 22) - 2), c.conditions || '', { multi: true });

  // Weapons
  y = Math.min(ly - 26, ry) - 4;
  y = band(p, 'Weapons', M, y, W - 2 * M);
  const wc: [string, number][] = [
    ['WEAPON', 128],
    ['SKILL', 58],
    ['TN', 20],
    ['TAG', 22],
    ['DAMAGE', 36],
    ['EFFECTS', 64],
    ['TYPE', 40],
    ['RATE', 24],
    ['RANGE', 30],
    ['QUALITIES', 86],
    ['AMMO', 31],
  ];
  let x = M;
  wc.forEach(([t, w]) => {
    txt(p, t, x + 3, y - 9, { size: 6, bold: true, color: BLUE });
    x += w;
  });
  y -= 12;
  const rows = Math.min(10, Math.max(4, Math.floor((y - M - 4) / 17)));
  for (let r = 0; r < rows; r++) {
    x = M;
    const wv = (c.weapons || [])[r] || [];
    wc.forEach(([t, w], j) => {
      field(p, 'wpn_' + r + '_' + t, x + 1, y - 1, w - 2, 15, wv[j] ?? '', {
        size: ['WEAPON', 'EFFECTS', 'QUALITIES'].includes(t) ? 6 : 7,
      });
      x += w;
    });
    y -= 17;
  }

  // ---------- PAGE 2 ----------
  const q = page();
  q.drawRectangle({ x: 0, y: H - 34, width: W, height: 34, color: BLUE });
  q.drawRectangle({ x: 0, y: H - 37, width: W, height: 3, color: GOLD });
  txt(q, (c.name || 'Character').toUpperCase() + '  -  PERKS, TRAITS & GEAR', M, H - 23, {
    size: 12,
    bold: true,
    color: WHITE,
  });
  const half = (W - 2 * M - 12) / 2;
  let ty = H - 50;
  let a = band(q, 'Origin trait', M, ty, half);
  field(q, 'trait', M, a - 2, half, 150, c.traitText, { multi: true });
  let b = band(q, 'Perks & survivor traits', M + half + 12, ty, half);
  field(q, 'perks', M + half + 12, b - 2, half, 150, c.perksText, { multi: true });
  ty = a - 162;
  a = band(q, 'Equipment', M, ty, half);
  field(q, 'gear', M, a - 2, half, 300, c.gearText, { multi: true });
  b = band(q, 'Armor & clothing worn', M + half + 12, ty, half);
  field(q, 'armor', M + half + 12, b - 2, half, 130, c.armorText || '', { multi: true });
  b = band(q, 'Ammo & consumables', M + half + 12, b - 140, half);
  field(q, 'ammo', M + half + 12, b - 2, half, 142, c.ammoText || '', { multi: true });
  ty = a - 312;
  a = band(q, 'Background, appearance & notes', M, ty, W - 2 * M);
  field(q, 'notes', M, a - 2, W - 2 * M, a - 2 - M - 14, c.notes || '', { multi: true });
  txt(q, 'Combat Dice (CD): roll d6 - 1 = 1 dmg, 2 = 2 dmg, 3-4 = 0, 5-6 = 1 dmg + an Effect.', M, M - 2, {
    size: 7,
    color: BLUE,
  });

  form.updateFieldAppearances(font);
  return await doc.save();
}
