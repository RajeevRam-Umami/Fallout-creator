// GM combat encounter: enemies, their stats and DR by location, hits, and loot.
import { findApparel } from '../data/apparel';
import { BESTIARY } from '../data/bestiary';
import { BODY_LOCATIONS, drKeysFor, hitRollsFor } from '../data/body';
import { DAMAGE_TYPES, DR_LOCATIONS } from '../data/enemies';
import { findItem } from '../data/items';
import { LOOT_WEAPONS, STANDARD_AMMO } from '../data/roll-tables';
import { ROBOT_ARM_WEAPONS, WEAPONS, WEAPON_AMMO } from '../data/weapons';
import { rollCombatDiceWithEffects, rollDiceExpression } from './dice';
import { addInventoryItem } from './inventory';
import { character } from './store';
import { ammoCount, setAmmo, weaponInventory } from './weapons';

const isRobotEnemy = (f) => /Robot/.test(f.t || '');
/** enemies in the current encounter */
export function encounterEnemies() {
  return character.enc || (character.enc = []);
}
/** add one or more of a bestiary enemy (numbered when there's more than one) */
export function addEnemies(name, count) {
  const f = BESTIARY.find((x) => x.n === name);
  if (!f) return;
  const same = encounterEnemies().filter((e) => e.n === name).length;
  for (let k = 0; k < count; k++) {
    const num = same + k + 1;
    encounterEnemies().push({
      id: 'e' + Date.now() + k + Math.random().toString(36).slice(2, 5),
      n: name,
      label: f.n + (same + count > 1 ? ' ' + num : ''),
      hp: f.hp,
      max: f.hp,
      i: f.i,
      loot: null,
      log: '',
    });
  }
}
/** an encounter enemy's bestiary entry (or its custom stats) */
export function enemyStats(entry) {
  return entry.custom || BESTIARY.find((x) => x.n === entry.n);
}
// split an inventory string on commas outside parentheses
function splitInventoryText(s) {
  const out = [];
  let d = 0,
    cur = '';
  for (const ch of String(s || '')) {
    if (ch === '(') d++;
    if (ch === ')') d--;
    if (ch === ',' && d === 0) {
      out.push(cur.trim());
      cur = '';
    } else cur += ch;
  }
  if (cur.trim()) out.push(cur.trim());
  return out.filter(Boolean);
}
function rollInventoryText(s) {
  const note = [];
  let o = s.replace(/(\d+)\+(\d+) CD/g, (m, a, b) => {
    const r = +a + rollCombatDiceWithEffects(+b).t;
    note.push(m + ' → ' + r);
    return r;
  });
  o = o.replace(/\b(\d+)d20\b/g, (m) => {
    const r = rollDiceExpression(m);
    note.push(m + ' → ' + r);
    return r;
  });
  o = o.replace(/\b(\d+) CD\b/g, (m, a) => {
    const r = rollCombatDiceWithEffects(+a).t;
    note.push(m + ' → ' + r);
    return r;
  });
  return { o, note: note.join(', ') };
}
function weaponFromAttack(a) {
  const nm = a.split(':')[0].trim();
  const k =
    Object.keys(WEAPONS).find((w) => w.toLowerCase() === nm.toLowerCase()) ||
    Object.keys(WEAPONS).find((w) => nm.toLowerCase().includes(w.toLowerCase()));
  return k && ['Small Guns', 'Energy Weapons', 'Big Guns'].includes(WEAPONS[k][0]) ? k : null;
}
/** roll an enemy's inventory into a list of things to hand out */
export function rollLoot(entry) {
  const enemy = enemyStats(entry),
    L = [];
  const parts = splitInventoryText(enemy.inv);
  parts.forEach((p) => {
    if (/^(Butchery|Salvage|Scavenging)/i.test(p)) {
      L.push({ t: p, kind: 'note' });
      return;
    }
    const w = p.match(/^Wealth (\d+)$/i);
    if (w) {
      const r = rollDiceExpression(w[1] + 'd20');
      L.push({ t: r + ' caps', kind: 'caps', q: r, note: 'Wealth ' + w[1] + ' → ' + w[1] + 'd20' });
      return;
    }
    const x = p.match(/^(.*) x(\d+)$/);
    const r = rollInventoryText(x ? x[1] : p);
    L.push({ t: r.o, kind: 'item', q: x ? +x[2] : 1, note: r.note });
  });
  // ammo for ranged weapons carried (p.335)
  if (!isRobotEnemy(enemy) && /Character|Human|Raider|Synth|Alien/.test(enemy.t)) {
    const seen = new Set();
    (enemy.a || []).forEach((a) => {
      const k = weaponFromAttack(a);
      const am = k && WEAPON_AMMO[k];
      if (am && STANDARD_AMMO[am] && !seen.has(am)) {
        seen.add(am);
        const s = STANDARD_AMMO[am].match(/(\d+)\+(\d+) CD/);
        let q = s ? +s[1] + rollCombatDiceWithEffects(+s[2]).t : +(STANDARD_AMMO[am].match(/\d+/) || [1])[0];
        if (/×10/.test(STANDARD_AMMO[am])) q *= 10;
        L.push({ t: q + ' ' + am, kind: 'ammo', am, q, note: 'standard ammo for ' + k });
      }
    });
    if (/Character/.test(enemy.t)) {
      const j = rollCombatDiceWithEffects(1);
      if (j.t) L.push({ t: j.t + ' junk', kind: 'junk', q: j.t, note: '1 CD junk (p.335)' });
    }
  }
  entry.loot = L.map((x, i) => Object.assign({ k: i }, x));
}
/** give one loot line to the target character */
export function giveLoot(line) {
  const s = line.t;
  if (line.kind === 'caps') {
    character.capsAdj = (character.capsAdj || 0) + line.q;
    return 'Added ' + line.q + ' caps.';
  }
  if (line.kind === 'ammo') {
    setAmmo(line.am, ammoCount(line.am) + line.q);
    return 'Added ' + line.q + ' ' + line.am + '.';
  }
  if (line.kind === 'junk') {
    addInventoryItem('Junk', line.q, { w: 2, note: '2 caps each; salvage for materials' });
    return 'Added ' + line.q + ' junk.';
  }
  let name = s.replace(/\s*\(.*\)$/, '').trim(),
    q = line.q || 1;
  const lead = name.match(/^(\d+) (.*)$/);
  if (lead) {
    q *= +lead[1];
    name = lead[2];
  }
  const wk =
    Object.keys(WEAPONS).find(
      (w) =>
        w.toLowerCase() === name.toLowerCase() || w.toLowerCase() === name.toLowerCase().replace(/s$/, ''),
    ) ||
    (LOOT_WEAPONS[name] && LOOT_WEAPONS[name][0]);
  if (wk && !ROBOT_ARM_WEAPONS[wk]) {
    if (['Throwing', 'Explosives'].includes(WEAPONS[wk][0])) {
      if (!weaponInventory().some((i) => i.n === wk)) {
        const id = 'add:' + Date.now();
        character.wadd = (character.wadd || []).concat([{ id, n: wk }]);
        character.weq = character.weq || {};
        character.weq[id] = true;
      }
      setAmmo(wk, ammoCount(wk) + q);
      return 'Added ' + q + ' × ' + wk + '.';
    }
    for (let k = 0; k < q; k++) {
      const id = 'add:' + Date.now() + k;
      character.wadd = (character.wadd || []).concat([{ id, n: wk }]);
      character.weq = character.weq || {};
      character.weq[id] = false;
      if (LOOT_WEAPONS[name]) {
        character.wmods = character.wmods || {};
        character.wmods[id] = Object.assign({}, LOOT_WEAPONS[name][1]);
      }
    }
    return 'Added ' + wk + ' to Weapons (unequipped).';
  }
  const fixA = name
    .replace(/Armor Piece$/, 'Chest Piece')
    .replace(/Chest piece$/, 'Chest Piece')
    .replace(/^Combat Armor (Chest Piece|Leg|Arm)$/, 'Combat $1')
    .replace(/^Leather (Leg|Arm)$/, 'Leather $1')
    .replace(/Brotherhood Scribe's Armor/, 'Brotherhood Scribe’s Armor');
  const ap = findApparel(fixA) || findApparel(name);
  if (ap) {
    for (let k = 0; k < q; k++)
      character.added = (character.added || []).concat([{ id: 'add:' + Date.now() + k, n: ap.n }]);
    return 'Added ' + (q > 1 ? q + ' × ' : '') + ap.n + ' to Armour.';
  }
  const itn = findItem(name.replace(/s$/, '')) || findItem(name);
  if (itn) {
    addInventoryItem(itn.n, q);
    return 'Added ' + (q > 1 ? q + ' × ' : '') + itn.n + ' to Inventory.';
  }
  if (/^(\d+) (.+)$/.test(s) && /rounds|cells|ammo/i.test(s)) {
    const m = s.match(/^(\d+) (.+)$/);
    let am = m[2]
      .replace(/ rounds$/i, '')
      .replace(/^Fusion Cells$/i, 'Fusion Cell')
      .replace(/^Gamma Rounds$/i, 'Gamma Round')
      .replace(/^10mm$/, '10mm');
    if (/alien blaster/i.test(am)) am = 'Alien Blaster Round';
    setAmmo(am, ammoCount(am) + +m[1]);
    return 'Added ' + m[1] + ' ' + am + ' to ammo.';
  }
  addInventoryItem(name, q, { w: 0, note: 'Looted' });
  return 'Added ' + name + ' to Inventory.';
}
// d20 hit location tables (core p.28; Mister Handy p.54). [highest roll, name, DR location]
/** turn DR text like '4 head, 3 legs, 2 torso/arms' into a value per location, or null if it doesn't vary */
export function parseLocationDR(text) {
  text = String(text);
  if (/Imm/i.test(text)) return null;
  const m = {};
  let any = false;
  const re = /(\d+)\s*\(?([a-z ,\/]*)\)?/gi;
  let x;
  while ((x = re.exec(text))) {
    const n = +x[1],
      w = x[2].toLowerCase();
    const locs = DR_LOCATIONS.filter((l) => w.includes(l) || (l === 'head' && w.includes('face')));
    if (!locs.length || /all/.test(w)) {
      DR_LOCATIONS.forEach((l) => {
        if (m[l] == null) m[l] = n;
      });
    } else {
      locs.forEach((l) => (m[l] = n));
      any = true;
    }
  }
  DR_LOCATIONS.forEach((l) => {
    if (m[l] == null) m[l] = 0;
  });
  return m;
}
function drVariesByLocation(f) {
  return f.dr.some((v) => {
    const m = parseLocationDR(v);
    return m && new Set(Object.values(m)).size > 1;
  });
}
/** an enemy's DR of one damage type at a location ({ n, imm }) */
export function enemyDR(enemy, typeIndex, location) {
  const v = String(enemy.dr[typeIndex]);
  const m = parseLocationDR(v);
  if (!m) return { imm: 1 };
  return { n: m[location || 'torso'], txt: v };
}
/** apply damage after DR at a location; big hits injure the location */
export function applyHitToEnemy(entry, dmg, typeIndex, drLocation, where, locationKey, locationName) {
  const enemy = enemyStats(entry),
    vary = drVariesByLocation(enemy),
    dv = enemyDR(enemy, typeIndex, drLocation);
  let msg = where ? where + '. ' : '';
  entry.loc = drLocation || 'torso';
  if (locationKey) entry.last = locationKey;
  if (dv.imm) {
    msg += DAMAGE_TYPES[typeIndex] + ' damage: immune, no effect.';
  } else {
    const d = Math.max(0, dmg - dv.n);
    entry.hp = Math.max(0, entry.hp - d);
    msg +=
      dmg +
      ' ' +
      DAMAGE_TYPES[typeIndex] +
      ' − ' +
      dv.n +
      ' DR' +
      (vary ? ' (' + (drLocation || 'torso') + ')' : '') +
      ' = ' +
      d +
      ' damage.';
    if (locationKey && d >= criticalHitThreshold(enemy)) {
      entry.inj = [...new Set([...(entry.inj || []), locationKey])];
      msg += ' Critical hit! ' + (locationName || 'That location') + ' injured.';
    }
  }
  if (entry.hp === 0 && !entry.dead) {
    entry.dead = 1;
    msg += ' Defeated!';
  }
  entry.log = msg;
}
/** crit range for a tagged skill rank, e.g. '1–3' */
export const critRange = (rank) => (rank > 1 ? '1–' + Math.min(20, rank) : '1');
// which skill an attack uses, its rank and crit range: creatures use Melee/Guns (tagged) or Other; characters their skill list
/** the skill an attack uses, its rank and crit range */
export function attackSkill(enemy, attack) {
  const m = String(attack).match(
    /\b(?:STR|PER|END|CHA|INT|AGI|LCK|BODY|MIND)\s*\+\s*([A-Za-z ]+?)\s*(?:,|$)/i,
  );
  if (!m) return null;
  const sk = m[1].trim();
  if (enemy.bm) {
    const i = { melee: 2, guns: 3, other: 4 }[sk.toLowerCase()];
    if (i == null) return null;
    const v = enemy.bm[i];
    if (v == null) return null;
    return { sk, r: v, crit: i < 4 ? critRange(+v) : '1', tag: i < 4 };
  }
  const e =
    Object.entries(enemy.sk || {}).find(([k]) => k.toLowerCase() === sk.toLowerCase()) ||
    Object.entries(enemy.sk || {}).find(([k]) => k.toLowerCase().startsWith(sk.toLowerCase() + ' '));
  const r = e ? +e[1][0] : 0,
    tag = !!(e && e[1][1]);
  return { sk, r, crit: tag ? critRange(r) : '1', tag };
}
/** body type for hit locations (human, quadruped, flying insect, robot) */
export function enemyBodyType(enemy) {
  if (/^Mister (Handy|Gutsy)/.test(enemy.n || '')) return 'handy';
  const t = enemy.t || '';
  if (/\bRobot\b/.test(t) && !/Synth/.test(t)) return 'robot';
  if (/Insect/.test(t) && /\bFlying\b/.test(enemy.s || '')) return 'fly';
  if (/Mammal|Insect|Crustacean|Arachnid/.test(t)) return 'quad';
  return 'human';
}
// [highest d20, name, DR location, key, short name]
/** the enemy's hit-location table: [highest d20, name, DR location, key, short name] */
export function hitLocationTable(enemy) {
  const bodyType = enemyBodyType(enemy);
  return BODY_LOCATIONS[bodyType].map((x, i) => [
    hitRollsFor(bodyType)[i],
    x[1],
    drKeysFor(bodyType)[i],
    x[0],
    x[2],
  ]);
}
/** roll a d20 for where a hit lands */
export const rollHitLocation = (enemy) => {
  const r = 1 + Math.floor(Math.random() * 20);
  return { r, l: hitLocationTable(enemy).find((x) => r <= +x[0]) };
};
/** damage that injures a location (5, or 7 for Big creatures) */
export const criticalHitThreshold = (enemy) =>
  /Critical Hit if an attack inflicts 7\+/i.test((enemy.s || '') + (enemy.x || '')) ? 7 : 5;
