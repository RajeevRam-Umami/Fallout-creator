// Items: inventory, using chems/food/drink, active effects, HP, Luck, caps and carry weight.
import { APPAREL_WEIGHTS } from '../data/apparel';
import { NOT_AN_ITEM_PATTERN } from '../data/gear-packs';
import { ITEMS, findItem } from '../data/items';
import { ROBOT_ARM_WEAPONS, WEAPONS, WEAPON_WEIGHTS } from '../data/weapons';
import { apparelInventory } from './apparel';
import { derivedStats, hasPerk, isRobot, perkRank } from './character';
import { kitAmount, startingGear } from './gear';
import { isPowerArmourPowered } from './power-armour';
import { character } from './store';
import { updateNeedsAfterUse } from './survival';
import { ammoCount, weaponInventory } from './weapons';

function itemNamePattern(n) {
  const b = n.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return new RegExp('(^|[^a-z])' + b + '(s|es)?([^a-z]|$)', 'i');
}
function kitItemCounts() {
  const { pack, tag } = startingGear(),
    out = {};
  const add = (n, q, un) => {
    out[n] = out[n] || { q: 0, un: false };
    out[n].q += q;
    if (un) out[n].un = true;
  };
  [...pack, ...tag].forEach((line) => {
    if (/^Wares:/.test(line)) {
      add('custom:' + line, 1, false);
      return;
    }
    line.split(/, | \+ (?![0-9]+ CD)/).forEach((part) => {
      const p = part.trim();
      if (!p) return;
      const m = ITEMS.filter((x) => itemNamePattern(x.n).test(p)).sort((a, b) => b.n.length - a.n.length)[0];
      if (m) {
        const a = /(\d+) \+ (\d+) CD/.test(p)
          ? kitAmount(line)
          : { n: +((p.match(/(\d+)/) || [])[1] || 1), unrolled: false };
        add(m.n, a.n, a.unrolled);
        return;
      }
      if (NOT_AN_ITEM_PATTERN.test(p)) return;
      if (/^(\d+) caps$/.test(p) || /^personal trinket$/i.test(p) || /^2d20 extra caps$/.test(p)) return;
      add('custom:' + p, 1, false);
    });
  });
  return out;
}
/** use an item, then move Hunger/Thirst on if it was food or drink */
export function useItemAndUpdateNeeds(itemId) {
  const i = itemInventory().find((x) => x.id === itemId),
    q = i && i.q;
  applyItemUse(itemId);
  const j = itemInventory().find((x) => x.id === itemId);
  if (i && i.it && j && j.q < q) {
    const m = updateNeedsAfterUse(i.it);
    if (m) inventoryMessage = (inventoryMessage ? inventoryMessage + ' ' : '') + m + '.';
  }
}
/** every item the character has (kit, added and adjusted), with quantities */
export function itemInventory() {
  const kitCounts = kitItemCounts(),
    L = [];
  Object.entries(kitCounts).forEach(([n, v]: [string, any]) => {
    const id = 'kit:' + n;
    const custom = n.startsWith('custom:');
    L.push({ id, n: custom ? n.slice(7) : n, it: custom ? null : findItem(n), base: v.q, un: v.un, kit: 1 });
  });
  (character.invAdd || []).forEach((x) =>
    L.push({ id: x.id, n: x.n, it: findItem(x.n) || null, base: x.q, w: x.w, note: x.note, noirr: x.noirr }),
  );
  return L.map((i) => ({ ...i, q: Math.max(0, i.base + ((character.invAdj || {})[i.id] || 0)) }));
}
/** weight of one of an item, in lb */
export const itemWeight = (item) => (item.it ? item.it.w : +item.w || 0);
/** carried weight split into items, weapons and apparel, plus what's stashed */
export function weightInfo() {
  let items = 0,
    weap = 0,
    app = 0,
    stash = 0;
  const seen = new Set(),
    S = character.stash || {},
    pa = isPowerArmourPowered();
  itemInventory().forEach((i) => {
    if (S[i.id]) stash += itemWeight(i) * i.q;
    else items += itemWeight(i) * i.q;
  });
  weaponInventory().forEach((i) => {
    if (ROBOT_ARM_WEAPONS[i.n] || i.n === 'Unarmed Strike') return;
    if (S[i.id] && !(character.weq || {})[i.id]) {
      stash += WEAPON_WEIGHTS[i.n] || 0;
      return;
    }
    const sk = WEAPONS[i.n][0];
    if (['Throwing', 'Explosives'].includes(sk)) {
      if (seen.has(i.n)) return;
      seen.add(i.n);
      weap += (WEAPON_WEIGHTS[i.n] || 0) * ammoCount(i.n);
    } else weap += WEAPON_WEIGHTS[i.n] || 0;
  });
  apparelInventory().forEach((i) => {
    const w = APPAREL_WEIGHTS[i.a.n] || 0,
      on = character.eq && character.eq[i.id] !== undefined;
    if (pa && on && /^(pa|frame)$/.test(i.a.t)) return;
    if (S[i.id] && !on) {
      stash += w;
      return;
    }
    app += w;
  });
  return { items, weap, app, stash, total: items + weap + app };
}
// active effects (fx) from consumables
/** effects from chems, food and drink that are still running */
export const activeEffects = () => character.fx || [];
/** sum of one bonus (e.g. 'mhp' max HP) across active effects */
export const effectTotal = (key) => activeEffects().reduce((a, f) => a + (f[key] || 0), 0);
/** extra DR of one type from active effects */
export const effectDR = (drType) => activeEffects().reduce((a, f) => a + ((f.dr || {})[drType] || 0), 0);
/** extra carry weight from equipped backpacks */
export const backpackCarryBonus = (strength) => {
  const b = itemInventory()
    .filter((i) => i.it && i.it.e.pack && i.q > 0 && (character.tooleq || {})[i.id] !== false)
    .map((i) => i.it.e.pack);
  return b.length ? Math.max(...b) * strength : 0;
};
/** how over the carry limit the character is, and what that does */
export function encumbrance(carry) {
  const w = weightInfo().total,
    over = w - carry;
  if (over <= 0) return { lvl: 0, w, over: 0, txt: '' };
  if (w >= carry * 2)
    return {
      lvl: 99,
      w,
      over,
      txt: 'Carrying twice your carry weight: you can’t move, automatically fail STR and AGI tests, and Initiative is 0.',
    };
  const lvl = 1 + Math.floor(over / 50);
  return {
    lvl,
    w,
    over,
    txt: `Over-encumbered: STR and AGI tests +${lvl} difficulty, no Sprint, Initiative −${lvl}.`,
  };
}

