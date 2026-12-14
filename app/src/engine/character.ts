// Character rules: origin, S.P.E.C.I.A.L., skills, perks, level and the derived stats (HP, Defense, carry weight…).
// Everything here reads `character` and the game data; nothing here changes state.
import { SKILLS, SPECIAL_KEYS } from '../data/attributes';
import { ORIGINS } from '../data/origins';
import { PERKS, PERK_RANK_LEVEL_STEP } from '../data/perks';
import { wornApparel } from './apparel';
import { backpackCarryBonus, effectDR, effectTotal, encumbrance } from './inventory';
import { isPowerArmourPowered } from './power-armour';
import { character } from './store';

/** the chosen origin's data (from ORIGINS), or undefined before one is picked */
export const currentOrigin = () => ORIGINS.find((o) => o.id === character.origin);
/** true if the character is a Survivor with this trait id */
export const hasSurvivorTrait = (traitId) =>
  character.origin === 'surv' && character.traits.includes(traitId);
/** an attribute before any points are spent: 5, plus the origin's modifier and Gifted */
export const baseAttribute = (key) =>
  5 +
  ((currentOrigin() && currentOrigin().mod && currentOrigin().mod[key]) || 0) +
  (hasSurvivorTrait('gift') && character.gifted.includes(key) ? 1 : 0);
/** highest value the origin allows for an attribute (usually 10) */
export const attributeMax = (key) =>
  (currentOrigin() && currentOrigin().max && currentOrigin().max[key]) || 10;
/** an attribute as set at creation (base + points spent), before level-up gains */
export const creationAttribute = (key) => Math.min(attributeMax(key), baseAttribute(key) + character.d[key]);
const levelUpEntries = () => character.lv.concat(character.lu ? [character.lu] : []);
/** an attribute's current value, including Intense Training from levelling */
export const attribute = (key) =>
  Math.min(attributeMax(key), creationAttribute(key) + levelUpEntries().filter((e) => e.it === key).length);
/** S.P.E.C.I.A.L. points still to spend at creation (5 in total) */
export const specialPointsLeft = () => 5 - SPECIAL_KEYS.reduce((a, k) => a + character.d[k], 0);
/** how many tag skills the character picks (3, plus Brotherhood/Vault origins and the Educated trait) */
export const maxTagSkills = () =>
  3 + (['bos', 'vault'].includes(character.origin) ? 1 : 0) + (hasSurvivorTrait('edu') ? 1 : 0);
/** a tag skill the origin gives for free (ghouls get Survival) */
export const freeTagSkill = () => (character.origin === 'ghoul' ? 'Survival' : '');
/** tagged at creation, chosen or free */
export const isCreationTag = (skill) => character.tags.includes(skill) || skill === freeTagSkill();
/** tagged at creation or by the Tag! perk when levelling */
export const isTagSkill = (skill) => isCreationTag(skill) || levelUpEntries().some((e) => e.tagp === skill);
/** a skill's rank at creation: 2 for a tag skill plus points bought, max 3 */
export const creationSkillRank = (skill) =>
  Math.min(3, (isCreationTag(skill) ? 2 : 0) + (character.buy[skill] || 0));
/** highest rank a skill can reach (super mutants are capped at 4) */
export const maxSkillRank = () => (character.origin === 'sm' ? 4 : 6);
const levelUpSkillRanks = (s) =>
  levelUpEntries().reduce(
    (a, e) =>
      a + (e.skill === s ? 1 : 0) + (e.sk2 || []).filter((x) => x === s).length + (e.tagp === s ? 2 : 0),
    0,
  );
/** a skill's current rank, including level-up gains */
export const skillRank = (skill) =>
  Math.min(maxSkillRank(), creationSkillRank(skill) + levelUpSkillRanks(skill));
const skillPointsTotal = () => 9 + creationAttribute('INT');
/** skill points still to spend at creation (9 + INT) */
export const skillPointsLeft = () =>
  skillPointsTotal() - SKILLS.reduce((a, [s]) => a + (character.buy[s] || 0), 0);
/** perks picked at creation (1, or 2 with the Survivor's extra-perk trait) */
export const maxCreationPerks = () => 1 + (hasSurvivorTrait('perk') ? 1 : 0);
/** how many ranks of a perk the character has, from creation and levelling */
export const perkRank = (perkName) =>
  character.perks.filter((x) => x === perkName).length +
  levelUpEntries().filter((e) => e.perk === perkName).length;
