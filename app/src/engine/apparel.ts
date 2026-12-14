// Apparel: what the character owns and wears, the wearing rules, and damage resistance by location.
import { IMMUNE, findApparel } from '../data/apparel';
import { KIT_APPAREL_MAP } from '../data/gear-packs';
import { derivedStats, isRobot } from './character';
import { startingGear } from './gear';
import { isPowerArmourPieceBroken } from './power-armour';
import { character } from './store';

/** all apparel the character owns: starting kit (pack and tag items) plus anything added in play */
export function apparelInventory() {
  const { pack, tag } = startingGear(),
    out = [],
    cnt = {};
  [...pack, ...tag].forEach((it) => {
    const lo = it.toLowerCase();
    KIT_APPAREL_MAP.forEach(([k, ns]) => {
      if (lo.includes(k))
        ns.forEach((n) => {
          cnt[n] = (cnt[n] || 0) + 1;
          out.push({ id: 'kit:' + n + '#' + cnt[n], a: findApparel(n), kit: 1 });
        });
    });
  });
  (character.added || []).forEach((x) => {
    const a = findApparel(x.n);
    if (a) out.push({ id: x.id, a });
  });
  return out;
}
/** hit-location names for the character's body (Mister Handy has optics, arms and a thruster) */
export const locationNames = () =>
  isRobot()
    ? ['Optics', 'Main body', 'Arm 1', 'Arm 2', 'Arm 3', 'Thruster']
    : ['Head', 'Torso', 'Left arm', 'Right arm', 'Left leg', 'Right leg'];
