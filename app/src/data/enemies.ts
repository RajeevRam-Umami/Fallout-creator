// Encounter tracker lists: bestiary groups, damage types and the DR locations.
/** bestiary groups, in the order the enemy picker shows them */
export const ENEMY_CATEGORIES: string[] = [
  'Creatures',
  'Ghouls',
  'Robots & turrets',
  'Synths',
  'Super mutants',
  'Raiders',
  'Brotherhood of Steel',
  'Wastelanders',
];
/** damage types in DR order: physical, energy, radiation, poison */
export const DAMAGE_TYPES: string[] = ['Physical', 'Energy', 'Radiation', 'Poison'];
/** locations DR can differ by */
export const DR_LOCATIONS = ['head', 'torso', 'arm', 'leg'];
