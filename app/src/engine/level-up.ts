// Level-up helpers: the step-by-step choices live in character.lu until finished.
import { character } from './store';

/** run something as if the level-up in progress hadn't happened (to show before → after) */
export const withoutLevelUpDraft = (fn) => {
  const k = character.lu;
  character.lu = null;
  try {
    return fn();
  } finally {
    character.lu = k;
  }
};
/** the chosen perk's extra choices are made (Intense Training, Skilled, Tag!) */
export function isLevelUpPerkComplete(levelUp) {
  const p = levelUp.perk;
  if (!p) return true;
  if (p === 'Intense Training') return !!levelUp.it;
  if (p === 'Skilled') return levelUp.sk2.length === 2;
  if (p === 'Tag!') return !!levelUp.tagp;
  return true;
}
/** a finished level-up in words for the history list */
export function describeLevelUp(entry) {
  const o = [];
  if (entry.hp) o.push('+1 max HP');
  if (entry.skill) o.push('+1 ' + entry.skill);
  if (entry.perk) {
    let t = 'Perk: ' + entry.perk;
    if (entry.it) t += ' (' + entry.it + ' +1)';
    if (entry.sk2 && entry.sk2.length) t += ' (' + entry.sk2.join(', ') + ')';
    if (entry.tagp) t += ' (tagged ' + entry.tagp + ')';
    o.push(t);
  }
  (entry.skipped || []).forEach((x) => o.push(x + ' skipped'));
  return o.join('; ') || 'nothing applied';
}
