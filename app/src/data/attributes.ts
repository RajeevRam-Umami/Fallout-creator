// S.P.E.C.I.A.L. attributes and skills (core rulebook ch. 2).
/** attribute keys in S.P.E.C.I.A.L. order */
export const SPECIAL_KEYS: string[] = ['STR', 'PER', 'END', 'CHA', 'INT', 'AGI', 'LCK'];
/** key → [name, what it covers, what a high score gives] */
export const ATTRIBUTES: Record<string, [string, string, string]> = {
  STR: [
    'Strength',
    'Raw muscle. Melee and unarmed attacks, lifting and carrying.',
    'More carry weight; STR 7+ adds bonus melee damage dice.',
  ],
  PER: [
    'Perception',
    'Noticing things and aiming carefully. Energy weapons, lockpicking, explosives, driving.',
    'Adds to Initiative (who acts first in a fight).',
  ],
  END: ['Endurance', 'Toughness and stamina. Heavy weapons and wilderness survival.', 'Adds to your max HP.'],
  CHA: [
    'Charisma',
    'Charm and force of personality. Talking, trading, leading.',
    'Opens social perks like Dogmeat and Cap Collector.',
  ],
  INT: [
    'Intelligence',
    'Brains and know-how. Medicine, repair, science and hacking.',
    'Every point is one more skill point to spend right now.',
  ],
  AGI: [
    'Agility',
    'Speed, balance and precision. Pistols and rifles, sneaking, throwing.',
    'Adds to Initiative; AGI 9+ raises your Defense to 2.',
  ],
  LCK: [
    'Luck',
    'Fortune. Not tied to any skill, but powers Luck Points.',
    'Adds to max HP; each point is a Luck Point you can spend to re-roll, swap Luck in for another attribute, or add a lucky story detail.',
  ],
};
/** [skill, attribute it usually pairs with, what it's for] */
export const SKILLS: [string, string, string][] = [
  ['Athletics', 'STR', 'Lifting, climbing, jumping, running and swimming.'],
  ['Barter', 'CHA', 'Haggling, buying and selling, knowing what things are worth.'],
  ['Big Guns', 'END', 'Heavy weapons: miniguns, flamers, Fat Mans, gatling lasers.'],
  ['Energy Weapons', 'PER', 'Laser and plasma pistols and rifles.'],
  ['Explosives', 'PER', 'Grenades, mines and Molotovs — or disarming them.'],
  ['Lockpick', 'PER', 'Opening locks without the key.'],
  ['Medicine', 'INT', 'First aid, stabilising the dying, treating injuries and rads.'],
  ['Melee Weapons', 'STR', 'Knives, bats, machetes, sledgehammers.'],
  ['Pilot', 'PER', 'Driving and flying vehicles.'],
  ['Repair', 'INT', 'Fixing and modding gear, crafting, mending robots.'],
  ['Science', 'INT', 'Hacking terminals, programming robots, brewing chems.'],
  ['Small Guns', 'AGI', 'Pistols, rifles and shotguns — the most common weapons.'],
  ['Sneak', 'AGI', 'Moving quietly and staying hidden.'],
  ['Speech', 'CHA', 'Persuading, inspiring, intimidating and lying.'],
  ['Survival', 'END', 'Hunting, foraging, cooking, shelter, resisting hunger and thirst.'],
  ['Throwing', 'AGI', 'Thrown knives, tomahawks and spears.'],
  ['Unarmed', 'STR', 'Punching and kicking, or fist weapons like knuckles.'],
];
/** one-letter column headings for compact stat blocks */
export const SPECIAL_LETTERS: string[] = ['S', 'P', 'E', 'C', 'I', 'A', 'L'];
