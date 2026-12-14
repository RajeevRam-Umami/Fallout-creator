// Starting gear from the chosen pack: picking options, rolling amounts, and the trinket.
import { GEAR_PACKS, TAG_SKILL_ITEMS, TRINKETS } from '../data/gear-packs';
import { currentOrigin, freeTagSkill } from './character';
import { rollCombatDice, rollD20 } from './dice';
import { character } from './store';

/** the pack's item lines and the tag-skill items, with "pick one" lines resolved to the choice made */
export function startingGear() {
  const P = (GEAR_PACKS[currentOrigin()?.pack] || []).find((p) => p.n === character.pack);
  if (!P) return { pack: [], tag: [] };
  const res = (arr, pre) =>
    arr.map((it, i) => {
      if (typeof it === 'string') return it;
      const k = pre + i;
      if (!character.picks[k] || !it.p.includes(character.picks[k])) character.picks[k] = it.p[0];
      return character.picks[k];
    });
  const pack = res(P.i, P.n + ':');
  const tag = [...character.tags, freeTagSkill()].filter(Boolean).map((s) => {
    const t = TAG_SKILL_ITEMS[s];
    if (typeof t === 'string') return t;
    const k = 'tag:' + s;
    if (!character.picks[k] || !t.p.includes(character.picks[k])) character.picks[k] = t.p[0];
    return character.picks[k];
  });
  return { pack, tag, P };
}
/** a gear line with its dice replaced by the rolled amount, once rolled */
export function withRolledAmount(line) {
  return line
    .replace(/(\d+) \+ (\d+) CD/g, (m, a, b) =>
      character.rolls[line] !== undefined ? `${+a + character.rolls[line]}` : m,
    )
    .replace(/^2d20 extra caps$/, (m) =>
      character.rolls[line] !== undefined ? `${character.rolls[line]} extra caps (2d20)` : m,
    );
}
/** roll every unrolled amount in the gear list, and a trinket if needed */
export function rollAllGear() {
  const { pack, tag } = startingGear();
  [...pack, ...tag].forEach((s) => {
    const m = s.match(/(\d+) \+ (\d+) CD/);
    if (m) character.rolls[s] = rollCombatDice(+m[2]);
    if (s === '2d20 extra caps') character.rolls[s] = rollD20() + rollD20();
  });
  if (needsTrinket() && !character.trinket) character.trinket = TRINKETS[rollD20() - 1];
}
/** the pack includes a personal trinket */
export const needsTrinket = () => startingGear().pack.includes('Personal trinket');
/** how many of something a gear line gives, and whether its dice are still unrolled */
export function kitAmount(line) {
  const m = line.match(/(\d+) \+ (\d+) CD/);
  if (m) return { n: +m[1] + (character.rolls[line] ?? 0), unrolled: character.rolls[line] === undefined };
  const c = line.match(/^(\d+) /);
  return { n: c ? +c[1] : 1, unrolled: false };
}
