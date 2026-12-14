// Official errata (Modiphius) shown behind the (i) icons: which rules changed from the first printing.

/** note id → [errata date, what changed] */
export const ERRATA: Record<string, [string, string]> = {
  forage: [
    'September 2022',
    'The Foraging table was replaced: it now adds Glowing Fungus, Hubflower and Bloodleaf and changes the ranges.',
  ],
  food: ['September 2022', 'Result 14 on Random Food is Squirrel Bits (was Carrot).'],
  bev: [
    'September 2022',
    'Results 15 and 27 on Random Beverages are Blood Pack (were Beer and Purified Water).',
  ],
  armortbl: ['September 2022', 'Results 31 and 32 on Random Armor are both Heavy Combat Armor.'],
  ranged: [
    'April 2021',
    'A bottom row was added to Random Ranged Weapons: Laser Rifle, Auto Pipe Rifle and Combat Rifle. The errata doesn’t give their roll numbers, and 10 and 19 are blank in the printed table, so here a 10 or 19 rolls a d3 between those three. That pairing is this tool’s reading, not an official one.',
  ],
  room: [
    'April 2021',
    'The Room Encounters and Weird Vault tables use 1d20; early printings’ headers said 2d20.',
  ],
  hitloc: [
    'April 2022',
    'Hit location tables for quadrupeds and flying insects were added (wings count as legs; the errata misprints Right Wing as “Ring Wing”).',
  ],
  gunnut: ['April 2021', 'Gun Nut has 4 ranks, not 3 as first printed.'],
  science: ['April 2022', 'Science! has 4 ranks, not 3 as first printed.'],
  armorer: ['April 2021', 'Added: each time you take Armorer, its level requirement goes up by 4.'],
  quickhands: [
    'April 2022',
    'Spending 2 AP on a ranged attack raises Fire Rate by +2, rather than doubling it.',
  ],
  vaultkid: ['Q2 2024', 'Reworded: END tests against disease are 1 easier, to a minimum difficulty of 0.'],
  nohead: [
    'April 2021',
    'There is no raider armour head piece in the armour tables, so it can’t be chosen. The head option has been removed.',
  ],
  skirm: [
    'September 2022',
    'The Skirmisher’s weapon is now a pipe rifle (pipe gun with long barrel and full stock mods) with 8 + 4 CD rounds of .308. A pipe gun normally fires .38, so check with your GM which ammo it uses.',
  ],
  fullstock: ['September 2022', 'Every “Standard Stock” on Small Guns weapons became “Full Stock”.'],
  hunting: ['September 2022', 'The “Tuned” receiver listed for the hunting rifle should read Hair Trigger.'],
  smg: [
    'September 2022',
    'The “Rapid” receiver should read Hair Trigger, and the Armor Piercing receiver and Short Barrel were removed.',
  ],
  stub: ['September 2022', 'The Stub Barrel listed for this weapon was removed.'],
  gauss: [
    'April 2021 / September 2022',
    'Two capacitor mods were added: Full Capacitors and Capacitor Boosting Coil. A Shielded Barrel was also added to the mod table, but its stats aren’t in the errata log, so it isn’t offered here.',
  ],
  mags: [
    'April 2021',
    'Magazine mods (Large, Quick-Eject, Large Quick-Eject) were added to the Small Guns mod table, but their effects aren’t in the errata log, so they aren’t offered here.',
  ],
  flamer: [
    'April 2022',
    'All flamer mods need Gun Nut 1, except Huge Tank and Vaporization Nozzle, which need Gun Nut 2.',
  ],
  sledge: ['September 2022', 'The sledgehammer gains the Two-Handed quality.'],
  barbed: ['Q2 2024', 'The Barbed mod gives only Piercing 1 (no extra damage).'],
  enstock: ['September 2022', 'The energy weapon Full Stock also gives the Two-Handed quality.'],
};
/** perk → errata note id */
export const PERK_ERRATA: Record<string, string> = {
  'Gun Nut': 'gunnut',
  'Science!': 'science',
  Armorer: 'armorer',
  'Quick Hands': 'quickhands',
};
/** weapon → errata note ids */
export const WEAPON_ERRATA: Record<string, string[]> = {
  'Hunting Rifle': ['hunting', 'mags', 'fullstock'],
  'Submachine Gun': ['smg', 'mags'],
  'Pipe Bolt-Action': ['fullstock', 'stub'],
  'Pipe Gun': ['fullstock'],
  'Pipe Revolver': ['fullstock'],
  Syringer: ['stub'],
  'Gauss Rifle': ['gauss'],
  Flamer: ['flamer'],
  Sledgehammer: ['sledge'],
  'Walking Cane': ['barbed'],
  'Laser Musket': ['enstock'],
  '10mm Pistol': ['mags'],
  'Assault Rifle': ['mags'],
  'Combat Rifle': ['mags'],
  'Combat Shotgun': ['mags'],
};
