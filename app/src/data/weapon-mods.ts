// Weapon mods (core rulebook p.94–117) and which slots each weapon has.
/**
 * 'group:name' → { n name, p perk text, k perk needed to fit, e effect }.
 * Effect keys: d damage change, set damage, fr fire rate, rg range steps, add/rem qualities, ty damage type,
 * ammo, shots per attack, bay bayonet [CD, effects], shred (melee damage = fire rate), note.
 */
export const WEAPON_MODS: any = {};
const defineMods = (cat, list) =>
  list.forEach(([n, p, e, k]) => (WEAPON_MODS[cat + ':' + n] = { n, p, e, k: k || '' }));
defineMods('sg', [
  ['Hardened', 'Hardened', { d: 1 }],
  ['Powerful', 'Powerful', { d: 2 }, 'Gun Nut 1'],
  ['Advanced', 'Advanced', { d: 3, fr: 1 }, 'Gun Nut 2'],
  ['Calibrated', 'Calibrated', { add: ['Vicious'] }],
  ['Automatic', 'Auto', { d: -1, fr: 2, add: ['Burst', 'Inaccurate'] }, 'Gun Nut 1'],
  ['Hair Trigger', 'Hair Trigger', { fr: 1 }, 'Gun Nut 2'],
  ['.38 Receiver', '.38', { set: 4, ammo: '.38' }, 'Gun Nut 4'],
  ['.308 Receiver', '.308', { set: 7, ammo: '.308' }, 'Gun Nut 4'],
  ['.45 Receiver', '.45', { set: 4, fr: 1, ammo: '.45' }, 'Gun Nut 2'],
  ['.50 Receiver', '.50', { set: 8, add: ['Vicious'], ammo: '.50' }, 'Gun Nut 4'],
  ['Automatic Piston', 'Automatic', { fr: 2, rg: -1 }, 'Gun Nut 2'],
  ['Snubnose Barrel', 'Snub-nosed', { add: ['Inaccurate'] }],
  ['Bull Barrel', 'Bull Barrel', { add: ['Reliable'] }, 'Gun Nut 3'],
  ['Long Barrel', 'Long', { rg: 1 }, 'Gun Nut 1'],
  ['Ported Barrel', 'Ported', { rg: 1, fr: 1 }, 'Gun Nut 4'],
  ['Vented Barrel', 'Vented', { rg: 1, fr: 1, add: ['Reliable'] }, 'Gun Nut 4'],
  ['Sawed-off Barrel', 'Sawed Off', { rem: ['Two-Handed'], add: ['Close Quarters'] }],
  ['Finned Barrel', 'Finned', { d: 1, rg: 1 }, 'Gun Nut 2'],
  ['Comfort Grip', 'Comfort', { rem: ['Inaccurate'] }],
  ['Sharpshooter’s Grip', 'Sharpshooter’s', { rem: ['Inaccurate'], add: ['Piercing'] }, 'Gun Nut 1'],
  ['Full Stock', '', { add: ['Two-Handed'], rem: ['Inaccurate'] }],
  ['Marksman’s Stock', 'Marksman’s', { add: ['Two-Handed', 'Accurate'], rem: ['Inaccurate'] }, 'Gun Nut 2'],
  [
    'Recoil-Compensating Stock',
    'Recoil Compensated',
    { add: ['Two-Handed'], rem: ['Inaccurate'], fr: 1 },
    'Gun Nut 3',
  ],
  ['Reflex Sight', 'Tactical', { note: 'May re-roll the hit location die.' }],
  ['Short Scope', 'Scoped', { add: ['Accurate'] }],
  ['Long Scope', 'Scoped', { add: ['Accurate'], rg: 1 }, 'Science! 2'],
  ['Short Night Vision Scope', 'Night Vision', { add: ['Accurate', 'Night Vision'] }, 'Science! 2'],
  ['Long Night Vision Scope', 'Night Vision', { add: ['Accurate', 'Night Vision'], rg: 1 }, 'Science! 3'],
  ['Recon Scope', 'Recon', { add: ['Accurate', 'Recon'] }, 'Science! 3'],
  ['Full Capacitors', 'High Capacity', { add: ['Vicious'] }, 'Gun Nut 3, Science! 2'],
  ['Capacitor Boosting Coil', 'Maximum Capacity', { d: 1, add: ['Vicious'] }, 'Gun Nut 4, Science! 3'],
  ['Bayonet', 'Bayoneted', { bay: [4, 'Piercing 1'] }],
  ['Compensator', 'Compensated', { rem: ['Inaccurate'] }, 'Gun Nut 1'],
  ['Muzzle Brake', 'Muzzled', { rem: ['Inaccurate'], fr: 1 }, 'Gun Nut 1'],
  ['Suppressor', 'Suppressed', { add: ['Suppressed'] }, 'Gun Nut 2'],
]);
defineMods('en', [
  ['Beta Wave Tuner', 'Incendiary', { add: ['Persistent'] }],
  ['Boosted Capacitor', 'Boosted', { d: 1, fr: -1 }],
  ['Photon Exciter', 'Excited', { add: ['Vicious'] }, 'Science! 1'],
  ['Photon Agitator', 'Agitated', { d: 1, add: ['Vicious'] }, 'Science! 2'],
  ['Bracketed Short Barrel', '', { note: 'Lets the weapon take a Muzzle mod.' }],
  ['Long Barrel', 'Long', { rem: ['Close Quarters'], rg: 1 }],
  ['Splitter', 'Scattergun', { d: -1, add: ['Spread', 'Inaccurate'] }],
  ['Automatic Barrel', 'Automatic', { d: -1, rem: ['Close Quarters'], rg: 1, fr: 1 }, 'Science! 1'],
  [
    'Bracketed Long Barrel',
    '',
    { rem: ['Close Quarters'], rg: 1, note: 'Lets the weapon take a Muzzle mod.' },
    'Science! 1',
  ],
  ['Improved Barrel', 'Improved', { d: 1 }, 'Science! 1'],
  ['Sniper Barrel', 'Sniper', { d: 2, rem: ['Close Quarters'], rg: 1, fr: -1 }, 'Science! 1'],
  [
    'Flamer Barrel',
    'Thrower',
    { d: -2, fr: 2, add: ['Burst', 'Spread', 'Inaccurate'], rg: -1 },
    'Science! 2',
  ],
  ['Sharpshooter’s Grip', 'Sharpshooter’s', { rem: ['Inaccurate'], add: ['Piercing'] }, 'Gun Nut 1'],
  ['Standard Stock', '', { add: ['Two-Handed'], rem: ['Inaccurate', 'Close Quarters'] }],
  ['Full Stock', '', { add: ['Piercing', 'Two-Handed'], rem: ['Close Quarters'] }],
  [
    'Marksman’s Stock',
    'Marksman’s',
    { add: ['Two-Handed', 'Accurate'], rem: ['Inaccurate', 'Close Quarters'] },
    'Gun Nut 2',
  ],
  [
    'Recoil-Compensating Stock',
    'Recoil Compensated',
    { add: ['Two-Handed'], rem: ['Inaccurate', 'Close Quarters'], fr: 1 },
    'Gun Nut 3',
  ],
  ['Reflex Sight', 'Tactical', { note: 'May re-roll the hit location die.' }],
  ['Short Scope', 'Scoped', { add: ['Accurate'] }],
  ['Long Scope', 'Scoped', { add: ['Accurate'], rg: 1 }, 'Science! 2'],
  ['Short Night Vision Scope', 'Night Vision', { add: ['Accurate', 'Night Vision'] }, 'Science! 2'],
  ['Long Night Vision Scope', 'Night Vision', { add: ['Accurate', 'Night Vision'], rg: 1 }, 'Science! 3'],
  ['Recon Scope', 'Recon', { add: ['Accurate', 'Recon'] }, 'Science! 3'],
  ['Beam Splitter', 'Scattered', { d: -1, add: ['Spread', 'Inaccurate'], fr: -1, rg: -1 }, 'Science! 1'],
  ['Beam Focuser', 'Focused', { rg: 1 }, 'Science! 1'],
  ['Gyro-Compensating Lens', 'Targeting', { fr: 1, rem: ['Inaccurate'] }, 'Science! 1'],
  ['Three-Crank Capacitor', 'Three-crank', { d: 1, shots: 3 }],
  ['Four-Crank Capacitor', 'Four-crank', { d: 2, shots: 4 }, 'Science! 1'],
  ['Five-Crank Capacitor', 'Five-crank', { d: 3, shots: 5 }, 'Science! 2'],
  ['Six-Crank Capacitor', 'Six-crank', { d: 4, shots: 6 }, 'Science! 3'],
  ['Deep Dish', 'Long', { d: 1, rg: 1 }, 'Science! 4'],
  [
    'Electric Signal Carrier Antennae',
    'Electrified',
    { set: 7, ty: 'Energy', add: ['Radioactive'] },
    'Science! 3',
  ],
  ['Signal Repeater', 'Automatic', { fr: 2, add: ['Burst'], rem: ['Blast'] }, 'Science! 4'],
]);
defineMods('fl', [
  ['Napalm', 'Napalmer', { d: 1 }, 'Gun Nut 1'],
  ['Long Barrel', 'Long', { rem: ['Inaccurate'] }, 'Gun Nut 1'],
  ['Large Tank', 'High Capacity', { fr: 1 }, 'Gun Nut 1'],
  ['Huge Tank', 'Max. Capacity', { fr: 2 }, 'Gun Nut 2'],
  ['Compression Nozzle', 'Compressed', { d: 1 }, 'Gun Nut 1'],
  ['Vaporization Nozzle', 'Vaporizing', { d: 1, add: ['Vicious'] }, 'Gun Nut 2'],
]);
defineMods('gl', [
  ['Photon Exciter', 'Excited', { add: ['Vicious'] }, 'Science! 3'],
  ['Beta Wave Tuner', 'Incendiary', { add: ['Persistent'] }],
  ['Boosted Capacitor', 'Boosted', { d: 1 }],
  ['Photon Agitator', 'Agitated', { d: 1, add: ['Vicious'] }, 'Science! 3'],
  ['Charging Barrels', 'Charging', { d: 4, fr: -3, rg: 1 }, 'Science! 4'],
  ['Reflex Sight', 'Tactical', { rem: ['Inaccurate'] }, 'Science! 4'],
  ['Beam Focuser', 'Focused', { add: ['Piercing'], rg: 1 }],
]);
defineMods('jj', [
  ['Long Barrel', 'Long', { rg: 1 }, 'Gun Nut 1'],
  ['Recoil Compensating Stock', 'Recoil Compensated', { fr: 1 }],
  ['Gunner Sight', 'Tactical', { note: 'May re-roll the hit location die.' }],
  ['Electrification Module', 'Electrified', { add: ['Vicious'], ty: 'Energy' }, 'Gun Nut 2, Science! 1'],
  ['Ignition Module', 'Flaming', { add: ['Persistent'] }, 'Gun Nut 3, Science! 1'],
]);
defineMods('mg', [
  ['Accelerated Barrel', 'High-Speed', { d: 1, fr: 1, rg: -1 }, 'Gun Nut 3'],
  ['Tri-Barrel', 'High-Powered', { d: 2, fr: -2 }, 'Gun Nut 4'],
  ['Gunner Sight', 'Tactical', { rem: ['Inaccurate'] }],
  ['Shredder', 'Shredding', { shred: 1 }, 'Gun Nut 2'],
]);
defineMods('ml', [
  ['Triple Barrel', 'Triple Barrel', { fr: 1 }, 'Gun Nut 2'],
  ['Quad Barrel', 'Quad Barrel', { fr: 2 }, 'Gun Nut 3'],
  ['Scope', 'Scoped', { add: ['Accurate'] }, 'Gun Nut 2'],
  ['Night Vision Scope', 'Night-vision', { add: ['Accurate', 'Night Vision'] }, 'Gun Nut 4, Science! 1'],
  [
    'Targeting Computer',
    'Targeting',
    {
      note: 'Aimed-at targets get no benefit from cover, and the Aim bonus carries to later turns this scene.',
    },
    'Gun Nut 2, Science! 2',
  ],
  ['Bayonet', 'Bayoneted', { bay: [4, 'Piercing 1'] }],
  ['Stabilizer', 'Muzzled', { add: ['Piercing'] }, 'Gun Nut 2'],
]);
// melee & unarmed (one mod each)
const defineModsFor = (w, list) => defineMods('m_' + w, list);
defineModsFor('Sword', [
  ['Serrated Blade', 'Serrated', { add: ['Persistent'] }, 'Blacksmith 2'],
  ['Electrified Blade', 'Electrified', { d: 1, ty: 'Energy' }, 'Blacksmith 2, Science! 1'],
  [
    'Electrified Serrated Blade',
    'Electrified Serrated',
    { d: 1, ty: 'Energy', add: ['Persistent'] },
    'Blacksmith 3, Science! 1',
  ],
  ['Stun Pack', 'Stunning', { d: 2, ty: 'Energy', add: ['Stun'] }, 'Blacksmith 3, Science! 1'],
]);
defineModsFor('Combat Knife', [
  ['Serrated Blade', 'Serrated', { d: 1, add: ['Persistent'] }, 'Blacksmith 1'],
  [
    'Stealth Blade',
    'Stealth',
    { d: 1, add: ['Persistent'], note: '+2 CD on sneak attacks.' },
    'Blacksmith 2',
  ],
]);
defineModsFor('Machete', [['Serrated Blade', 'Serrated', { d: 2, add: ['Persistent'] }, 'Blacksmith 2']]);
defineModsFor('Ripper', [
  ['Curved Blade', 'Curved', { d: 1, note: 'On a hit, spend 2 AP to disarm the target.' }],
  ['Extended Blade', 'Extended', { d: 1, add: ['Persistent'] }, 'Blacksmith 3'],
]);
defineModsFor('Shishkebab', [['Extra Flame Jets', 'Searing', { d: 1, add: ['Persistent'] }, 'Blacksmith 3']]);
defineModsFor('Switchblade', [['Serrated Blade', 'Serrated', { d: 1, add: ['Persistent'] }, 'Blacksmith 1']]);
const BAT_MODS = [
  ['Barbed', 'Barbed', { add: ['Piercing'] }],
  ['Spiked', 'Spiked', { d: 1, add: ['Piercing'] }],
  ['Sharp', 'Sharp', { d: 1, add: ['Persistent'] }],
  ['Chain-Wrapped', 'Chain-Wrapped', { d: 2 }, 'Blacksmith 1'],
  ['Bladed', 'Bladed', { d: 2, add: ['Persistent'] }, 'Blacksmith 2'],
];
defineModsFor('Baseball Bat', BAT_MODS);
defineModsFor(
  'Aluminum Baseball Bat',
  BAT_MODS.map(([a, b, c, k]) => [a, b, c, k ? k : 'Blacksmith 1']),
);
defineModsFor('Board', [
  ['Spiked', 'Spiked', { d: 1, add: ['Piercing'] }],
  ['Puncturing', 'Puncturing', { d: 2 }, 'Blacksmith 1'],
  ['Bladed', 'Bladed', { d: 2, add: ['Persistent'] }, 'Blacksmith 1'],
]);
defineModsFor('Lead Pipe', [
  ['Spiked', 'Spiked', { d: 1, add: ['Piercing'] }],
  ['Heavy', 'Heavy', { d: 2 }, 'Blacksmith 2'],
]);
defineModsFor('Pipe Wrench', [
  ['Hooked', 'Hooked', { d: 1, note: 'On a hit, spend 2 AP to disarm the target.' }],
  ['Heavy', 'Weighted', { d: 2 }, 'Blacksmith 1'],
  ['Puncturing', 'Puncturing', { d: 2, add: ['Piercing'] }, 'Blacksmith 1'],
  ['Extra Heavy', 'Heavy', { d: 3 }, 'Blacksmith 2'],
]);
defineModsFor('Pool Cue', [
  ['Barbed', 'Barbed', { d: 1, add: ['Piercing'] }],
  ['Sharp', 'Sharp', { d: 1, add: ['Persistent'] }],
]);
defineModsFor('Rolling Pin', [
  ['Spiked', 'Barbed', { d: 1, add: ['Piercing'] }],
  ['Sharp', 'Sharp', { d: 1, add: ['Persistent'] }],
]);
defineModsFor('Baton', [
  ['Electrified', 'Shock', { d: 2, ty: 'Energy' }, 'Blacksmith 2, Science! 1'],
  ['Stun Pack', 'Stun', { d: 3, add: ['Stun'], ty: 'Energy' }, 'Blacksmith 2, Science! 1'],
]);
defineModsFor('Sledgehammer', [
  ['Puncturing', 'Puncturing', { d: 1, add: ['Piercing'] }, 'Blacksmith 2'],
  ['Heavy', 'Heavy', { d: 2 }, 'Blacksmith 2'],
]);
defineModsFor('Super Sledge', [
  ['Heating Coil', 'Heated', { d: 1, ty: 'Energy' }, 'Blacksmith 2'],
  ['Stun Pack', 'Stunning', { d: 2, add: ['Stun'], ty: 'Energy' }, 'Blacksmith 3, Science! 1'],
]);
defineModsFor('Tire Iron', [['Bladed', 'Bladed', { d: 1, add: ['Persistent'] }, 'Blacksmith 2']]);
defineModsFor('Walking Cane', [
  ['Barbed', 'Barbed', { add: ['Piercing'] }],
  ['Spiked', 'Spiked', { d: 1, add: ['Piercing'] }],
]);
defineModsFor('Boxing Glove', [
  ['Spiked', 'Spiked', { add: ['Piercing'] }],
  ['Puncturing', 'Puncturing', { d: 1, add: ['Piercing'] }, 'Blacksmith 1'],
  ['Lead Lining', 'Lead-lined', { d: 2 }, 'Blacksmith 1'],
]);
defineModsFor('Deathclaw Gauntlet', [
  ['Extra Claw', 'Large', { d: 1, note: 'On a hit, spend 2 AP to disarm the target.' }],
]);
defineModsFor('Power Fist', [
  ['Puncturing', 'Puncturing', { d: 2, add: ['Piercing'] }, 'Blacksmith 2'],
  ['Heating Coil', 'Heated', { d: 2, ty: 'Energy' }, 'Blacksmith 3'],
]);
defineModsFor('Knuckles', [
  ['Sharp', 'Sharp', { add: ['Persistent'] }],
  ['Spiked', 'Spiked', { add: ['Piercing'] }],
  ['Puncturing', 'Puncturing', { d: 1, add: ['Piercing'] }, 'Blacksmith 1'],
  ['Bladed', 'Bladed', { d: 1, add: ['Persistent'] }, 'Blacksmith 1'],
]);
const SIGHT_MODS = [
  'Reflex Sight',
  'Short Scope',
  'Long Scope',
  'Short Night Vision Scope',
  'Long Night Vision Scope',
  'Recon Scope',
];
const STANDARD_RECEIVERS = ['Calibrated', 'Hardened', 'Automatic', 'Hair Trigger', 'Powerful', 'Advanced'],
  RIFLE_STOCKS = ['Full Stock', 'Marksman’s Stock', 'Recoil-Compensating Stock'],
  PISTOL_STOCKS = ['Full Stock', 'Marksman’s Stock', 'Recoil-Compensating Stock'],
  MUZZLE_MODS = ['Bayonet', 'Compensator', 'Muzzle Brake', 'Suppressor'];
