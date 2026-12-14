// GM roll tables: rolling or picking a row, handing the result to a character, and describing what an item is.
import { APPAREL, APPAREL_TYPE_LABELS, APPAREL_WEIGHTS, IMMUNE, findApparel } from '../data/apparel';
import { ITEMS, ITEM_CATEGORIES, findItem } from '../data/items';
import { AMMO_TABLE_NAMES, LOOT_WEAPONS, ROLL_TABLES, STANDARD_AMMO } from '../data/roll-tables';
import { WEAPON_MOD_SLOTS } from '../data/weapon-mods';
import { RANGE_NAMES, WEAPONS, WEAPON_AMMO, WEAPON_WEIGHTS } from '../data/weapons';
import { rollCombatDiceWithEffects, rollDiceExpression } from './dice';
import { addInventoryItem } from './inventory';
import { character, commitChange } from './store';
import { ammoCount, setAmmo, weaponInventory } from './weapons';

// resolve "N+M CD", "NdX" in an entry
function resolveQuantities(s) {
  let note = [];
  let out = s.replace(/(\d+)\+(\d+) CD/g, (m, a, b) => {
    const r = rollCombatDiceWithEffects(+b).t;
    note.push(m + ' → ' + (+a + r));
    return String(+a + r);
  });
  out = out.replace(/\b(\d+)d20\b/g, (m) => {
    const r = rollDiceExpression(m);
    note.push(m + ' → ' + r);
    return String(r);
  });
  return { out, note };
}
/** roll a table's dice and set its result */
export function rollOnTable(table) {
  if (table.id === 'cd') {
    const n = Math.max(1, Math.min(30, +(character.gmCD || 4)));
    const dice = [];
    let tot = 0,
      eff = 0;
    for (let i = 0; i < n; i++) {
      const r = 1 + Math.floor(Math.random() * 6);
      dice.push(r);
      tot += [1, 2, 0, 0, 1, 1][r - 1];
      if (r >= 5) eff++;
    }
    return {
      roll: dice.join(', '),
      txt: tot + ' damage, ' + eff + ' Effect' + (eff === 1 ? '' : 's'),
      rows: [],
    };
  }
  if (table.id === 'junk') {
    const r = rollDiceExpression('2d20');
    return {
      roll: r,
      txt: r + ' junk items (' + r * 2 + ' lb, worth ' + r * 2 + ' caps)',
      rows: [0],
      qty: r,
    };
  }
  const reps = table.twice ? 2 : 1,
    res = [];
  for (let k = 0; k < reps; k++) {
    let r,
      row,
      guard = 0;
    do {
      r = rollDiceExpression(table.d);
      row = table.rows.findIndex((x) => r >= x[0] && r <= x[1]);
      guard++;
    } while (table.reroll && table.reroll.includes(r) && guard < 20);
    res.push({ r, row });
  }
  return { roll: res.map((x) => x.r).join(' & '), rows: res.map((x) => x.row) };
}

