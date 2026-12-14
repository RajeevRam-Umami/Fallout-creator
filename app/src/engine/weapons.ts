// Weapons: what the character carries, mods, the to-hit and damage numbers, and ammo.
import { SKILLS } from '../data/attributes';
import { WEAPON_MODS, WEAPON_MOD_SLOTS } from '../data/weapon-mods';
import {
  BLADED_WEAPONS,
  DAMAGE_EFFECTS,
  FIRE_WEAPONS,
  KIT_WEAPON_NAMES,
  QUALITY_DESCRIPTIONS,
  RANGE_STEPS,
  ROBOT_ARM_WEAPONS,
  SHOTGUNS,
  WEAPONS,
  WEAPON_AMMO,
  WEAPON_VARIANTS,
} from '../data/weapons';
import {
  derivedStats,
  effectiveAttribute,
  hasPerk,
  hasSurvivorTrait,
  isRobot,
  isTagSkill,
  perkRank,
  skillRank,
} from './character';
import { kitAmount, startingGear } from './gear';
import { activeEffects } from './inventory';
import { character } from './store';

/** all weapons the character owns: starting kit, robot arm attachments and anything added */
export function weaponInventory() {
  const { pack, tag } = startingGear(),
    out = [],
    cnt = {};
  [...pack, ...tag].forEach((it) => {
    const lo = it.toLowerCase();
    const hit = KIT_WEAPON_NAMES.find(([k]) => (k.startsWith('^') ? new RegExp(k).test(lo) : lo.includes(k)));
    if (!hit) return;
    const lab = hit[1];
    cnt[lab] = (cnt[lab] || 0) + 1;
    const v = WEAPON_VARIANTS[lab];
    out.push({
      id: 'kit:' + lab + '#' + cnt[lab],
      n: v ? v[0] : lab,
      label: lab,
      pre: v ? v[1] : null,
      vnote: (v && v[2]) || '',
      kit: 1,
      src: it,
    });
  });
  if (!isRobot()) out.unshift({ id: 'base:unarmed', n: 'Unarmed Strike', label: 'Unarmed Strike', kit: 1 });
  (character.wadd || []).forEach((x) => {
    if (WEAPONS[x.n]) out.push({ id: x.id, n: x.n, label: x.n });
  });
  return out;
}
/** ready starting-kit weapons the first time they appear */
export function syncStartingWeapons() {
  character.weq = character.weq || {};
  character.wseen = character.wseen || {};
  character.wmods = character.wmods || {};
  const weaponItems = weaponInventory();
  weaponItems
    .filter((i) => i.kit && !character.wseen[i.id])
    .forEach((i) => {
      character.wseen[i.id] = 1;
      character.weq[i.id] = true;
      if (i.pre) character.wmods[i.id] = Object.assign({}, i.pre);
    });
  const ids = new Set(weaponItems.map((i) => i.id));
  for (const k in character.weq) if (!ids.has(k)) delete character.weq[k];
  for (const k in character.wmods) if (!ids.has(k)) delete character.wmods[k];
}
function applyWeaponMods(n, mods) {
  const [sk, base, ef0, ty0, fr0, rg0, q0, note] = WEAPONS[n],
    wm = WEAPON_MOD_SLOTS[n],
    cat = wm && wm[0];
  let dmg = base,
    fr = fr0,
    rg = rg0,
    ty = ty0,
    ammo = WEAPON_AMMO[n] || null,
    shots = n === 'Laser Musket' ? 2 : 1,
    bay = null,
    shred = false;
  const notes = [],
    used = [],
    perks = [];
  const eff: any = {},
    q = new Set<string>(q0 ? q0.split(', ') : []);
  (ef0 ? ef0.split(', ') : []).forEach((e) => {
    const m = e.match(/Piercing (\d)/);
    if (m) eff.Piercing = +m[1];
    else eff[e] = 1;
  });
  const addQ = (x) => {
    if (DAMAGE_EFFECTS.includes(x)) {
      if (x === 'Piercing') eff.Piercing = (eff.Piercing || 0) + 1;
      else eff[x] = 1;
      return;
    }
    if (x === 'Accurate' && q.has('Inaccurate')) {
      q.delete('Inaccurate');
      return;
    }
    if (x === 'Inaccurate' && q.has('Accurate')) {
      q.delete('Accurate');
      return;
    }
    q.add(x);
  };
  const slotsOrder = wm ? Object.keys(wm[1]) : [];
  slotsOrder.forEach((sl) => {
    const mn = mods && mods[sl];
    if (!mn) return;
    const M = WEAPON_MODS[cat + ':' + mn];
    if (!M) return;
    const e = M.e;
    used.push({ sl, M });
    if (M.k) perks.push(M.k);
    if (e.set != null) dmg = e.set;
    if (e.d) dmg += e.d;
    if (e.fr && fr !== '') fr = Math.max(0, +fr + e.fr);
    if (e.rg && rg) rg = RANGE_STEPS[Math.max(0, Math.min(3, RANGE_STEPS.indexOf(rg) + e.rg))];
    (e.rem || []).forEach((x) => {
      q.delete(x);
      delete eff[x];
    });
    (e.add || []).forEach(addQ);
    if (e.ty) ty = e.ty;
    if (e.ammo) ammo = e.ammo;
    if (e.shots) shots = e.shots;
    if (e.bay) bay = e.bay;
    if (e.shred) shred = true;
    if (e.note) notes.push(mn + ': ' + e.note);
  });
  if (note) notes.push(note);
  const pre = used.map((u) => u.M.p).filter(Boolean);
  let name = n;
  if (used.some((u) => u.sl === 'Stock')) {
    if (/ Gun$/.test(n)) name = n.replace(/ Gun$/, ' Rifle');
    else if (/Pistol$/.test(n)) name = n.replace(/Pistol$/, 'Rifle');
    else if (n === 'Pipe Bolt-Action' || n === 'Pipe Revolver') name = n + ' Rifle';
  }
  return {
    sk,
    dmg,
    fr,
    rg,
    ty,
    ammo,
    shots,
    bay,
    shred,
    eff,
    q: [...q],
    notes,
    used,
    perks,
    name: [...new Set(pre)].join(' ') + (pre.length ? ' ' : '') + name,
  };
}
function weaponAmmoType(i) {
  const n = i.n;
  if (ROBOT_ARM_WEAPONS[n]) return n.replace(/ Arm$/, '') + ' arm ammo';
  const sk = WEAPONS[n][0];
  if (sk === 'Throwing' || sk === 'Explosives') return n;
  if (sk === 'Melee Weapons' || sk === 'Unarmed') return null;
  return applyWeaponMods(n, character.wmods[i.id]).ammo;
} // Power Armor frame: STR 11 while powered
/** everything shown on a weapon card: TN, crit range, damage with every bonus, qualities, ammo and the gun bash */
export function weaponStats(weaponItem) {
  const n = weaponItem.n,
    A = applyWeaponMods(n, character.wmods && character.wmods[weaponItem.id]),
    { sk, ty, fr, rg } = A,
    a = SKILLS.find((x) => x[0] === sk)[1],
    stats = derivedStats(),
    r = skillRank(sk),
    tag = isTagSkill(sk);
  const q = A.q,
    th = q.includes('Two-Handed'),
    melee = sk === 'Melee Weapons' || sk === 'Unarmed',
    ranged = !melee,
    heavy = sk === 'Big Guns';
  const parts = [[WEAPONS[n][1], 'base']];
  if (A.dmg !== WEAPONS[n][1]) parts.push([A.dmg - WEAPONS[n][1], 'mods']);
  const eff = Object.assign({}, A.eff),
    gained = [];
  const addE = (e, why) => {
    if (e === 'Piercing') {
      eff.Piercing = (eff.Piercing || 0) + 1;
    } else if (!eff[e]) eff[e] = 1;
    else return;
    gained.push(e === 'Piercing' ? '+Piercing 1 (' + why + ')' : e + ' (' + why + ')');
  };
  const pr = (x) => perkRank(x);
  if (melee && stats.melee)
    parts.push([stats.melee, hasSurvivorTrait('heavy') ? 'STR + Heavy Handed' : 'STR bonus']);
  if (pr('Commando') && ranged && !heavy && +fr >= 3) parts.push([pr('Commando'), 'Commando']);
  if (
    pr('Gunslinger') &&
    ranged &&
    !th &&
    fr !== '' &&
    +fr <= 2 &&
    ['Small Guns', 'Energy Weapons'].includes(sk)
  )
    parts.push([pr('Gunslinger'), 'Gunslinger']);
  if (
    pr('Rifleman') &&
    ranged &&
    th &&
    !heavy &&
    fr !== '' &&
    +fr <= 2 &&
    ['Small Guns', 'Energy Weapons'].includes(sk)
  ) {
    parts.push([pr('Rifleman'), 'Rifleman']);
    if (pr('Rifleman') > 1) addE('Piercing', 'Rifleman 2');
  }
  if (pr('Laser Commander') && sk === 'Energy Weapons')
    parts.push([pr('Laser Commander'), 'Laser Commander']);
  if (pr('Size Matters') && heavy) parts.push([pr('Size Matters'), 'Size Matters']);
  if (
    pr('Pyromaniac') &&
    (FIRE_WEAPONS.includes(n) ||
      /Flamer Barrel|Napalm|Ignition/.test(JSON.stringify(character.wmods[weaponItem.id] || {})))
  )
    parts.push([pr('Pyromaniac'), 'Pyromaniac']);
  if (pr('Iron Fist') && sk === 'Unarmed') {
    parts.push([1, 'Iron Fist']);
    if (pr('Iron Fist') > 1) addE('Vicious', 'Iron Fist 2');
  }
  if (hasPerk('Big Leagues') && sk === 'Melee Weapons' && th) addE('Vicious', 'Big Leagues');
  if (hasPerk('Piercing Strike') && (sk === 'Unarmed' || BLADED_WEAPONS.includes(n)))
    addE('Piercing', 'Piercing Strike');
  if (hasPerk('Shotgun Surgeon') && SHOTGUNS.includes(n)) addE('Piercing', 'Shotgun Surgeon');
  if (hasPerk('Demolition Expert') && q.includes('Blast')) addE('Vicious', 'Demolition Expert');
  activeEffects().forEach((f) => {
    if (f.cd) parts.push([f.cd, f.n]);
    if (f.mcd && melee) parts.push([f.mcd, f.n]);
  });
  const total = parts.reduce((x, [v]) => x + v, 0);
  const sit: string[] = [];
  const P = (p: string, t: string) => hasPerk(p) && sit.push(p + ': ' + t);
  if (activeEffects().some((f) => f.n === 'Calmex')) sit.push('Calmex: +2 CD on sneak attacks');
  if (melee) {
    P('Ninja', '+2 CD on sneak attacks');
    P('Blitz', 're-roll 1d20 if you moved into reach this turn');
    P('Slayer', 'spend 1 Luck to make a hit a critical');
    P('Adrenalin Rush', 'count STR as 10 while hurt');
    if (sk === 'Unarmed') P('Paralyzing Palm', 'aimed strikes gain Stun');
  }
  if (ranged) {
    P('Center Mass', 'torso shots at no penalty, re-roll 1d20');
    P('Awareness', 'Aim at a close target: next attack +Piercing 1');
    P('Concentrated Fire', 're-roll up to 3 CD when spending extra ammo');
    P('Gun Fu', 'spend AP + ammo to hit extra targets');
    P('Quick Hands', '2 AP for +2 Fire Rate');
    if (q.includes('Suppressed')) P('Mister Sandman', '+2 CD on sneak attacks');
    if (th && q.includes('Accurate')) P('Sniper', 'Aim to pick hit location free');
    if (q.some((x) => /Thrown/.test(x))) P('Heave Ho!', '1 AP for one more range step');
  }
  P('Steady Aim', 'Aim for extra re-rolls');
  P('Finesse', 'once per fight re-roll all damage dice');
  P('Better Criticals', 'spend 1 Luck to make a hit a critical');
  P('Nerd Rage!', '+' + pr('Nerd Rage!') + ' CD below ¼ HP');
  P('Black Widow / Lady Killer', '+1 CD vs your chosen gender');
  P('Entomologist', '+Piercing 1 vs insects');
  P('Hunter', 'Vicious vs mutated animals');
  if (ty === 'Radiation' || eff.Radioactive) P('Nuclear Physicist', '+1 rad damage per Effect');
  if (hasSurvivorTrait('fast') && ranged)
    sit.push('Fast Shot: a second ranged attack costs 1 AP, but you can’t Aim');
  let comp = 20;
  if (q.includes('Unreliable')) comp--;
  if (hasSurvivorTrait('heavy') && melee) comp--;
  const effs = Object.keys(eff).map((k) => (k === 'Piercing' ? 'Piercing ' + eff.Piercing : k));
  // gun bash / bayonet
  let bash = null;
  const gun = ['Small Guns', 'Energy Weapons', 'Big Guns'].includes(sk) && !ROBOT_ARM_WEAPONS[n];
  if (gun) {
    const btn = skillRank('Melee Weapons') + effectiveAttribute('STR'),
      bc = 19 + (hasSurvivorTrait('heavy') ? 0 : 1);
    if (A.bay) bash = { n: 'Bayonet', tn: btn, dmg: A.bay[0] + stats.melee, eff: ['Piercing 1'], comp: bc };
    else if (A.shred) bash = { n: 'Shredder', tn: btn, dmg: (+fr || 0) + stats.melee, eff: [], comp: bc };
    else
      bash = {
        n: 'Gun bash',
        tn: btn,
        dmg: (th ? 3 : 2) + stats.melee,
        eff: ['Stun'].concat(hasPerk('Basher') ? ['Vicious'] : []),
        comp: bc,
      };
    bash.parts =
      (bash.n === 'Gun bash'
        ? th
          ? '3 two-handed'
          : '2 one-handed'
        : bash.n === 'Shredder'
          ? fr + ' (fire rate)'
          : '4 bayonet') + (stats.melee ? ' +' + stats.melee + ' STR' : '');
  }
  const gat = q.includes('Gatling');
  return {
    n,
    name:
      weaponItem.label &&
      WEAPON_VARIANTS[weaponItem.label] &&
      !(
        character.wmods[weaponItem.id] &&
        Object.keys(character.wmods[weaponItem.id]).length >
          Object.keys(WEAPON_VARIANTS[weaponItem.label][1]).length
      )
        ? weaponItem.label
        : A.name,
    sk,
    a,
    av: effectiveAttribute(a),
    r,
    tn: effectiveAttribute(a) + r,
    tag,
    crit: tag && r > 0 ? r : 1,
    comp,
    parts,
    total,
    effs,
    gained,
    ty,
    fr,
    rg,
    q,
    note: A.notes.join(' '),
    sit,
    ranged,
    melee,
    bash,
    A,
    gat,
    ammo: weaponAmmoType(weaponItem),
    shots: A.shots,
    perks: A.perks,
  };
}
/** ammo from the starting kit, by type, and which amounts still need rolling */
export function startingAmmo() {
  syncStartingWeapons();
  const { pack, tag } = startingGear(),
    weaponItems = weaponInventory(),
    out = {},
    un = {};
  const put = (t, s) => {
    if (!t) return;
    const a = kitAmount(s);
    out[t] = (out[t] || 0) + a.n;
    if (a.unrolled) un[t] = 1;
  };
  const firstGun = (sk) => {
    const g = weaponItems.find((i) => WEAPONS[i.n] && WEAPONS[i.n][0] === sk && character.weq[i.id]);
    return g ? weaponAmmoType(g) : null;
  };
  [...pack, ...tag].forEach((s) => {
    const lo = s.toLowerCase();
    if (/fusion cell/.test(lo)) put('Fusion Cell', s);
    else if (/rounds of ammo for that gun/.test(lo)) {
      const g = weaponItems.find((i) => i.kit && WEAPONS[i.n] && WEAPONS[i.n][0] === 'Small Guns');
      put(g ? weaponAmmoType(g) : 'Gun ammo', s);
    } else if (/extra rounds for a gun/.test(lo)) put(firstGun('Small Guns') || 'Small Guns ammo', s);
    else if (/rounds of (\S+) ammo/.test(lo)) put(lo.match(/rounds of (\S+) ammo/)[1], s);
    else if (/flamer fuel/.test(lo)) put('Flamer Fuel', s);
    else {
      const hit = KIT_WEAPON_NAMES.find(([k]) => !k.startsWith('^') && lo.includes(k));
      if (hit && WEAPONS[hit[1]] && ['Throwing', 'Explosives'].includes(WEAPONS[hit[1]][0])) put(hit[1], s);
    }
  });
  weaponItems
    .filter((i) => ROBOT_ARM_WEAPONS[i.n] && weaponAmmoType(i))
    .forEach((i) => {
      out[weaponAmmoType(i)] = (out[weaponAmmoType(i)] || 0) + 20;
    });
  return { start: out, un };
}
/** rounds of an ammo type the character has now */
export function ammoCount(ammoType) {
  const s = startingAmmo().start[ammoType] || 0;
  return Math.max(0, s + ((character.ammoAdj || {})[ammoType] || 0));
}
/** ammo types to list: from the kit, carried weapons or added since */
export function ammoTypes() {
  const s = startingAmmo().start,
    t = new Set(Object.keys(s));
  weaponInventory()
    .filter((i) => character.weq[i.id])
    .forEach((i) => {
      const a = weaponAmmoType(i);
      if (a) t.add(a);
    });
  Object.keys(character.ammoAdj || {}).forEach((k) => t.add(k));
  return [...t];
}
/** set how many rounds of a type the character has */
export function setAmmo(ammoType, count) {
  character.ammoAdj = character.ammoAdj || {};
  character.ammoAdj[ammoType] = Math.max(0, count) - (startingAmmo().start[ammoType] || 0);
}

