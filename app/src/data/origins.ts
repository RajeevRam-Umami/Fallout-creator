// Origins and Survivor traits (core rulebook ch. 2).
/**
 * id, n name, s summary, good/bad plain-language effects, trait (the origin's trait name),
 * mod / max attribute changes, pack (gear pack key), robot (Mister Handy) and other rule flags.
 */
export const ORIGINS: any[] = [
  {
    id: 'bos',
    n: 'Brotherhood Initiate',
    s: 'A recruit of a militant order that hoards pre-war technology.',
    good: [
      'One extra tag skill, which must be Energy Weapons, Science or Repair.',
      'Starts with a laser or 10mm pistol and Brotherhood gear.',
    ],
    bad: [
      'You must follow orders from your superiors. Disobey and you are thrown out and your tech taken back.',
    ],
    trait: 'The Chain That Binds',
    tt: 'Extra tag skill (Energy Weapons, Science or Repair). Bound by the chain of command: follow orders from superiors; failing your duty means expulsion and loss of Brotherhood tech.',
    pack: 'bos',
  },
  {
    id: 'ghoul',
    n: 'Ghoul',
    s: 'A long-lived, radiation-scarred human. Rads heal you instead of hurting you.',
    good: [
      'Immune to radiation damage — it heals you (1 HP per 3 rads).',
      'Resting somewhere irradiated lets you re-roll to heal injuries.',
      'Survival is tagged for free (+2 ranks), on top of your normal 3 tags.',
    ],
    bad: ['Some people distrust ghouls, so Charisma tests with them can be harder.'],
    trait: 'Necrotic Post-Human',
    tt: 'Immune to radiation damage; regain 1 HP per 3 radiation damage taken. When resting in an irradiated place, re-roll the dice pool to heal injuries. Survival is a bonus Tag skill (+2 ranks). Ages very slowly but is sterile. Prejudiced "smoothskins" may raise the difficulty or complication range of CHA tests.',
    pack: 'waste',
  },
  {
    id: 'sm',
    n: 'Super Mutant',
    s: 'A huge, virus-mutated brute. Very strong and tough, but not subtle.',
    good: ['Strength and Endurance start at 7 and can reach 12.', 'Immune to radiation and poison damage.'],
    bad: [
      'Intelligence and Charisma can never go above 6.',
      'No skill can go above rank 4, ever.',
      'Can only wear armor built for a super mutant.',
    ],
    trait: 'Forced Evolution',
    tt: 'STR and END +2 (max 12). INT and CHA max 6. No skill above rank 4. Immune to radiation and poison damage. Over seven feet tall; can only wear armor made for super mutants.',
    pack: 'sm',
    mod: { STR: 2, END: 2 },
    max: { STR: 12, END: 12, INT: 6, CHA: 6 },
  },
  {
    id: 'handy',
    n: 'Mister Handy',
    s: 'A self-aware household robot with three arm attachments and a jet thruster.',
    good: [
      '360° vision and chemical/radiation sensors: sight and smell PER tests are 1 easier.',
      'Immune to radiation and poison. Hovers over rough terrain.',
      'Arms come with built-in tools or weapons (with 20 shots each).',
    ],
    bad: [
      'Can’t use chems, food, drink or rest to heal — only repairs fix you.',
      'Carry weight is fixed at 150 lbs.',
      'No pincer arm means no Lockpick, Repair, Throwing or unarmed attacks.',
    ],
    trait: 'Mister Handy Robot',
    tt: '360° vision; sensors reduce difficulty of sight/smell PER tests by 1. Immune to radiation and poison damage. Cannot use chems or benefit from food, drink or rest; heals only through repairs. Hovers, ignoring difficult terrain. Carry weight fixed at 150 lbs (only modified armor raises it). Three arm attachments from the equipment pack. No pincer: no unarmed attacks, Lockpick, Repair or Throwing tests.',
    pack: 'handy',
    robot: 1,
  },
  {
    id: 'surv',
    n: 'Survivor',
    s: 'Born and raised in the wasteland. The most flexible origin.',
    good: [
      'Pick two Survivor traits — or one trait plus a second perk.',
      'Traits can add a tag skill, attribute points or combat tricks.',
    ],
    bad: ['Most traits come with a small drawback you choose to accept.'],
    trait: 'Survivor',
    tt: 'Choose two Survivor traits, or one trait and one extra perk.',
    pack: 'waste',
  },
  {
    id: 'vault',
    n: 'Vault Dweller',
    s: 'Raised in an underground Vault-Tec shelter, healthy but sheltered.',
    good: [
      'One extra tag skill of your choice.',
      'END tests to resist disease are 1 easier.',
      'When the GM uses your Vault’s strange experiment against you, you regain a Luck Point.',
    ],
    bad: ['Once per quest the GM may throw a complication tied to your sheltered Vault upbringing.'],
    trait: 'Vault Kid',
    tt: "One extra Tag skill of your choice. Reduce the difficulty of END tests to resist disease by 1. Once per quest the GM may introduce a complication tied to your Vault's experiment or sheltered upbringing; when they do, regain 1 Luck Point.",
    pack: 'vault',
  },
];
/** Survivor traits: id, n name, g good side, b bad side */
export const TRAITS: any[] = [
  {
    id: 'edu',
    n: 'Educated',
    g: 'One extra tag skill.',
    b: 'Fail a test with a non-tag skill and the GM gains 1 AP.',
  },
  {
    id: 'fast',
    n: 'Fast Shot',
    g: 'A second ranged attack in your turn costs only 1 AP, not 2.',
    b: 'You can’t use the Aim action.',
  },
  {
    id: 'gift',
    n: 'Gifted',
    g: '+1 to two S.P.E.C.I.A.L. attributes of your choice.',
    b: 'One fewer maximum Luck Point.',
  },
  {
    id: 'heavy',
    n: 'Heavy Handed',
    g: '+1 Combat Die of melee damage.',
    b: 'Melee and unarmed attacks complicate on a 19 or 20.',
  },
  {
    id: 'small',
    n: 'Small Frame',
    g: 'Re-roll 1d20 on AGI tests involving balance or squeezing through.',
    b: 'Carry weight is 150 + 5 × STR instead of 10 × STR.',
  },
  { id: 'perk', n: 'Extra perk', g: 'Take a second perk instead of a second trait.', b: '—' },
];
