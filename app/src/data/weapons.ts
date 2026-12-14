// Weapons (core rulebook ch. 3), their weights, ammo, qualities and named variants.

/** name → [skill, damage CD, damage effects, damage type, fire rate, range (C/M/L/X), qualities, note] */
export const WEAPONS: Record<string, any[]> = {};
/** add a skill's weapons to WEAPONS (missing columns get defaults) */
const defineWeapons = (sk, list) =>
  list.forEach(
    ([n, dm, ef, ty, fr, rg, q, x]) =>
      (WEAPONS[n] = [sk, dm, ef || '', ty || 'Physical', fr ?? '', rg || '', q || '', x || '']),
  );
defineWeapons('Small Guns', [
  ['.44 Pistol', 6, 'Vicious', '', 1, 'C', 'Close Quarters'],
  ['10mm Pistol', 4, '', '', 2, 'C', 'Close Quarters, Reliable'],
  [
    '10mm Auto Pistol',
    3,
    'Burst',
    '',
    4,
    'C',
    'Close Quarters, Inaccurate, Reliable',
    '10mm pistol with an Automatic receiver (core p.100).',
  ],
  ['Flare Gun', 3, '', '', 0, 'M', 'Reliable'],
  ['Assault Rifle', 5, 'Burst', '', 2, 'M', 'Two-Handed'],
  ['Combat Rifle', 5, '', '', 2, 'M', 'Two-Handed'],
  ['Gauss Rifle', 10, 'Piercing 1', '', 1, 'L', 'Two-Handed'],
  ['Hunting Rifle', 6, 'Piercing 1', '', 0, 'M', 'Two-Handed'],
  ['Submachine Gun', 3, 'Burst', '', 3, 'C', 'Inaccurate, Two-Handed'],
  ['Combat Shotgun', 5, 'Spread', '', 2, 'C', 'Inaccurate, Two-Handed'],
  ['Double-Barrel Shotgun', 5, 'Spread, Vicious', '', 0, 'C', 'Inaccurate, Two-Handed'],
  ['Pipe Bolt-Action', 5, 'Piercing 1', '', 0, 'C', 'Unreliable'],
  ['Pipe Gun', 3, '', '', 2, 'C', 'Close Quarters, Unreliable'],
  ['Pipe Revolver', 4, '', '', 1, 'C', 'Close Quarters, Unreliable'],
  ['Railway Rifle', 10, 'Breaking', '', 0, 'M', 'Debilitating, Two-Handed, Unreliable'],
  ['Syringer', 3, '', '', 0, 'M', 'Two-Handed'],
]);
defineWeapons('Energy Weapons', [
  ['Laser Pistol', 4, 'Piercing 1', 'Energy', 2, 'C', 'Close Quarters'],
  ['Institute Laser', 3, 'Burst', 'Energy', 3, 'C', 'Close Quarters, Inaccurate'],
  ['Laser Musket', 5, 'Piercing 1', 'Energy', 0, 'M', 'Two-Handed'],
  ['Plasma Gun', 6, '', 'Physical/Energy', 1, 'C', 'Close Quarters'],
  ['Gamma Gun', 3, 'Piercing 1, Stun', 'Radiation', 1, 'M', 'Blast, Inaccurate'],
]);
defineWeapons('Big Guns', [
  ['Fat Man', 21, 'Breaking, Radioactive, Vicious', '', 0, 'M', 'Blast, Inaccurate, Two-Handed'],
  ['Flamer', 3, 'Burst, Persistent, Spread', 'Energy', 4, 'C', 'Debilitating, Inaccurate, Two-Handed'],
  ['Gatling Laser', 3, 'Burst, Piercing 1', 'Energy', 6, 'M', 'Gatling, Inaccurate, Two-Handed'],
  ['Heavy Incinerator', 5, 'Burst, Persistent, Spread', 'Energy', 3, 'M', 'Debilitating, Two-Handed'],
  ['Junk Jet', 6, '', '', 1, 'M', 'Two-Handed'],
  ['Minigun', 3, 'Burst, Spread', '', 5, 'M', 'Gatling, Inaccurate, Two-Handed'],
  ['Missile Launcher', 11, '', '', 0, 'L', 'Blast, Two-Handed'],
]);
defineWeapons('Melee Weapons', [
  ['Sword', 4, 'Piercing 1', '', '', '', 'Parry'],
  ['Combat Knife', 3, 'Piercing 1'],
  ['Machete', 3, 'Piercing 1'],
  ['Ripper', 4, 'Vicious'],
  ['Shishkebab', 5, 'Piercing 1', 'Energy', '', '', 'Parry'],
  ['Switchblade', 2, 'Piercing 1', '', '', '', 'Concealed'],
  ['Baseball Bat', 4, '', '', '', '', 'Two-Handed'],
  ['Aluminum Baseball Bat', 5, '', '', '', '', 'Two-Handed'],
  ['Board', 4, '', '', '', '', 'Two-Handed'],
  ['Lead Pipe', 3],
  ['Pipe Wrench', 3],
  ['Pool Cue', 3, '', '', '', '', 'Two-Handed'],
  ['Rolling Pin', 3],
  ['Baton', 3],
  ['Sledgehammer', 5, '', '', '', '', 'Two-Handed'],
  ['Super Sledge', 6, 'Breaking', '', '', '', 'Two-Handed'],
  ['Tire Iron', 3],
  ['Walking Cane', 3],
]);
defineWeapons('Unarmed', [
  ['Unarmed Strike', 2],
  ['Boxing Glove', 3, 'Stun'],
  ['Deathclaw Gauntlet', 5, 'Piercing 1'],
  ['Knuckles', 3, '', '', '', '', 'Concealed'],
  ['Power Fist', 4, 'Stun'],
]);
defineWeapons('Throwing', [
  ['Throwing Knives', 3, 'Piercing 1', '', '', 'C', 'Concealed, Suppressed, Thrown (C)'],
  ['Tomahawk', 4, 'Piercing 1', '', '', 'C', 'Suppressed, Thrown (C)'],
  ['Javelin', 4, 'Piercing 1', '', '', 'M', 'Suppressed, Thrown (M)'],
]);
defineWeapons('Explosives', [
  ['Baseball Grenade', 5, '', '', '', 'M', 'Blast, Thrown (M)'],
  ['Frag Grenade', 6, '', '', '', 'M', 'Blast, Thrown (M)'],
  ['Molotov Cocktail', 4, 'Persistent', 'Energy', '', 'M', 'Blast, Thrown (M)'],
  ['Nuka Grenade', 9, 'Breaking, Radioactive, Vicious', 'Energy', '', 'M', 'Blast, Thrown (M)'],
  ['Plasma Grenade', 9, '', 'Energy', '', 'M', 'Blast, Thrown (M)'],
  ['Pulse Grenade', 6, 'Stun', 'Energy', '', 'M', 'Blast, Thrown (M)'],
  ['Bottlecap Mine', 6, '', '', '', '', 'Blast, Mine'],
  ['Frag Mine', 6, '', '', '', '', 'Blast, Mine'],
]);
/** Mister Handy arm attachments (built in; no weight) */
export const ROBOT_ARM_WEAPONS: Record<string, any> = {};
[
  ['10mm Auto Pistol Arm', '10mm Auto Pistol'],
  ['Flamer Arm', 'Flamer'],
  ['Laser Emitter Arm', 'Laser Pistol'],
].forEach(
  ([n, b]) =>
    (ROBOT_ARM_WEAPONS[n] = [...WEAPONS[b].slice(0, 7), 'Built-in arm attachment; starts with 20 shots.']),
);
ROBOT_ARM_WEAPONS['Buzz-Saw Arm'] = [
  'Melee Weapons',
  3,
  'Piercing 1',
  'Physical',
  '',
  '',
  '',
  'Built-in arm attachment.',
];
ROBOT_ARM_WEAPONS['Pincer Arm'] = ['Unarmed', 2, '', 'Physical', '', '', '', 'Built-in arm attachment.'];
Object.assign(WEAPONS, ROBOT_ARM_WEAPONS);
/** weapons some perks single out (Blacksmith, Pyromaniac, Scattered Shot) */
export const BLADED_WEAPONS = [
    'Sword',
    'Combat Knife',
    'Machete',
    'Ripper',
    'Shishkebab',
    'Switchblade',
    'Buzz-Saw Arm',
  ],
  FIRE_WEAPONS = ['Flamer', 'Heavy Incinerator', 'Molotov Cocktail', 'Flamer Arm'],
  SHOTGUNS = ['Combat Shotgun', 'Double-Barrel Shotgun'];
