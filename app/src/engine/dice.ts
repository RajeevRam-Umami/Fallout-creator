// Dice: d20 and combat dice helpers, and the dice roller panel's state.
import { character, notify } from './store';

/** roll 'd20', '2d6' and similar */
export const rollDiceExpression = (expression) => {
  let m = String(expression).match(/^(\d*)d(\d+)$/);
  let t = 0;
  for (let i = 0; i < (+m[1] || 1); i++) t += 1 + Math.floor(Math.random() * +m[2]);
  return t;
};
/** roll n combat dice: total damage and number of Effects */
export const rollCombatDiceWithEffects = (count) => {
  let t = 0,
    e = 0;
  for (let i = 0; i < count; i++) {
    const r = 1 + Math.floor(Math.random() * 6);
    t += [1, 2, 0, 0, 1, 1][r - 1];
    if (r >= 5) e++;
  }
  return { t, e };
};
// enemy card: body map with per-location DR, injuries, conditions
// ---------- dice roller ----------
/** the dice roller panel: dice count, target number, crit and complication ranges, results */
export const roller: any = {
  label: '',
  n: 2,
  tn: '',
  crit: 1,
  comp: 20,
  diff: 1,
  dice: [],
  sel: [],
  ctx: 'player',
  cd: 0,
  cdd: [],
  open: false,
  extra: 0,
};
/** one d6 */
export const rollD6 = () => 1 + Math.floor(Math.random() * 6);
/** combat die face → [damage, effects] */
export const COMBAT_DIE_FACES: Record<number, number[]> = {
  1: [1, 0],
  2: [2, 0],
  3: [0, 0],
  4: [0, 0],
  5: [1, 1],
  6: [1, 1],
};
/** successes and complications for the current d20 roll */
export function rollerResult() {
  const tn = +roller.tn || 0;
  let s = 0,
    c = 0;
  roller.dice.forEach((v) => {
    if (tn && v <= Math.min(roller.crit, tn)) s += 2;
    else if (tn && v <= tn) s += 1;
    if (v >= roller.comp) c++;
  });
  return { s, c };
}
/** open the roller, optionally set up for a weapon or enemy attack */
export function openRoller(setup) {
  Object.assign(
    roller,
    {
      label: '',
      n: 2,
      tn: '',
      crit: 1,
      comp: 20,
      diff: 1,
      cd: 0,
      ctx: character.mode === 'gm' ? 'gm' : 'player',
    },
    setup || {},
    { dice: [], sel: [], cdd: [], open: true },
  );
  notify();
}
/** damage per face of a combat die (d6): 1, 2, 0, 0, 1, 1 */
const COMBAT_DIE_VALUES = [1, 2, 0, 0, 1, 1];
/** total damage of n combat dice (Effects not counted) */
export const rollCombatDice = (count: number) => {
  let total = 0;
  for (let i = 0; i < count; i++) total += COMBAT_DIE_VALUES[Math.floor(Math.random() * 6)];
  return total;
};
export const rollD20 = () => 1 + Math.floor(Math.random() * 20);