export const hasPerk = (perkName) => perkRank(perkName) > 0;
/** true for Mister Handy (robots skip food, chems and human armour) */
export const isRobot = () => !!(currentOrigin() && currentOrigin().robot);
/** current level (1 + finished level-ups) */
export const characterLevel = () => 1 + character.lv.length;
/** total XP needed to reach a level */
export const xpForLevel = (level) => ((level * (level - 1)) / 2) * 100;
/** everything worked out from the character: HP, Defense, Initiative, carry weight, melee bonus, Luck, poison DR and encumbrance */
export function derivedStats() {
  const S = Object.fromEntries(SPECIAL_KEYS.map((k) => [k, attribute(k)]));
  if (isPowerArmourPowered()) S.STR = 11;
  const str = S.STR;
  let melee = str >= 11 ? 3 : str >= 9 ? 2 : str >= 7 ? 1 : 0;
  if (hasSurvivorTrait('heavy')) melee++;
  let carry = isRobot() ? 150 : 150 + str * (hasSurvivorTrait('small') ? 5 : 10);
  carry += 25 * perkRank('Strong Back');
  if (isRobot() && character.eq) wornApparel().forEach((w) => (carry += w.a.cw || 0));
  if (!isRobot()) carry += backpackCarryBonus(str);
  carry += effectTotal('carry');
  const enc = encumbrance(carry);
  const imm = character.origin === 'ghoul' || character.origin === 'sm' || isRobot();
  const hpUp = levelUpEntries().filter((e) => e.hp).length;
  return {
    S,
    hp: Math.max(
      0,
      S.END + S.LCK + hpUp + perkRank('Life Giver') * S.END + effectTotal('mhp') - (character.rads || 0),
    ),
    def: S.AGI >= 9 ? 2 : 1,
    init: enc.lvl === 99 ? 0 : Math.max(0, S.PER + S.AGI - enc.lvl),
    enc,
    melee,
    carry,
    luck: S.LCK - (hasSurvivorTrait('gift') ? 1 : 0),
    phys: perkRank('Toughness') + effectDR('p'),
    energy: perkRank('Refractor') + effectDR('e'),
    rad: imm ? 'Immune' : perkRank('Rad Resistance') + effectDR('r'),
    poison: character.origin === 'sm' || isRobot() ? 'Immune' : hasPerk('Snakeater') ? 2 : 0,
  };
}
// what stops perk p being taken at level lvl (own = ranks already held)
/** what stops the character taking a perk at a level (attribute, level, robot or rank limits); empty if they can */
export function missingPerkRequirements(perk, atLevel, ranksOwned) {
  const [n, ranks, r, , f, ex] = perk,
    D = derivedStats().S,
    m = [];
  if (ranksOwned >= ranks) return ['already at max rank'];
  const need = (r.L || 1) + (PERK_RANK_LEVEL_STEP[n] || 0) * ranksOwned;
  if (atLevel < need) m.push('Level ' + need);
  for (const k in r) if (k !== 'L' && D[k] < r[k]) m.push(k + ' ' + r[k]);
  if (f === 'r' && isRobot()) m.push('not a robot');
  if (n === 'Strong Back' && isRobot()) m.push('not for Mister Handy');
  if (ex && hasPerk(ex)) m.push('not with ' + ex);
  return m;
}

/** body type for hit locations and body-part icons */
export const characterBodyType = () => (isRobot() ? 'handy' : 'human');
/** an attribute as used in tests; powered armour sets STR to 11 */
export const effectiveAttribute = (key) => (key === 'STR' && isPowerArmourPowered() ? 11 : attribute(key));
/** what still needs doing on a build step before moving on (shown in the footer) */
export function buildStepProblems(step: number): string[] {
  const p = [];
  if (step >= 0 && !character.origin) p.push('Choose an origin.');
  if (character.origin === 'surv' && character.traits.length < 2)
    p.push('Pick two Survivor traits (or one + Extra perk).');
  if (step >= 1 && step !== 0) {
    if (specialPointsLeft() > 0) p.push(`You have ${specialPointsLeft()} S.P.E.C.I.A.L. point(s) left.`);
    if (specialPointsLeft() < 0) p.push('Too many S.P.E.C.I.A.L. points spent.');
    if (hasSurvivorTrait('gift') && character.gifted.length < 2) p.push('Gifted: pick two attributes.');
  }
  if (step >= 2) {
    if (character.tags.length < maxTagSkills())
      p.push(`Tag ${maxTagSkills() - character.tags.length} more skill(s).`);
    if (skillPointsLeft() > 0) p.push(`You have ${skillPointsLeft()} skill point(s) left.`);
    if (skillPointsLeft() < 0) p.push('Too many skill points spent (your INT changed?).');
    if (
      character.origin === 'bos' &&
      !character.tags.some((t) => ['Energy Weapons', 'Science', 'Repair'].includes(t))
    )
      p.push('Brotherhood: tag Energy Weapons, Science or Repair.');
  }
  if (step >= 3) {
    if (character.perks.length < maxCreationPerks()) p.push('Choose your perk.');
    character.perks.forEach((n) => {
      const pk = PERKS.find((x) => x[0] === n);
      if (pk && missingPerkRequirements(pk, 1, 0).length)
        p.push(n + ': you no longer meet its requirements.');
    });
  }
  if (step >= 4 && !character.pack) p.push('Choose an equipment pack.');
  return step === 0 ? p.slice(0, 2) : p;
}
