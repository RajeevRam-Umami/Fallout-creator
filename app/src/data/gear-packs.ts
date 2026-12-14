// Starting gear packs, tag-skill items and trinkets (core rulebook ch. 2).
import { HANDY_ARM_OPTIONS } from './weapons';

/**
 * Gear packs per origin pack key. Each pack: n name, items (lines of text, or { p: [options] } for "pick one").
 * Amounts like "10 + 5 CD" are rolled in the Gear step.
 */
export const GEAR_PACKS: Record<string, any[]> = {
  bos: [
    {
      n: 'Brotherhood Initiate',
      s: 'A recruit training to earn Power Armor.',
      i: [
        'Brotherhood fatigues and Brotherhood hood',
        'Combat knife',
        {
          p: [
            'Laser pistol + fusion cell with 10 + 5 CD shots',
            '10mm pistol + 10 + 5 CD rounds of 10mm ammo',
          ],
        },
        'Brotherhood holotags',
      ],
    },
    {
      n: 'Brotherhood Scribe',
      s: 'A researcher who keeps the order’s tech and records.',
      i: [
        'Brotherhood Field Scribe’s armor and Scribe’s hat',
        'Combat knife',
        {
          p: ['Laser pistol + fusion cell with 6 + 3 CD shots', '10mm pistol + 6 + 3 CD rounds of 10mm ammo'],
        },
        'Brotherhood holotags',
      ],
    },
  ],
  handy: [
    {
      n: 'Miss Nanny',
      s: 'Caretaker and housekeeper.',
      i: [
        'Arm: Pincer',
        'Arm: Flamer',
        { p: HANDY_ARM_OPTIONS.map((a) => 'Arm: ' + a), l: 'Third arm' },
        'Standard plating',
        'Behavioral analysis mod',
        'Hazard detection mod',
        '10 caps',
      ],
    },
    {
      n: 'Mister Handy',
      s: 'The classic robot butler.',
      i: [
        'Arm: Pincer',
        'Arm: Flamer',
        'Arm: Buzz-saw',
        'Standard plating',
        'Robot repair kit',
        'Integral boiler mod',
        '10 caps',
      ],
    },
    {
      n: 'Mister Farmhand',
      s: 'Farm hand and pest control.',
      i: [
        'Arm: Pincer',
        'Arm: Buzz-saw',
        'Arm: Laser emitter',
        'Standard plating',
        'One bag of fertilizer',
        '2 mutfruit',
        '25 caps',
      ],
    },
    {
      n: 'Mister Gutsy',
      s: 'Military model: heavily armed and armored.',
      i: [
        'Arm: 10mm auto pistol arm',
        'Arm: Buzz-saw',
        'Arm: Laser emitter',
        'Mister Gutsy plating',
        'Recon sensors mod',
        '10 caps',
      ],
    },
    {
      n: 'Nurse Handy',
      s: 'Hospital medic and orderly.',
      i: [
        { p: ['Arm: Pincer', 'Arm: Buzz-saw'], l: 'First arm' },
        'Arm: Buzz-saw',
        { p: HANDY_ARM_OPTIONS.map((a) => 'Arm: ' + a), l: 'Third arm' },
        'Standard plating',
        'Stimpak',
        'Diagnosis mod',
        '10 caps',
      ],
    },
  ],
  sm: [
    {
      n: 'Brute',
      s: 'Survives on brute force and determination.',
      i: [
        'Raider armor chest piece',
        { p: ['Raider armor: one leg', 'Raider armor: one arm'] },
        'Pipe rifle + 6 + 3 CD rounds of .38 ammo',
        { p: ['Baseball bat', 'Machete'] },
        'Personal trinket',
        '5 caps',
      ],
    },
    {
      n: 'Skirmisher',
      s: 'Knows how to get punchier gear.',
      i: [
        'Raider armor chest piece',
        { p: ['Raider armor: one leg', 'Raider armor: one arm'] },
        'Pipe rifle (pipe gun with long barrel and full stock) + 8 + 4 CD rounds of .308 ammo',
        'Board',
        'Personal trinket',
        '5 caps',
      ],
    },
  ],
  vault: [
    {
      n: 'Vault-Tec Resident',
      s: 'Waited out the war in comfort (more or less).',
      i: [
        'Vault jumpsuit',
        'Vault-Tec canteen with 1 purified water',
        'Pip-Boy',
        'Switchblade',
        '10mm pistol + 6 + 3 CD rounds of 10mm ammo',
        '2 stimpaks',
        '10 caps',
      ],
    },
    {
      n: 'Vault-Tec Security',
      s: 'Kept the peace — or raided the weapons locker on the way out.',
      i: [
        'Vault jumpsuit',
        'Vault-Tec security armor and helmet',
        'Vault-Tec canteen with 1 purified water',
        'Pip-Boy',
        'Baton',
        '10mm pistol + 8 + 4 CD rounds of 10mm ammo',
        '1 stimpak',
      ],
    },
  ],
  waste: [
    {
      n: 'Mercenary',
      s: 'A hired gun, honest when times allow.',
      i: [
        'Tough clothing',
        { p: ['Leather armor chest piece', 'Leather armor arm + leather armor leg'] },
        { p: ['Machete', 'Baseball bat', 'Tire iron'] },
        { p: ['10mm auto pistol', '.44 pistol', 'Hunting rifle', 'Pipe bolt-action'] },
        '10 + 5 CD rounds of ammo for that gun',
        'Note advertising a 50-cap job nearby',
        '15 caps',
      ],
    },
    {
      n: 'Raider',
      s: 'Takes what they need.',
      i: [
        'Harness',
        'Raider armor chest piece + raider armor for one arm',
        { p: ['Lead pipe', 'Pool cue', 'Tire iron'] },
        'Pipe gun + 10 + 5 CD rounds of .38 ammo',
        { p: ['1 dose of Jet', '1 dose of RadAway'] },
        { p: ['Molotov cocktail', 'Stimpak'] },
        '15 caps',
      ],
    },
    {
      n: 'Settler',
      s: 'Building something like a home.',
      i: [
        'Tough clothing',
        { p: ['Switchblade', 'Pipe wrench', 'Rolling pin', 'Knuckles'] },
        'Pipe gun + 6 + 3 CD rounds of .38 ammo',
        '2 rolls on the random food table',
        'Personal trinket',
        '45 caps',
      ],
    },
    {
      n: 'Trader',
      s: 'Caravan merchant with a pack brahmin.',
      i: [
        'Tough clothing',
        { p: ['Leather armor chest piece', 'Leather armor arm + leather armor leg'] },
        'Pipe gun + 8 + 4 CD rounds of .38 ammo',
        'Personal trinket',
        'Wares: 3 rolls each on the ammo, aid and junk loot tables',
        'A pack brahmin',
        '50 caps',
      ],
    },
    {
      n: 'Wanderer',
      s: 'Scavenger and drifter.',
      i: [
        'Drifter outfit',
        { p: ['Switchblade', 'Pipe wrench', 'Rolling pin', 'Knuckles'] },
        'Pipe gun + 8 + 4 CD rounds of .38 ammo',
        { p: ['1 dose of Jet', '1 dose of RadAway'] },
        'Personal trinket',
        '30 caps',
      ],
    },
  ],
};
/** extra items for each tag skill */
export const TAG_SKILL_ITEMS: Record<string, any> = {
  Athletics: 'Casual clothing, 1 Buffout',
  Barter: '2d20 extra caps',
  'Big Guns': '4 + 2 CD shots of flamer fuel',
  'Energy Weapons': 'Fusion cell with 6 + 3 CD shots',
  Explosives: { p: ['2 Molotov cocktails', '2 Baseball grenades'] },
  Lockpick: '4 + 2 CD bobby pins',
  Medicine: '1 first aid kit, 1 stimpak',
  'Melee Weapons': { p: ['Machete', 'Baseball bat'] },
  Pilot: 'Broken car parts (5 common scrap)',
  Repair: 'Multi-tool',
  Science: 'Lab coat, 1 dose of Mentats',
  'Small Guns': '6 + 3 CD extra rounds for a gun you own',
  Sneak: '1 dose of Calmex',
  Speech: 'Formal hat and formal clothing',
  Survival: '2 purified water, 1 iguana on a stick',
  Throwing: { p: ['4 + 2 CD Throwing knives', '2 + 1 CD Tomahawks'] },
  Unarmed: 'Knuckles',
};
/** the Personal Trinkets table (d20) */
export const TRINKETS = [
  'A gold pocket watch',
  'A garbled holodisk',
  'A brightly coloured bandanna',
  'A silver locket',
  'A medal',
  'A potted plant',
  'Tickets to a pre-war event',
  'A wedding ring',
  'A pre-war party invitation',
  'An engraved flip lighter',
  'Loaded casino dice',
  'An ID card',
  'A cosmetics case',
  'A musical instrument',
  'Broken eyeglasses',
  'A necklace made of junk',
  'Pages of an unfinished story',
  'An overdue library book',
  'A postcard with an address',
  'A pre-war necktie',
];
/** kit wording → apparel pieces it gives (lower-case pattern, piece names) */
export const KIT_APPAREL_MAP: [string, string[]][] = [
  ['raider armor chest piece', ['Raider Chest Piece']],
  ['raider armor: one leg', ['Raider Leg']],
  ['raider armor: one arm', ['Raider Arm']],
  ['raider armor for one arm', ['Raider Arm']],
  ['leather armor chest piece', ['Leather Chest Piece']],
  ['leather armor arm + leather armor leg', ['Leather Arm', 'Leather Leg']],
  ['tough clothing', ['Tough Clothing']],
  ['harness', ['Harness']],
  ['vault jumpsuit', ['Vault Jumpsuit']],
  ['brotherhood fatigues', ['Brotherhood of Steel Fatigues']],
  ['brotherhood hood', ['Brotherhood of Steel Hood']],
  ['field scribe’s armor', ['Brotherhood Scribe’s Armor']],
  ['scribe’s hat', ['Brotherhood Scribe’s Hat']],
  ['vault-tec security armor', ['Vault-Tec Security Armor']],
  ['security armor and helmet', ['Vault-Tec Security Helmet']],
  ['drifter outfit', ['Drifter Outfit']],
  ['casual clothing', ['Casual Clothing']],
  ['formal hat', ['Formal Hat']],
  ['formal clothing', ['Formal Clothing']],
  ['lab coat', ['Lab Coat']],
  ['mister gutsy plating', ['Mister Gutsy Plating']],
  ['standard plating', ['Standard Plating']],
];
/** kit lines that are weapons or apparel, not inventory items */
export const NOT_AN_ITEM_PATTERN =
  /armor|armour|clothing|lab coat|jumpsuit|fatigues|\bhood\b|\bhat\b|outfit|harness|plating|^arm:|pistol|rifle|\bgun\b|knife|machete|\bbat\b|pipe|wrench|cue|rolling pin|baton|tire iron|knuckles|switchblade|^board$|molotov|grenade|throwing|tomahawk|rounds|fusion cell|flamer fuel|caps$|trinket|^\d+ \+ \d+ cd shots/i;