// which location indexes an item occupies when worn at slot s
/** location indexes a piece covers when worn in a slot */
export function coveredLocations(piece, slot) {
  return {
    frame: [],
    body: [1, 2, 3, 4, 5],
    headbody: [0, 1, 2, 3, 4, 5],
    head: [0],
    torso: [1],
    arm: [slot],
    leg: [slot],
    allbody: [1, 2, 3, 4, 5],
    all: [0, 1, 2, 3, 4, 5],
    optics: [0],
    main: [1],
    arms: [slot],
    thruster: [5],
  }[piece.L];
}
/** slots a piece can go in: two arms, two legs, Handy's three arms, or one fixed place (null) */
export function equipSlots(piece) {
  return piece.L === 'arm' ? [2, 3] : piece.L === 'leg' ? [4, 5] : piece.L === 'arms' ? [2, 3, 4] : [null];
}
/** hats are the one human item a robot can wear (for looks only) */
export const isHat = (piece) => piece.t === 'head' && / Hat$/.test(piece.n);
/** why the character can't wear a piece, or '' if they can */
export function wearRestriction(piece) {
  if (character.gmOK) return '';
  if (isRobot()) {
    if (piece.t === 'plating' || piece.t === 'rarm') return '';
    if (isHat(piece)) return '';
    return 'Mister Handy can’t wear human clothing or armour — only hats, plating and robot armour.';
  }
  if (piece.t === 'plating' || piece.t === 'rarm') return 'Robot armour only fits a Mister Handy.';
  if (character.origin === 'sm' && !/Raider /.test(piece.n))
    return 'Super mutants can only wear raider armour.';
  return '';
}
/** apparel currently worn, each with its slot */
export function wornApparel() {
  const apparelItems = apparelInventory();
  return apparelItems
    .filter((i) => character.eq && character.eq[i.id] !== undefined)
    .map((i) => ({
      ...i,
      s: character.eq[i.id],
    }));
}
/** wear a piece in a slot, taking off whatever it replaces */
export function equipApparel(id, slot) {
  const apparelItems = apparelInventory(),
    it = apparelItems.find((i) => i.id === id);
  if (!it) return;
  const a = it.a,
    worn = wornApparel(),
    off = [];
  const b = wearRestriction(a);
  if (b) {
    setApparelMessage(b);
    return;
  }
  const rm = (w) => {
    delete character.eq[w.id];
    off.push(w.a.n);
  };
  if (a.t === 'pa' && !character.gmOK && !worn.some((w) => w.a.t === 'frame')) {
    setApparelMessage('Power armour pieces go on a Power Armor Frame. Wear the frame first.');
    return;
  }
  if (worn.some((w) => w.a.t === 'frame') && !character.gmOK && (a.t === 'piece' || a.t === 'outfit')) {
    setApparelMessage(
      'You can’t wear armour pieces or outfits inside a Power Armor Frame — only clothing underneath.',
    );
    return;
  }
  if (a.t === 'frame')
    worn.forEach((w) => {
      if (w.a.t === 'piece' || w.a.t === 'outfit') rm(w);
    });
  if (a.t === 'pa')
    worn.forEach((w) => {
      if (
        w.id !== id &&
        (w.a.t === 'pa' || (w.a.t === 'head' && a.L === 'head')) &&
        coveredLocations(w.a, w.s).some((x) => coveredLocations(a, slot).includes(x))
      )
        rm(w);
    });
  if (a.t === 'outfit' && !character.gmOK && worn.some((w) => w.a.t === 'piece')) {
    setApparelMessage('Outfits can’t be worn with armour pieces. Take off your armour first.');
    return;
  }
  if (a.t === 'piece' && !character.gmOK && worn.some((w) => w.a.t === 'outfit')) {
    setApparelMessage('You’re wearing an outfit, which can’t be combined with armour. Take it off first.');
    return;
  }
  const mine = coveredLocations(a, slot);
  worn.forEach((w) => {
    if (w.id === id) return;
    if ((a.t === 'cloth' || a.t === 'outfit') && (w.a.t === 'cloth' || w.a.t === 'outfit')) rm(w);
    else if (a.t === 'head' && w.a.t === 'head') rm(w);
    else if (a.t === 'plating' && w.a.t === 'plating') rm(w);
    else if ((a.t === 'piece' && w.a.t === 'piece') || (a.t === 'rarm' && w.a.t === 'rarm')) {
      if (coveredLocations(w.a, w.s).some((i) => mine.includes(i))) rm(w);
    }
  });
  character.eq[id] = slot;
  setApparelMessage(off.length ? 'Took off ' + off.join(', ') + ' to make room.' : '');
}
/** note shown on the Armour tab after equipping (what came off, why it can't go on) */
export let apparelMessage = '';
export function setApparelMessage(message) {
  apparelMessage = message;
}
/** wear starting-kit apparel the first time it appears (later changes by the player are kept) */
export function syncStartingKit() {
  character.eq = character.eq || {};
  character.seen = character.seen || {};
  apparelInventory()
    .filter((i) => i.kit && !character.seen[i.id])
    .forEach((i) => {
      character.seen[i.id] = 1;
      const worn = wornApparel();
      const a = i.a;
      if (wearRestriction(a)) return;
      const clash = worn.some(
        (w) =>
          ((a.t === 'cloth' || a.t === 'outfit') && (w.a.t === 'cloth' || w.a.t === 'outfit')) ||
          (a.t === 'head' && w.a.t === 'head') ||
          (a.t === 'piece' && w.a.t === 'outfit') ||
          (a.t === 'outfit' && w.a.t === 'piece') ||
          (a.t === 'piece' &&
            w.a.t === 'piece' &&
            coveredLocations(w.a, w.s).some((x) => coveredLocations(a, equipSlots(a)[0]).includes(x))),
      );
      if (!clash) character.eq[i.id] = equipSlots(a)[0];
    });
  const ids = new Set(apparelInventory().map((i) => i.id));
  for (const k in character.eq) if (!ids.has(k)) delete character.eq[k];
}
/** DR by location: physical, energy and radiation from worn apparel, perks and effects */
export function damageResistanceTable() {
  const stats = derivedStats(),
    loc = [0, 1, 2, 3, 4, 5].map(() => ({ p: 0, e: 0, r: 0 }));
  const worn = wornApparel();
  if (isRobot()) {
    worn
      .filter((w) => w.a.t === 'plating')
      .forEach((w) =>
        loc.forEach((x) => {
          x.p += w.a.p;
          x.e += w.a.e;
        }),
      );
    worn
      .filter((w) => w.a.t === 'rarm')
      .forEach((w) =>
        coveredLocations(w.a, w.s).forEach((i) => {
          loc[i].p += w.a.p;
          loc[i].e += w.a.e;
        }),
      );
  } else
    worn.forEach((w) => {
      if (isHat(w.a) && isRobot()) return;
      if (w.a.t === 'pa' && isPowerArmourPieceBroken(w)) return;
      coveredLocations(w.a, w.s).forEach((i) => {
        const x = loc[i];
        x.p = Math.max(x.p, w.a.p);
        x.e = Math.max(x.e, w.a.e);
        x.r = Math.max(x.r, w.a.r);
      });
    });
  return locationNames().map((n, i) => ({
    n,
    p: loc[i].p + stats.phys,
    e: loc[i].e + stats.energy,
    r: stats.rad === 'Immune' || loc[i].r >= IMMUNE ? 'Immune' : loc[i].r + stats.rad,
  }));
}
/** a piece's DR as 'physical / energy / radiation' (robot armour shows as a bonus) */
export const drSummary = (piece) =>
  `${piece.t === 'rarm' ? '+' : ''}${piece.p} / ${piece.t === 'rarm' ? '+' : ''}${piece.e} / ${piece.r >= IMMUNE ? 'Immune' : piece.r}`;
/** where a piece goes, in words ("arms, legs, torso", "Left arm") */
export const coverageText = (piece, slot) =>
  piece.t === 'frame'
    ? 'the frame pieces attach to'
    : piece.t === 'rarm' || piece.L === 'arm' || piece.L === 'leg' || piece.L === 'arms'
      ? slot != null
        ? locationNames()[slot]
        : { arm: 'an arm', leg: 'a leg', arms: 'an arm' }[piece.L] ||
          locationNames()[coveredLocations(piece, null)[0]]
      : {
          body: 'arms, legs, torso',
          headbody: 'head, arms, legs, torso',
          head: 'head',
          torso: 'torso',
          allbody: 'arms, legs, torso',
          all: 'everything',
        }[piece.L];