/** Luck points left this session */
export function currentLuck() {
  const m = derivedStats().luck;
  return Math.max(0, Math.min(m, character.luckCur == null ? m : character.luckCur));
}
/** current HP, never above the max (radiation lowers the max) */
export function currentHP() {
  const stats = derivedStats();
  const m = stats.hp;
  return Math.max(0, Math.min(m, character.hpCur == null ? m : character.hpCur));
}
/** set current HP (null means full) */
export function setHP(v) {
  const m = derivedStats().hp;
  character.hpCur = Math.max(0, Math.min(m, v));
}
/** caps from the kit plus anything gained or spent */
export function currentCaps() {
  const { pack, tag } = startingGear();
  const c = [...pack, ...tag].reduce((a, s) => {
    const m = s.match(/^(\d+) caps$/);
    if (m) a += +m[1];
    if (s === '2d20 extra caps' && character.rolls[s] !== undefined) a += character.rolls[s];
    return a;
  }, 0);
  return Math.max(0, c + (character.capsAdj || 0));
}
/** result of the last item action, shown on the Inventory tab */
export let inventoryMessage = '';
export function setInventoryMessage(message: string) {
  inventoryMessage = message;
}
function applyItemUse(id) {
  const i = itemInventory().find((x) => x.id === id);
  if (!i || !i.it || i.q < 1) return;
  const e = i.it.e,
    msgs = [],
    n = i.it.n;
  if (isRobot() && !e.robot) {
    inventoryMessage = 'Robots can’t use food, drink or chems.';
    return;
  }
  if (!isRobot() && e.robot) {
    inventoryMessage = 'Robot repair kits only work on robots (or Power Armor).';
    return;
  }
  const before = currentHP();
  // apply lasting effects first (max HP raises current too)
  const keep = (e.mhp || e.dr || e.cd || e.mcd || e.carry || e.note) && e.dur !== 'Instant';
  if (keep) {
    const old = activeEffects().find((f) => f.n === n);
    if (old) removeEffect(old.id, true);
    character.fx = activeEffects().concat([
      {
        id: 'fx' + Date.now(),
        n,
        dur: e.dur || '',
        mhp: e.mhp || 0,
        dr: e.dr || null,
        cd: e.cd || 0,
        mcd: e.mcd || 0,
        carry: e.carry || 0,
        note: e.note || '',
      },
    ]);
    if (e.mhp) {
      character.hpCur = before + e.mhp;
      msgs.push('+' + e.mhp + ' max HP');
    }
    if (e.dr)
      Object.entries(e.dr).forEach(([k, v]) =>
        msgs.push('+' + v + ' ' + { p: 'physical', e: 'energy', r: 'radiation' }[k] + ' DR'),
      );
    if (e.cd) msgs.push('+' + e.cd + ' CD to all attacks');
    if (e.mcd) msgs.push('+' + e.mcd + ' CD to melee');
    if (e.carry) msgs.push('+' + e.carry + ' lb carry weight');
    if (e.note && !e.mhp && !e.dr && !e.cd && !e.mcd && !e.carry) msgs.push(e.note);
  }
  let heal = e.hp || 0;
  if (e.alc && hasPerk('Party Boy / Party Girl')) heal += 2;
  if (heal) {
    const c = currentHP();
    setHP(c + heal);
    const g = currentHP() - c;
    msgs.push(g ? 'healed ' + g + ' HP' : 'HP already full');
  }
  if (e.rh) {
    const r = character.rads || 0;
    character.rads = Math.max(0, r - e.rh);
    msgs.push('removed ' + (r - character.rads) + ' radiation');
  }
  if (e.irr && i.noirr) msgs.push('not irradiated (preserved)');
  if (e.irr && !i.noirr) {
    const imm = character.origin === 'ghoul' || character.origin === 'sm';
    let fx = 0;
    for (let k = 0; k < e.irr; k++) {
      const r = 1 + Math.floor(Math.random() * 6);
      if (r >= 5) fx++;
    }
    if (fx && !imm && !(hasPerk('Lead Belly') && perkRank('Lead Belly') > 1)) {
      character.rads = (character.rads || 0) + fx;
      msgs.push('irradiated: took ' + fx + ' radiation (rolled ' + e.irr + ' CD)');
    } else
      msgs.push(
        imm && fx ? 'irradiated, but you’re immune' : 'irradiated: rolled ' + e.irr + ' CD, no radiation',
      );
  }
  if (e.cure) {
    character.addict = [];
    msgs.push('cured all addictions');
  }
  const addN = e.alc ? 2 : e.add;
  if (addN && !(e.alc && hasPerk('Party Boy / Party Girl'))) {
    const key = e.alc ? 'Alcohol' : n;
    character.doses = character.doses || {};
    character.doses[key] = (character.doses[key] || 0) + 1;
    const res = perkRank('Chem Resistant');
    const dice = Math.max(0, character.doses[key] - (e.alc ? 0 : res));
    let fx = 0;
    for (let k = 0; k < dice; k++) {
      if (1 + Math.floor(Math.random() * 6) >= 5) fx++;
    }
    if (!e.alc && res >= 2) msgs.push('Chem Resistant: no addiction roll');
    else if (fx >= addN) {
      character.addict = [...new Set([...(character.addict || []), key])];
      msgs.push('ADDICTED to ' + key + ' (rolled ' + dice + ' CD, ' + fx + ' Effects)');
    } else
      msgs.push(
        'addiction roll ' + dice + ' CD: ' + fx + ' Effect' + (fx === 1 ? '' : 's') + ' (needs ' + addN + ')',
      );
  }
  if (e.note && !keep) msgs.push(e.note);
  character.invAdj = character.invAdj || {};
  character.invAdj[id] = (character.invAdj[id] || 0) - 1;
  inventoryMessage = n + ': ' + (msgs.join('; ') || 'used') + '.';
}
/** end an active effect (silent: no message) */
export function removeEffect(effectId, silent?) {
  const f = activeEffects().find((x) => x.id === effectId);
  if (!f) return;
  character.fx = activeEffects().filter((x) => x.id !== effectId);
  if (f.mhp) {
    const m = derivedStats().hp;
    if (character.hpCur != null && character.hpCur > m) character.hpCur = m;
  }
  if (!silent) inventoryMessage = f.n + ' wore off.';
}
/** add an item (or more of one) to the inventory */
export function addInventoryItem(name: string, quantity: number, extra?: any) {
  character.invAdd = (character.invAdd || []).concat([
    Object.assign(
      { id: 'add:' + Date.now() + Math.random().toString(36).slice(2, 6), n: name, q: quantity },
      extra || {},
    ),
  ]);
}