/** starting-kit wording → weapon name */
export const KIT_WEAPON_NAMES = [
  ['arm: 10mm auto pistol arm', '10mm Auto Pistol Arm'],
  ['arm: buzz-saw', 'Buzz-Saw Arm'],
  ['arm: flamer', 'Flamer Arm'],
  ['arm: laser emitter', 'Laser Emitter Arm'],
  ['arm: pincer', 'Pincer Arm'],
  ['pipe rifle (pipe gun with long barrel', 'Skirmisher Pipe Rifle'],
  ['pipe rifle', 'Pipe Rifle'],
  ['pipe bolt-action', 'Pipe Bolt-Action'],
  ['10mm auto pistol', '10mm Auto Pistol'],
  ['10mm pistol', '10mm Pistol'],
  ['.44 pistol', '.44 Pistol'],
  ['hunting rifle', 'Hunting Rifle'],
  ['laser pistol', 'Laser Pistol'],
  ['pipe gun', 'Pipe Gun'],
  ['combat knife', 'Combat Knife'],
  ['machete', 'Machete'],
  ['switchblade', 'Switchblade'],
  ['baseball bat', 'Baseball Bat'],
  ['lead pipe', 'Lead Pipe'],
  ['pipe wrench', 'Pipe Wrench'],
  ['pool cue', 'Pool Cue'],
  ['rolling pin', 'Rolling Pin'],
  ['baton', 'Baton'],
  ['tire iron', 'Tire Iron'],
  ['knuckles', 'Knuckles'],
  ['molotov', 'Molotov Cocktail'],
  ['baseball grenade', 'Baseball Grenade'],
  ['throwing knives', 'Throwing Knives'],
  ['tomahawk', 'Tomahawk'],
  ['^board$', 'Board'],
];
/** rules text for each weapon quality and damage effect */
export const QUALITY_DESCRIPTIONS: Record<string, string> = {
  Accurate: 'Aim first, then spend up to 3 AP for +1 CD each (can’t combine with extra ammo).',
  Blast:
    'Target a zone (difficulty 2): everyone there takes the damage. A miss still deals half the dice, without effects.',
  'Close Quarters': 'No difficulty increase for shooting while an enemy is in reach.',
  Concealed: 'Hard to spot unless you’re holding it.',
  Debilitating: 'Injuries it causes are 1 harder to treat.',
  Gatling: 'Uses ammo 10 shots at a time; each extra burst adds +2 CD.',
  Inaccurate: 'You get no benefit from Aiming.',
  Mine: 'Placed and primed, it goes off on anyone who comes within reach.',
  Parry: 'Spend 1 AP for +1 Defense against a melee attack.',
  Reliable: 'Ignore the first complication with it each fight.',
  Suppressed: 'Unaware enemies don’t notice the shot unless hit or they pass PER + Survival (diff 2).',
  'Thrown (C)': 'Thrown with AGI + Throwing, ideal range Close.',
  'Thrown (M)': 'Thrown with AGI + Throwing, ideal range Medium.',
  'Two-Handed': 'Using it one-handed adds +2 difficulty.',
  Unreliable: 'Complications on 19–20 (one wider).',
  Burst: 'Each Effect can hit one more target near the first (costs 1 extra shot each).',
  Breaking: 'Each Effect strips 1 cover die, or 1 DR at the location hit.',
  Persistent: 'Effects make the damage repeat on following turns.',
  Radioactive: 'Each Effect adds 1 radiation damage.',
  Spread: 'Each Effect adds another hit for half damage to a random location.',
  Stun: 'Any Effect makes the target lose their normal actions next turn.',
  Vicious: '+1 damage per Effect.',
  Piercing: 'Each Effect ignores X points of the target’s DR.',
};