/** add a rolled result to the target character (weapons, armour, items, caps, effects); returns what happened */
export function giveTableResult(table, text, quantity) {
  const g = table.give,
    msg = [];
  if (g === 'ammo') {
    const m = text.match(/^(.*?) \((\d+)(?: ×10)?\)/) || text.match(/^(.*?) \((\d+)/);
    if (!m) return '';
    let q = +m[2];
    if (/×10/.test(text)) q *= 10;
    const n = AMMO_TABLE_NAMES[m[1]] || m[1];
    setAmmo(n, ammoCount(n) + q);
    return 'Added ' + q + ' ' + n + ' to ammo.';
  }
  if (g === 'apparel') {
    if (!findApparel(text)) return '';
    character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n: text }]);
    return 'Added ' + text + ' to Armour (tap Equip to wear it).';
  }
  if (g === 'armor') {
    if (text === 'Power Armor Frame') {
      character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n: text }]);
      return 'Added a Power Armor Frame to Armour (no fusion core).';
    }
    const pam = text.match(/^(.+) Power Armor Piece$/);
    if (pam) {
      const loc = 1 + Math.floor(Math.random() * 20),
        piece = loc <= 2 ? 'Helm' : loc <= 8 ? 'Chest Piece' : loc <= 14 ? 'Arm' : 'Leg',
        n = pam[1] + ' Power Armor ' + piece;
      if (!findApparel(n)) return '';
      character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n }]);
      return 'Rolled location ' + loc + ': ' + n + '. Added to Armour (it needs a frame).';
    }
    if (/Dog Armor/.test(text)) {
      addInventoryItem(text, 1, { w: 0, note: 'For the Dogmeat perk’s dog (core p.123)' });
      return 'Added ' + text + ' to Inventory. Dog armour isn’t modelled; see the core book.';
    }
    const set = text.replace(/ Armor$/, '').replace('Vault-Tec', 'Vault-Tec Security');
    if (set === 'Vault-Tec Security') {
      const loc = 1 + Math.floor(Math.random() * 20);
      const n = loc <= 2 ? 'Vault-Tec Security Helmet' : 'Vault-Tec Security Armor';
      character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n }]);
      return 'Rolled location ' + loc + ': ' + n + '. Added to Armour.';
    }
    let loc,
      piece,
      guard = 0;
    do {
      loc = 1 + Math.floor(Math.random() * 20);
      piece = loc <= 2 ? 'Helmet' : loc <= 8 ? 'Chest Piece' : loc <= 14 ? 'Arm' : 'Leg';
      guard++;
    } while (piece === 'Helmet' && /Raider|Leather/.test(set) && guard < 30);
    const n = set + ' ' + piece;
    if (!findApparel(n)) return '';
    character.added = (character.added || []).concat([{ id: 'add:' + Date.now(), n }]);
    return 'Rolled location ' + loc + ': ' + n + '. Added to Armour (tap Equip to wear it).';
  }
  if (g === 'weapon') {
    const base = text.replace(/ \(.*\)$/, '');
    let n = base,
      mods = {};
    if (LOOT_WEAPONS[base]) {
      n = LOOT_WEAPONS[base][0];
      mods = Object.assign({}, LOOT_WEAPONS[base][1]);
    }
    if (!WEAPONS[n]) return '';
    const id = 'add:' + Date.now();
    character.wadd = (character.wadd || []).concat([{ id, n }]);
    character.weq = character.weq || {};
    character.weq[id] = true;
    const wm = WEAPON_MOD_SLOTS[n];
    if (wm) {
      Object.keys(mods).forEach((sl) => {
        if (!(wm[1][sl] || []).includes(mods[sl])) delete mods[sl];
      });
      character.wmods = character.wmods || {};
      character.wmods[id] = mods;
    }
    const am = WEAPON_AMMO[n];
    let extra = '';
    if (am && STANDARD_AMMO[am]) {
      const s = STANDARD_AMMO[am].match(/(\d+)\+(\d+) CD/) || STANDARD_AMMO[am].match(/(\d+)/);
      let q = s[2] ? +s[1] + rollCombatDiceWithEffects(+s[2]).t : +s[1];
      if (/×10/.test(STANDARD_AMMO[am])) q *= 10;
      setAmmo(am, ammoCount(am) + q);
      extra = ' plus ' + q + ' ' + am + ' (standard ammo)';
    }
    return (
      'Added ' +
      n +
      (Object.keys(mods).length ? ' (' + Object.values(mods).join(', ') + ')' : '') +
      ' to Weapons' +
      extra +
      '.'
    );
  }
  if (g === 'thrown') {
    const m = text.match(/^(\d+) (.*)$/);
    const q = +m[1];
    let nm = m[2].replace(/s$/, '');
    if (nm === 'Throwing Knife' || nm === 'Throwing Knive') nm = 'Throwing Knives';
    if (nm === 'Molotov Cocktail' || nm === 'Javelin' || nm === 'Tomahawk' || WEAPONS[nm]) {
      if (!WEAPONS[nm]) return '';
      if (!weaponInventory().some((i) => i.n === nm)) {
        const id = 'add:' + Date.now();
        character.wadd = (character.wadd || []).concat([{ id, n: nm }]);
        character.weq = character.weq || {};
        character.weq[id] = true;
      }
      setAmmo(nm, ammoCount(nm) + q);
      return 'Added ' + q + ' × ' + nm + ' to Weapons.';
    }
    addInventoryItem(m[2], q, { w: q ? 1 : 0, note: 'Explosive (core p.120)' });
    return 'Added ' + q + ' × ' + m[2] + ' to Inventory.';
  }
  if (g === 'junk') {
    addInventoryItem('Junk', quantity, { w: 2, note: '2 caps each; salvage for materials' });
    return 'Added ' + quantity + ' junk to Inventory.';
  }
  if (g === 'mag') {
    addInventoryItem('Magazine: ' + text, 1, { w: 0, note: 'One-use perk (core p.172–182)' });
    return 'Added ' + text + ' to Inventory.';
  }
  if (g === 'trinket') {
    character.trinket = text;
    return 'Set your trinket to “' + text + '”.';
  }
  if (g === 'disease') {
    const m = text.match(/^(.*?): (.*) \((\d+)\)$/);
    character.fx = (character.fx || []).concat([
      {
        id: 'fx' + Date.now(),
        n: 'Disease: ' + m[1],
        dur: m[3] + ' day' + (m[3] === '1' ? '' : 's'),
        note: m[2],
      },
    ]);
    return 'Added ' + m[1] + ' to your active effects.';
  }
  if (g === 'item') {
    // multi (Nuka machine)
    if (table.id === 'nuka') {
      const parts = text.split(', ');
      parts.forEach((p) => {
        const m = p.match(/^(\d+) (.*?)(?: \(|$)/);
        if (!m) return;
        const q = +m[1];
        let n = m[2];
        if (/glass bottles/.test(p)) {
          addInventoryItem('Junk (glass bottle)', q, { w: 2, note: 'Scavenge for 2 common materials each' });
          msg.push(q + ' glass bottles');
          return;
        }
        if (findItem(n)) {
          addInventoryItem(n, q);
          msg.push(q + ' × ' + n);
        }
      });
      return msg.length ? 'Added ' + msg.join(', ') + ' to Inventory.' : '';
    }
    let q = 1,
      n = text;
    const m = text.match(/^(\d+) (.*)$/);
    if (m) {
      q = +m[1];
      n = m[2];
    }
    const safe = /\((preserved|non-irradiated)\)/.test(n);
    n = n.replace(/ \((preserved|non-irradiated)\)/, '');
    if (/^Pre-War Money worth (\d+) caps/.test(text)) {
      const v = +text.match(/(\d+) caps/)[1];
      addInventoryItem('Pre-War Money', 1, { w: 0, note: 'Worth ' + v + ' caps' });
      return 'Added Pre-War Money (worth ' + v + ' caps) to Inventory.';
    }
    if (/^(\d+) Caps$/.test(text)) {
      character.capsAdj = (character.capsAdj || 0) + q;
      return 'Added ' + q + ' caps.';
    }
    n = n.replace(/^Bobby Pins$/, 'Bobby Pin').replace(/^Signal Flares$/, 'Signal Flare');
    if (findItem(n)) {
      addInventoryItem(n, q, safe ? { noirr: 1 } : null);
      return 'Added ' + (q > 1 ? q + ' × ' : '') + n + (safe ? ' (not irradiated)' : '') + ' to Inventory.';
    }
    addInventoryItem(n, q, { w: 0, note: 'Found item (core p.207)' });
    return 'Added ' + n + ' to Inventory as a custom item.';
  }
  return '';
}
const itemEffectList = (x) => {
  const e = x.e,
    o = [];
  if (e.hp) o.push('+' + e.hp + ' HP');
  if (e.rh) o.push('−' + e.rh + ' rads');
  if (e.mhp) o.push('+' + e.mhp + ' max HP');
  if (e.dr)
    Object.entries(e.dr).forEach(([k, v]) =>
      o.push('+' + v + ' ' + { p: 'physical', e: 'energy', r: 'radiation' }[k] + ' DR'),
    );
  if (e.cd) o.push('+' + e.cd + ' CD all attacks');
  if (e.mcd) o.push('+' + e.mcd + ' CD melee');
  if (e.carry) o.push('+' + e.carry + ' lb carry');
  if (e.pack) o.push('+' + e.pack + '×STR carry');
  if (e.note) o.push(e.note);
  if (e.cure) o.push('cures addictions');
  if (e.irr) o.push('irradiated (roll CD for rads)');
  if (e.alc) o.push('alcoholic');
  if (e.add) o.push('addictive ' + e.add);
  if (e.dur && e.dur !== 'Instant') o.push('lasts: ' + e.dur);
  return o;
};
const formatWeight = (w) => (w == null ? '' : w === 0 ? 'under 1 lb' : w + ' lb');
/** facts about a rolled item (weapon, armour, item or ammo) for the GM to read out */
export function describeLoot(text) {
  let name = String(text || '')
    .replace(/\*+$/, '')
    .replace(/\s*\(.*\)$/, '')
    .replace(/\*+$/, '')
    .trim();
  const lead = name.match(/^(\d+) (.*)$/);
  if (lead) name = lead[2];
  if (!name) return null;
  const low = name.toLowerCase();
  const wk =
    Object.keys(WEAPONS).find((w) => w.toLowerCase() === low || w.toLowerCase() === low.replace(/s$/, '')) ||
    (LOOT_WEAPONS[name] && LOOT_WEAPONS[name][0]);
  if (wk) {
    const [sk, dm, ef, ty, fr, rg, q, x] = WEAPONS[wk],
      mods = LOOT_WEAPONS[name] && Object.values(LOOT_WEAPONS[name][1]).join(', ');
    const facts = [
      ['Skill', sk],
      ['Damage', dm + ' CD' + (ef ? ' ' + ef : '') + ' ' + ty],
      fr !== '' ? ['Fire rate', fr] : null,
      rg ? ['Range', RANGE_NAMES[rg] || rg] : null,
      q ? ['Qualities', q] : null,
      WEAPON_AMMO[wk] ? ['Ammo', WEAPON_AMMO[wk]] : null,
      WEAPON_WEIGHTS[wk] != null ? ['Weight', formatWeight(WEAPON_WEIGHTS[wk])] : null,
      mods ? ['Mods fitted', mods] : null,
    ].filter(Boolean);
    return { title: name + (wk !== name ? ' (' + wk + ')' : ''), kind: 'Weapon', facts, note: x };
  }
  const fixA = name
    .replace(/Armor Piece$/, 'Chest Piece')
    .replace(/Chest piece$/, 'Chest Piece')
    .replace(/^Combat Armor (Chest Piece|Leg|Arm)$/, 'Combat $1')
    .replace(/^Leather (Leg|Arm)$/, 'Leather $1')
    .replace(/Brotherhood Scribe's Armor/, 'Brotherhood Scribe’s Armor');
  const ap = findApparel(fixA) || findApparel(name);
  if (ap) {
    const typ = APPAREL_TYPE_LABELS[ap.t] || 'Apparel';
    const cov =
      {
        body: 'arms, legs, torso',
        headbody: 'head, arms, legs, torso',
        head: 'head',
        torso: 'torso',
        allbody: 'arms, legs, torso',
        all: 'everything',
        arm: 'one arm',
        leg: 'one leg',
        arms: 'one arm',
      }[ap.L] || ap.L;
    const facts = [
      ['Covers', cov],
      [
        'DR',
        `${ap.p} physical / ${ap.e} energy / ${ap.r === 'Imm' || ap.r === IMMUNE ? 'immune to' : ap.r} radiation`,
      ],
      ap.cw ? ['Carry', (ap.cw > 0 ? '+' : '') + ap.cw + ' lb'] : null,
      APPAREL_WEIGHTS[ap.n] != null ? ['Weight', formatWeight(APPAREL_WEIGHTS[ap.n])] : null,
    ].filter(Boolean);
    return { title: ap.n, kind: typ, facts, note: ap.x };
  }
  const itn =
    findItem(name) || findItem(name.replace(/s$/, '')) || ITEMS.find((i) => i.n.toLowerCase() === low);
  if (itn) {
    const eff = itemEffectList(itn);
    return {
      title: itn.n,
      kind: ITEM_CATEGORIES[itn.cat] || 'Item',
      facts: [eff.length ? ['Effect', eff.join(' · ')] : null, ['Weight', formatWeight(itn.w)]].filter(
        Boolean,
      ),
    };
  }
  const set = /^(.+?) Armor(?: Piece)?$/.exec(name);
  if (set) {
    const pre = set[1].replace(/^Vault-Tec$/, 'Vault-Tec Security');
    const ps = APPAREL.filter(
      (a) =>
        a.n.startsWith(pre + ' ') && a.n !== name && /(Chest Piece|Arm|Leg|Helmet|Helm|Armor)$/.test(a.n),
    );
    if (ps.length)
      return {
        title: name,
        kind: 'Armour set — roll a hit location for the piece',
        facts: ps.map((a) => [
          a.n.slice(pre.length + 1) || a.n,
          `DR ${a.p} / ${a.e} / ${a.r === IMMUNE ? 'Imm' : a.r}${APPAREL_WEIGHTS[a.n] != null ? ' · ' + formatWeight(APPAREL_WEIGHTS[a.n]) : ''}`,
        ]),
        note: 'DR is physical / energy / radiation.',
      };
  }
  const amk = Object.values(WEAPON_AMMO).find((a) => {
    const l = a.toLowerCase(),
      n = low.replace(/ (rounds?|ammo)$/, '');
    return [low, n, low.replace(/s$/, '')].includes(l) || l + 's' === n;
  });
  if (amk) {
    const users = Object.keys(WEAPON_AMMO).filter((w) => WEAPON_AMMO[w] === amk);
    return { title: amk, kind: 'Ammunition', facts: [['Used by', users.join(', ')]] };
  }
  return null;
}
/** store a table result, resolving amounts like '2+1 CD' and errata picks */
export function setTableResult(table, rowIndexes, roll, picked, quantity?) {
  const txts = rowIndexes.map((i) => table.rows[i][2]);
  let txt = txts.join(' + '),
    note = [];
  const resolved = txts.map((s) => {
    if (/^Errata-added weapon/.test(s)) {
      const k = 1 + Math.floor(Math.random() * 3);
      const w = ['Laser Rifle', 'Auto Pipe Rifle', 'Combat Rifle'][k - 1];
      note.push('d3 → ' + k);
      return w;
    }
    const q = resolveQuantities(s);
    note.push(...q.note);
    return q.out;
  });
  if (table.id !== 'junk') txt = resolved.join(' + ');
  character.gmRes = character.gmRes || {};
  character.gmRes[table.id] = {
    roll,
    txt:
      table.id === 'junk'
        ? quantity + ' junk items (' + quantity * 2 + ' lb, worth ' + quantity * 2 + ' caps)'
        : txt,
    rows: rowIndexes,
    picked,
    note: note.join(' · '),
    give: !!(
      table.give &&
      table.give !== 'goto' &&
      !(table.id === 'nuka' && resolved.every((s) => s === 'Empty')) &&
      resolved.some(
        (s) =>
          !/^Not in the printed|^Empty$|^Container|^Key$|^Note or Holotape|Magazine \(roll|Roll on Weird/.test(
            s,
          ),
      )
    ),
    parts: resolved,
    qty: quantity,
  };
}
/** use a row the GM tapped instead of rolling */
export function pickTableRow(tableId: string, rowIndex: number) {
  const tb = ROLL_TABLES.find((x) => x.id === tableId);
  const x = tb.rows[rowIndex];
  setTableResult(tb, [rowIndex], x[0] === x[1] ? x[0] : x[0] + '–' + x[1], true);
  commitChange();
}