const LASER_CAPACITORS = ['Photon Exciter', 'Beta Wave Tuner', 'Boosted Capacitor', 'Photon Agitator'],
  LASER_EMITTERS = ['Beam Splitter', 'Beam Focuser', 'Gyro-Compensating Lens'];
/** weapon → [mod group, { slot: [mod names] }] */
export const WEAPON_MOD_SLOTS: any = {
  '.44 Pistol': [
    'sg',
    {
      Receiver: ['Hardened', 'Powerful', 'Advanced'],
      Barrel: ['Snubnose Barrel', 'Bull Barrel'],
      Grip: ['Comfort Grip'],
      Sights: ['Short Scope', 'Reflex Sight', 'Recon Scope'],
    },
  ],
  '10mm Pistol': [
    'sg',
    {
      Receiver: STANDARD_RECEIVERS,
      Barrel: ['Long Barrel', 'Ported Barrel'],
      Grip: ['Comfort Grip', 'Sharpshooter’s Grip'],
      Sights: ['Reflex Sight', 'Recon Scope'],
      Muzzle: ['Compensator', 'Suppressor'],
    },
  ],
  'Assault Rifle': [
    'sg',
    {
      Receiver: STANDARD_RECEIVERS,
      Barrel: ['Long Barrel', 'Ported Barrel', 'Vented Barrel'],
      Stock: RIFLE_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: ['Compensator', 'Suppressor'],
    },
  ],
  'Combat Rifle': [
    'sg',
    {
      Receiver: [...STANDARD_RECEIVERS, '.38 Receiver', '.308 Receiver'],
      Barrel: ['Long Barrel', 'Ported Barrel', 'Vented Barrel'],
      Stock: RIFLE_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: ['Bayonet', 'Compensator', 'Suppressor'],
    },
  ],
  'Gauss Rifle': [
    'sg',
    {
      Stock: ['Recoil-Compensating Stock'],
      Capacitors: ['Full Capacitors', 'Capacitor Boosting Coil'],
      Sights: SIGHT_MODS,
      Muzzle: ['Suppressor'],
    },
  ],
  'Hunting Rifle': [
    'sg',
    {
      Receiver: ['Hair Trigger', 'Calibrated', 'Hardened', 'Powerful', '.38 Receiver', '.50 Receiver'],
      Barrel: ['Long Barrel', 'Ported Barrel', 'Vented Barrel'],
      Stock: ['Full Stock', 'Marksman’s Stock'],
      Sights: SIGHT_MODS,
      Muzzle: ['Bayonet', 'Suppressor'],
    },
  ],
  'Submachine Gun': [
    'sg',
    {
      Receiver: ['Hardened', 'Hair Trigger', 'Powerful'],
      Stock: ['Full Stock', 'Recoil-Compensating Stock'],
      Sights: ['Reflex Sight'],
      Muzzle: ['Compensator', 'Muzzle Brake', 'Suppressor'],
    },
  ],
  'Combat Shotgun': [
    'sg',
    {
      Receiver: STANDARD_RECEIVERS,
      Barrel: ['Long Barrel', 'Ported Barrel'],
      Stock: RIFLE_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: MUZZLE_MODS,
    },
  ],
  'Double-Barrel Shotgun': [
    'sg',
    {
      Receiver: ['Hardened', 'Hair Trigger', 'Powerful', 'Advanced'],
      Barrel: ['Long Barrel', 'Sawed-off Barrel'],
      Stock: ['Full Stock'],
      Sights: ['Reflex Sight'],
      Muzzle: ['Muzzle Brake'],
    },
  ],
  'Pipe Bolt-Action': [
    'sg',
    {
      Receiver: ['Calibrated', 'Hardened', 'Powerful', '.38 Receiver', '.50 Receiver'],
      Barrel: ['Long Barrel', 'Ported Barrel', 'Finned Barrel'],
      Grip: ['Sharpshooter’s Grip'],
      Stock: PISTOL_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: MUZZLE_MODS,
    },
  ],
  'Pipe Gun': [
    'sg',
    {
      Receiver: ['Calibrated', 'Hardened', 'Automatic', 'Hair Trigger', 'Powerful', '.45 Receiver'],
      Barrel: ['Long Barrel', 'Ported Barrel', 'Finned Barrel'],
      Grip: ['Sharpshooter’s Grip'],
      Stock: PISTOL_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: MUZZLE_MODS,
    },
  ],
  'Pipe Revolver': [
    'sg',
    {
      Receiver: ['Calibrated', 'Hardened', 'Powerful', '.38 Receiver', '.308 Receiver'],
      Barrel: ['Long Barrel', 'Ported Barrel', 'Finned Barrel'],
      Grip: ['Sharpshooter’s Grip'],
      Stock: PISTOL_STOCKS,
      Sights: SIGHT_MODS,
      Muzzle: MUZZLE_MODS,
    },
  ],
  'Railway Rifle': [
    'sg',
    {
      Receiver: ['Automatic Piston'],
      Barrel: ['Long Barrel'],
      Stock: ['Recoil-Compensating Stock'],
      Sights: SIGHT_MODS,
      Muzzle: ['Bayonet'],
    },
  ],
  Syringer: [
    'sg',
    { Barrel: ['Long Barrel'], Stock: ['Marksman’s Stock', 'Recoil-Compensating Stock'], Sights: SIGHT_MODS },
  ],
  'Laser Pistol': [
    'en',
    {
      Capacitor: LASER_CAPACITORS,
      Barrel: ['Long Barrel', 'Automatic Barrel', 'Sniper Barrel', 'Improved Barrel'],
      Grip: ['Sharpshooter’s Grip'],
      Stock: ['Standard Stock', 'Marksman’s Stock', 'Recoil-Compensating Stock'],
      Sights: SIGHT_MODS,
      Muzzle: LASER_EMITTERS,
    },
  ],
  'Institute Laser': [
    'en',
    {
      Capacitor: LASER_CAPACITORS,
      Barrel: ['Long Barrel', 'Automatic Barrel', 'Improved Barrel'],
      Stock: ['Standard Stock'],
      Sights: SIGHT_MODS,
      Muzzle: LASER_EMITTERS,
    },
  ],
  'Laser Musket': [
    'en',
    {
      Capacitor: [
        'Three-Crank Capacitor',
        'Four-Crank Capacitor',
        'Five-Crank Capacitor',
        'Six-Crank Capacitor',
      ],
      Barrel: ['Long Barrel', 'Bracketed Short Barrel', 'Bracketed Long Barrel'],
      Stock: ['Full Stock'],
      Sights: SIGHT_MODS,
      Muzzle: LASER_EMITTERS,
    },
  ],
  'Plasma Gun': [
    'en',
    {
      Capacitor: LASER_CAPACITORS,
      Barrel: ['Splitter', 'Automatic Barrel', 'Sniper Barrel', 'Flamer Barrel', 'Improved Barrel'],
      Stock: ['Standard Stock', 'Marksman’s Stock', 'Recoil-Compensating Stock'],
      Sights: SIGHT_MODS,
    },
  ],
  'Gamma Gun': [
    'en',
    { Dish: ['Deep Dish'], Muzzle: ['Electric Signal Carrier Antennae', 'Signal Repeater'] },
  ],
  Flamer: [
    'fl',
    {
      Fuel: ['Napalm'],
      Barrel: ['Long Barrel'],
      Tank: ['Large Tank', 'Huge Tank'],
      Nozzle: ['Compression Nozzle', 'Vaporization Nozzle'],
    },
  ],
  'Gatling Laser': [
    'gl',
    {
      Capacitor: ['Photon Exciter', 'Beta Wave Tuner', 'Boosted Capacitor', 'Photon Agitator'],
      Barrel: ['Charging Barrels'],
      Sight: ['Reflex Sight'],
      Nozzle: ['Beam Focuser'],
    },
  ],
  'Junk Jet': [
    'jj',
    {
      Barrel: ['Long Barrel'],
      Stock: ['Recoil Compensating Stock'],
      Sight: ['Gunner Sight'],
      Muzzle: ['Electrification Module', 'Ignition Module'],
    },
  ],
  Minigun: [
    'mg',
    { Barrel: ['Accelerated Barrel', 'Tri-Barrel'], Sight: ['Gunner Sight'], Muzzle: ['Shredder'] },
  ],
  'Missile Launcher': [
    'ml',
    {
      Barrel: ['Triple Barrel', 'Quad Barrel'],
      Sight: ['Scope', 'Night Vision Scope', 'Targeting Computer'],
      Muzzle: ['Bayonet', 'Stabilizer'],
    },
  ],
};
[
  'Sword',
  'Combat Knife',
  'Machete',
  'Ripper',
  'Shishkebab',
  'Switchblade',
  'Baseball Bat',
  'Aluminum Baseball Bat',
  'Board',
  'Lead Pipe',
  'Pipe Wrench',
  'Pool Cue',
  'Rolling Pin',
  'Baton',
  'Sledgehammer',
  'Super Sledge',
  'Tire Iron',
  'Walking Cane',
  'Boxing Glove',
  'Deathclaw Gauntlet',
  'Knuckles',
  'Power Fist',
].forEach(
  (w) =>
    (WEAPON_MOD_SLOTS[w] = [
      'm_' + w,
      {
        Mod: Object.keys(WEAPON_MODS)
          .filter((k) => k.startsWith('m_' + w + ':'))
          .map((k) => WEAPON_MODS[k].n),
      },
    ]),
);