/** arm attachments a Mister Handy picks from */
export const HANDY_ARM_OPTIONS = ['Pincer', '10mm auto pistol arm', 'Buzz-saw', 'Flamer', 'Laser emitter'];
// weights of weapons and apparel (lbs; 0 = under 1 lb)
/** weapon → weight in lb */
export const WEAPON_WEIGHTS: Record<string, number> = {
  '.44 Pistol': 4,
  '10mm Pistol': 4,
  'Flare Gun': 2,
  'Assault Rifle': 13,
  'Combat Rifle': 11,
  'Gauss Rifle': 16,
  'Hunting Rifle': 10,
  'Submachine Gun': 12,
  'Combat Shotgun': 11,
  'Double-Barrel Shotgun': 9,
  'Pipe Bolt-Action': 3,
  'Pipe Gun': 2,
  'Pipe Revolver': 4,
  'Railway Rifle': 14,
  Syringer: 6,
  'Institute Laser': 4,
  'Laser Musket': 13,
  'Laser Pistol': 4,
  'Plasma Gun': 4,
  'Gamma Gun': 3,
  'Fat Man': 31,
  Flamer: 16,
  'Gatling Laser': 19,
  'Heavy Incinerator': 20,
  'Junk Jet': 30,
  Minigun: 27,
  'Missile Launcher': 21,
  Sword: 3,
  'Combat Knife': 1,
  Machete: 2,
  Ripper: 6,
  Shishkebab: 3,
  Switchblade: 1,
  'Baseball Bat': 3,
  'Aluminum Baseball Bat': 2,
  Board: 3,
  'Lead Pipe': 3,
  'Pipe Wrench': 2,
  'Pool Cue': 1,
  'Rolling Pin': 1,
  Baton: 2,
  Sledgehammer: 12,
  'Super Sledge': 20,
  'Tire Iron': 2,
  'Walking Cane': 2,
  'Boxing Glove': 1,
  'Deathclaw Gauntlet': 10,
  Knuckles: 0,
  'Power Fist': 4,
  'Throwing Knives': 0,
  Tomahawk: 0,
  Javelin: 4,
  'Baseball Grenade': 1,
  'Frag Grenade': 0,
  'Molotov Cocktail': 1,
  'Nuka Grenade': 1,
  'Plasma Grenade': 0,
  'Pulse Grenade': 0,
  'Bottlecap Mine': 1,
  'Frag Mine': 1,
};
/** range letter → name */
export const RANGE_NAMES = { C: 'Close', M: 'Medium', L: 'Long', X: 'Extreme' };
/** named variants → [base weapon, mods fitted, note] */
export const WEAPON_VARIANTS: Record<string, any> = {
  '10mm Auto Pistol': ['10mm Pistol', { Receiver: 'Automatic' }],
  'Pipe Rifle': ['Pipe Gun', { Stock: 'Full Stock' }],
  'Skirmisher Pipe Rifle': [
    'Pipe Gun',
    { Barrel: 'Long Barrel', Stock: 'Full Stock' },
    'Errata (Sept 2022): pipe gun with long barrel and full stock mods. The errata lists .308 ammo for it, but a pipe gun fires .38 unless it has a .308-type receiver; ask your GM which applies.',
  ],
};
/** weapon → ammo type (thrown weapons use themselves) */
export const WEAPON_AMMO: Record<string, string> = {
  '.44 Pistol': '.44 Magnum',
  '10mm Pistol': '10mm',
  'Flare Gun': 'Flare',
  'Assault Rifle': '5.56mm',
  'Combat Rifle': '.45',
  'Gauss Rifle': '2mm EC',
  'Hunting Rifle': '.308',
  'Submachine Gun': '.45',
  'Combat Shotgun': 'Shotgun Shell',
  'Double-Barrel Shotgun': 'Shotgun Shell',
  'Pipe Bolt-Action': '.308',
  'Pipe Gun': '.38',
  'Pipe Revolver': '.45',
  'Railway Rifle': 'Railway Spike',
  Syringer: 'Syringer Ammo',
  'Laser Pistol': 'Fusion Cell',
  'Institute Laser': 'Fusion Cell',
  'Laser Musket': 'Fusion Cell',
  'Plasma Gun': 'Plasma Cartridge',
  'Gamma Gun': 'Gamma Round',
  'Fat Man': 'Mini-Nuke',
  Flamer: 'Flamer Fuel',
  'Gatling Laser': 'Fusion Core',
  'Heavy Incinerator': 'Flamer Fuel',
  'Junk Jet': 'Junk (anything carried)',
  Minigun: '5mm',
  'Missile Launcher': 'Missile',
};
/** ranges from closest to furthest (mods move a weapon along these) */
export const RANGE_STEPS = ['C', 'M', 'L', 'X'];
/** qualities that are damage effects (shown highlighted, triggered by Effects on combat dice) */
export const DAMAGE_EFFECTS = [
  'Burst',
  'Breaking',
  'Persistent',
  'Piercing',
  'Radioactive',
  'Spread',
  'Stun',
  'Vicious',
];