/** a mod's effect in words, e.g. '+1 CD, gain Piercing 1' */
export const describeModEffect = (effect) => {
  const o = [];
  if (effect.set != null) o.push('damage becomes ' + effect.set + ' CD');
  if (effect.d) o.push((effect.d > 0 ? '+' : '') + effect.d + ' CD');
  if (effect.fr) o.push((effect.fr > 0 ? '+' : '') + effect.fr + ' Fire Rate');
  if (effect.rg) o.push((effect.rg > 0 ? '+' : '') + effect.rg + ' range');
  (effect.add || []).forEach((x) => o.push('gain ' + (x === 'Piercing' ? 'Piercing 1' : x)));
  (effect.rem || []).forEach((x) => o.push('remove ' + x));
  if (effect.ty) o.push(effect.ty + ' damage');
  if (effect.ammo) o.push(effect.ammo + ' ammo');
  if (effect.shots) o.push(effect.shots + ' shots per attack');
  if (effect.bay) o.push('bayonet: ' + effect.bay[0] + ' CD melee');
  if (effect.shred) o.push('melee damage = Fire Rate');
  if (effect.note && !o.length) o.push(effect.note.replace(/\.$/, ''));
  return o.join(', ');
};
/** one-line feedback under a weapon card (shots used, why a mod can't fit) */
export let weaponMessages: Record<string, string> = {};
export function setWeaponMessage(weaponId: string, message: string) {
  weaponMessages = { [weaponId]: message };
}
export function clearWeaponMessages() {
  weaponMessages = {};
}
/** rules text for a weapon quality or effect, for its tooltip */
export const qualityTooltip = (quality: string): string => {
  const k = /^Piercing/.test(quality) ? 'Piercing' : quality;
  return QUALITY_DESCRIPTIONS[k] || '';
};
/** equipped weapons as rows for the summary and the PDF */
export function weaponSheetRows() {
  syncStartingWeapons();
  const out = [];
  weaponInventory()
    .filter((i) => character.weq[i.id])
    .forEach((i) => {
      const weapon = weaponStats(i);
      out.push([
        weapon.name,
        weapon.sk,
        weapon.tn,
        weapon.tag ? 'Yes' : '',
        weapon.total + ' CD',
        weapon.effs.join(', '),
        weapon.ty,
        weapon.fr,
        weapon.rg,
        weapon.q.join(', '),
        weapon.ammo ? String(ammoCount(weapon.ammo)) : '',
      ]);
      if (weapon.bash && character.weq[i.id])
        out.push([
          '  ' + weapon.bash.n,
          'Melee Weapons',
          weapon.bash.tn,
          isTagSkill('Melee Weapons') ? 'Yes' : '',
          weapon.bash.dmg + ' CD',
          weapon.bash.eff.join(', '),
          'Physical',
          '',
          '',
          '',
          '',
        ]);
    });
  return out;
}
