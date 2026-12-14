// Hit locations and body types, injuries and conditions (core rulebook p.34; quadruped and insect tables from the April 2022 errata).
/** highest d20 for each of the six locations, and which DR applies there */
/** highest d20 for each location, and which DR (and injury) applies there, by body type */
export const HIT_LOCATION_ROLLS: Record<string, number[]> = {
  standard: [2, 8, 11, 14, 17, 20],
  // flying insects (errata p.28): wings 9–14, legs 15–20
  fly: [2, 8, 11, 14, 20],
};
export const HIT_LOCATION_DR_KEYS: Record<string, string[]> = {
  standard: ['head', 'torso', 'arm', 'arm', 'leg', 'leg'],
  // wings count as legs
  fly: ['head', 'torso', 'leg', 'leg', 'leg'],
};
export const hitRollsFor = (bodyType: string) => HIT_LOCATION_ROLLS[bodyType] || HIT_LOCATION_ROLLS.standard;
export const drKeysFor = (bodyType: string) =>
  HIT_LOCATION_DR_KEYS[bodyType] || HIT_LOCATION_DR_KEYS.standard;
/** body type → six locations as [key, name, short name] in hit-table order */
export const BODY_LOCATIONS: Record<string, string[][]> = {
  human: [
    ['head', 'Head', 'Head'],
    ['torso', 'Torso', 'Torso'],
    ['larm', 'Left arm', 'L arm'],
    ['rarm', 'Right arm', 'R arm'],
    ['lleg', 'Left leg', 'L leg'],
    ['rleg', 'Right leg', 'R leg'],
  ],
  quad: [
    ['head', 'Head', 'Head'],
    ['torso', 'Body', 'Body'],
    ['larm', 'Left front leg', 'L front'],
    ['rarm', 'Right front leg', 'R front'],
    ['lleg', 'Left hind leg', 'L hind'],
    ['rleg', 'Right hind leg', 'R hind'],
  ],
  fly: [
    ['head', 'Head', 'Head'],
    ['torso', 'Torso', 'Torso'],
    ['lwing', 'Left wing', 'L wing'],
    ['rwing', 'Right wing', 'R wing'],
    ['legs', 'Legs', 'Legs'],
  ],
  handy: [
    ['head', 'Optics', 'Optics'],
    ['torso', 'Main body', 'Body'],
    ['larm', 'Arm 1', 'Arm 1'],
    ['rarm', 'Arm 2', 'Arm 2'],
    ['arm3', 'Arm 3', 'Arm 3'],
    ['thr', 'Thruster', 'Thruster'],
  ],
};
BODY_LOCATIONS.robot = BODY_LOCATIONS.human;
/** body type → location key → [game icon, { letter badge, mirror }] */
export const LOCATION_ICONS: Record<string, Record<string, any[]>> = {
  human: {
    head: ['head'],
    torso: ['torso'],
    larm: ['hand', { letter: 'L', mirror: 1 }],
    rarm: ['hand', { letter: 'R' }],
    lleg: ['foot', { letter: 'L', mirror: 1 }],
    rleg: ['foot', { letter: 'R' }],
  },
  quad: {
    head: ['qhead'],
    torso: ['qbody'],
    larm: ['qfront', { letter: 'L' }],
    rarm: ['qfront', { letter: 'R' }],
    lleg: ['qhind', { letter: 'L' }],
    rleg: ['qhind', { letter: 'R' }],
  },
  fly: {
    head: ['fhead'],
    torso: ['fbody'],
    lwing: ['fwing', { letter: 'L', mirror: 1 }],
    rwing: ['fwing', { letter: 'R' }],
    legs: ['flegs'],
  },
  robot: {
    head: ['rhead'],
    torso: ['rbody'],
    larm: ['rarm', { letter: 'L', mirror: 1 }],
    rarm: ['rarm', { letter: 'R' }],
    lleg: ['rleg', { letter: 'L', mirror: 1 }],
    rleg: ['rleg', { letter: 'R' }],
  },
  handy: {
    head: ['rhead'],
    torso: ['rbody'],
    larm: ['rarm', { letter: '1' }],
    rarm: ['rarm', { letter: '2' }],
    arm3: ['rarm', { letter: '3' }],
    thr: ['thruster'],
  },
};
/** what an injury does, by DR location */
export const INJURY_EFFECTS: Record<string, string> = {
  head: 'Dazed: loses its normal actions next turn; +2 difficulty to tests that need clear sight.',
  torso: 'Bleeding heavily: 2 CD physical damage at the end of each of its turns, ignoring DR.',
  arm: 'Drops what that hand holds; the arm can’t be used.',
  leg: 'Falls prone; can’t Sprint, and Move becomes a major action.',
};
/** [key, name, icon, rules text] */
export const CONDITIONS: any[] = [
  ['prone', 'Prone', 'prone', 'Knocked down. Standing up takes a minor action.'],
  ['stunned', 'Stunned', 'stunned', 'Loses its normal actions on its next turn (Stun).'],
  ['bleeding', 'Bleeding', 'bleeding', '2 CD physical at the end of each turn, ignoring DR (torso injury).'],
  ['burning', 'Burning', 'burning', 'Persistent energy damage each turn until put out.'],
  ['poisoned', 'Poisoned', 'poisoned', 'Persistent poison damage each turn.'],
  ['irradiated', 'Irradiated', 'irradiated', 'Persistent radiation damage each turn.'],
  ['unconscious', 'Unconscious', 'unconscious', 'Out of the fight until woken or healed.'],
  [
    'dying',
    'Dying',
    'dying',
    'At 0 HP: each turn an END + Survival test (difficulty = injuries, complication 19–20) or die. Any damage adds an injury.',
  ],
];
/** [icon key, name] for each damage type */
export const DR_KINDS: [string, string][] = [
  ['physical', 'Physical'],
  ['energy', 'Energy'],
  ['radiation', 'Radiation'],
  ['poison', 'Poison'],
];
