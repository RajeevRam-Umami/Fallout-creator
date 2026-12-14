// Survival needs: hunger, thirst, sleep and Fatigue (core rulebook p.191).
import { NEEDS } from '../data/survival';
import { isRobot } from './character';
import { character } from './store';

/** the character's needs, created on first use */
export const survivalNeeds = () => character.surv || (character.surv = { h: 1, t: 1, s: 0, f: 0 });
/** move Hunger/Thirst on after eating or drinking; returns a note for the message */
export function updateNeedsAfterUse(item) {
  if (isRobot() || !item) return '';
  const needs = survivalNeeds(),
    m = [],
    n = item.n;
  if (item.cat === 'food') {
    const st_ = item.e.irr ? 1 : 2;
    needs.h = Math.max(0, needs.h - st_);
    m.push('Hunger: ' + NEEDS[0][3][needs.h]);
    if (/soup|stew/i.test(n)) {
      needs.t = Math.max(0, needs.t - 1);
      m.push('Thirst: ' + NEEDS[1][3][needs.t]);
    }
  }
  if (item.cat === 'drink') {
    const st_ = /^Purified Water$/i.test(n) ? 2 : 1;
    needs.t = Math.max(0, needs.t - st_);
    m.push('Thirst: ' + NEEDS[1][3][needs.t]);
  }
  return m.join(' · ');
}
