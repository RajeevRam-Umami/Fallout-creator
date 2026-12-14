// Small line icons (24×24) for damage types, stats and tabs, and which labels get which icon.
/** wrap path markup in an <svg> with the indicator icon class */
const svgIcon = (b, vb = '0 0 24 24') =>
  `<svg class="ic" viewBox="${vb}" aria-hidden="true" focusable="false">${b}</svg>`;
/** icon key → SVG markup */
export const ICONS: Record<string, string> = {
  physical: svgIcon(
    '<path d="M12 2l2.2 5.6L20 6l-3.2 5 4.6 3.6-5.9.6.7 5.8L12 17.4 7.8 21l.7-5.8-5.9-.6L7.2 11 4 6l5.8 1.6z" fill="currentColor"/>',
  ),
  energy: svgIcon('<path d="M13.5 2L5 13.5h5.5L9.5 22 19 9.5h-5.6z" fill="currentColor"/>'),
  radiation: svgIcon(
    '<circle cx="12" cy="12" r="2.2" fill="currentColor"/><path d="M12 9.2L8.6 3.4A10 10 0 0 0 2.6 13.2h6.6a2.8 2.8 0 0 1 2.8-4zM14.8 13.2h6.6a10 10 0 0 0-6-9.8L12 9.2a2.8 2.8 0 0 1 2.8 4zM13.4 14.4a2.8 2.8 0 0 1-2.8 0l-3.3 5.8a10 10 0 0 0 9.4 0z" fill="currentColor"/>',
  ),
  poison: svgIcon(
    '<path d="M12 2.5S5.5 10 5.5 14.5a6.5 6.5 0 0 0 13 0C18.5 10 12 2.5 12 2.5z" fill="currentColor"/><circle cx="10" cy="15" r="1.3" fill="#fff"/><circle cx="14" cy="13" r="1" fill="#fff"/>',
  ),
  piercing: svgIcon(
    '<path d="M3 21l11-11M14 4h6v6M20 4L10 14" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  vicious: svgIcon(
    '<path d="M5 3c2 5 2 10 0 18M12 2c2.4 6 2.4 13 0 20M19 3c2 5 2 10 0 18" stroke="currentColor" stroke-width="2.4" fill="none" stroke-linecap="round"/>',
  ),
  stun: svgIcon(
    '<path d="M12 3l1.8 4.6L18.5 6l-2.3 4.3L21 12l-4.8 1.7 2.3 4.3-4.7-1.6L12 21l-1.8-4.6-4.7 1.6 2.3-4.3L3 12l4.8-1.7L5.5 6l4.7 1.6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>',
  ),
  burst: svgIcon(
    '<circle cx="5" cy="12" r="2.6" fill="currentColor"/><circle cx="12" cy="12" r="2.6" fill="currentColor"/><circle cx="19" cy="12" r="2.6" fill="currentColor"/>',
  ),
  spread: svgIcon(
    '<path d="M3 12h4M7 12l13-7M7 12h14M7 12l13 7" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  ),
  persistent: svgIcon(
    '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4.5 2-7 2 1.5 2.5 3 2.5 4.5C13 9.5 12.5 5 12 2z" fill="currentColor"/>',
  ),
  breaking: svgIcon(
    '<path d="M4 4h16v16H4z" fill="none" stroke="currentColor" stroke-width="2"/><path d="M12 4l-2 5 4 3-3 4 1 4" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linejoin="round"/>',
  ),
  blast: svgIcon(
    '<circle cx="12" cy="12" r="4" fill="currentColor"/><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="3 2.5"/>',
  ),
  heart: svgIcon(
    '<path d="M12 21s-8-5.2-8-11a4.6 4.6 0 0 1 8-3 4.6 4.6 0 0 1 8 3c0 5.8-8 11-8 11z" fill="currentColor"/>',
  ),
  shield: svgIcon('<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="currentColor"/>'),
  init: svgIcon(
    '<circle cx="12" cy="13.5" r="7.5" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 13.5V9.5M10 2.5h4M18.5 6l1.5-1.5" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
  ),
  carry: svgIcon(
    '<path d="M8 7V5a4 4 0 0 1 8 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/><rect x="4" y="7" width="16" height="14" rx="3" fill="currentColor"/><rect x="9" y="12" width="6" height="2.4" rx="1" fill="#fff"/>',
  ),
  melee: svgIcon(
    '<path d="M14.5 3H21v6.5L9 21.5 2.5 15z" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linejoin="round"/><path d="M6 12l6 6" stroke="currentColor" stroke-width="2.2"/>',
  ),
  luck: svgIcon(
    '<circle cx="8.5" cy="8.5" r="4" fill="currentColor"/><circle cx="15.5" cy="8.5" r="4" fill="currentColor"/><circle cx="8.5" cy="15.5" r="4" fill="currentColor"/><circle cx="15.5" cy="15.5" r="4" fill="currentColor"/><path d="M15 15l5 6" stroke="currentColor" stroke-width="2"/>',
  ),
  check: svgIcon(
    '<path d="M4 12.5l5 5L20 6.5" stroke="currentColor" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ),
  star: svgIcon(
    '<path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5-4.9-4.5 6.6-.8z" fill="currentColor"/>',
  ),
  good: svgIcon(
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8 12.5l3 3 5-6" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  ),
  bad: svgIcon(
    '<circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M12 7v6M12 16.5v.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  ),
  hands: svgIcon(
    '<rect x="2" y="9" width="7" height="9" rx="2.5" fill="currentColor"/><rect x="15" y="9" width="7" height="9" rx="2.5" fill="currentColor"/><path d="M9 13.5h6" stroke="currentColor" stroke-width="2.2"/>',
  ),
  // tabs
  gun: svgIcon('<path d="M2 7h17l2 2v3h-9l-1 2H9l-1.5 6H3l2-7H2z" fill="currentColor"/>'),
  armour: svgIcon('<path d="M8 2l4 2 4-2 5 3-2 5-2-1v13H7V9L5 10 3 5z" fill="currentColor"/>'),
  bag: svgIcon(
    '<path d="M7 8V6a5 5 0 0 1 10 0v2" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M3.5 8h17l-1.5 13H5z" fill="currentColor"/>',
  ),
  up: svgIcon('<path d="M12 3l8 8h-5v10H9V11H4z" fill="currentColor"/>'),
  doc: svgIcon(
    '<path d="M6 2h8l5 5v15H6z" fill="currentColor"/><path d="M9 12h7M9 16h7" stroke="#fff" stroke-width="1.8"/>',
  ),
  people: svgIcon(
    '<circle cx="8" cy="8" r="3.5" fill="currentColor"/><circle cx="17" cy="9" r="3" fill="currentColor"/><path d="M1.5 20a6.5 6.5 0 0 1 13 0zM13.5 20a5 5 0 0 1 9 0z" fill="currentColor"/>',
  ),
  crate: svgIcon(
    '<path d="M3 7l9-4 9 4v10l-9 4-9-4z" fill="currentColor"/><path d="M3 7l9 4 9-4M12 11v10" stroke="#fff" stroke-width="1.6" fill="none"/>',
  ),
  pin: svgIcon(
    '<path d="M12 22s7-7.5 7-12.5a7 7 0 0 0-14 0C5 14.5 12 22 12 22z" fill="currentColor"/><circle cx="12" cy="9.5" r="2.6" fill="#fff"/>',
  ),
  swords: svgIcon(
    '<path d="M4 3l9 9M3 4l1-1M20 3l-9 9M21 4l-1-1M9 15l-4 4M15 15l4 4M7 13l4 4M17 13l-4 4" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/>',
  ),
  fire: svgIcon(
    '<path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-4.5 2-7 2 1.5 2.5 3 2.5 4.5C13 9.5 12.5 5 12 2z" fill="currentColor"/>',
  ),
  person: svgIcon(
    '<circle cx="12" cy="7" r="4" fill="currentColor"/><path d="M4 22a8 8 0 0 1 16 0z" fill="currentColor"/>',
  ),
  imm: svgIcon(
    '<path d="M12 2l8 3v6c0 5-3.4 9.3-8 11-4.6-1.7-8-6-8-11V5z" fill="none" stroke="currentColor" stroke-width="2.2"/><path d="M8.5 12l2.5 2.5 4.5-5" stroke="currentColor" stroke-width="2.2" fill="none" stroke-linecap="round"/>',
  ),
};
/** label → body parts to light up on the body figure. Seen from behind, so "left arm" is on the left. */
export const BODY_PARTS_BY_LABEL: Record<string, string[]> = {
  head: ['head'],
  optics: ['head'],
  face: ['head'],
  torso: ['torso'],
  'main body': ['torso'],
  'left arm': ['larm'],
  'right arm': ['rarm'],
  'arm 1': ['larm'],
  'arm 2': ['rarm'],
  'arm 3': ['larm', 'rarm'],
  arm: ['larm', 'rarm'],
  arms: ['larm', 'rarm'],
  'left leg': ['lleg'],
  'right leg': ['rleg'],
  leg: ['lleg', 'rleg'],
  legs: ['lleg', 'rleg'],
  thruster: ['lleg', 'rleg'],
  all: ['head', 'torso', 'larm', 'rarm', 'lleg', 'rleg'],
};
/** exact labels → [icon, colour key] */
export const KEYWORD_ICONS: Record<string, [string, string]> = {
  physical: ['physical', 'physical'],
  phys: ['physical', 'physical'],
  energy: ['energy', 'energy'],
  radiation: ['radiation', 'radiation'],
  rad: ['radiation', 'radiation'],
  poison: ['poison', 'poison'],
  'poison dr': ['poison', 'poison'],
  radioactive: ['radiation', 'radioactive'],
  piercing: ['piercing', 'piercing'],
  vicious: ['vicious', 'vicious'],
  stun: ['stun', 'stun'],
  burst: ['burst', 'burst'],
  spread: ['spread', 'spread'],
  persistent: ['persistent', 'persistent'],
  breaking: ['breaking', 'breaking'],
  blast: ['blast', 'blast'],
  hp: ['heart', 'hp'],
  'max hp': ['heart', 'hp'],
  defense: ['shield', 'def'],
  initiative: ['init', 'init'],
  carry: ['carry', 'carry'],
  'carry weight': ['carry', 'carry'],
  'melee bonus': ['melee', 'melee'],
  'melee damage bonus': ['melee', 'melee'],
  'luck points': ['luck', 'luck'],
  luck: ['luck', 'luck'],
  equipped: ['check', 'ok'],
  worn: ['check', 'ok'],
  tag: ['star', 'tag'],
  tagged: ['star', 'tag'],
  imm: ['imm', 'imm'],
  reliable: ['good', 'good'],
  accurate: ['good', 'good'],
  'close quarters': ['good', 'good'],
  'night vision': ['good', 'good'],
  recon: ['good', 'good'],
  silent: ['good', 'good'],
  suppressed: ['good', 'good'],
  unreliable: ['bad', 'bad'],
  inaccurate: ['bad', 'bad'],
  'two-handed': ['hands', 'neutral'],
  throwing: ['neutral', 'neutral'],
  thrown: ['neutral', 'neutral'],
  gatling: ['burst', 'neutral'],
  mine: ['blast', 'neutral'],
  debilitating: ['bad', 'vicious'],
};
/** label → short form shown while icons are on */
export const SHORT_LABELS: Record<string, string> = {
  physical: 'Phys',
  energy: 'Enrg',
  radiation: 'Rad',
  poison: 'Pois',
  'poison dr': 'Pois DR',
  initiative: 'Init',
  defense: 'Def',
  'carry weight': 'Carry',
  'melee bonus': 'Melee',
  'melee damage bonus': 'Melee',
  'luck points': 'Luck',
  'max hp': 'HP',
  'left arm': 'L arm',
  'right arm': 'R arm',
  'left leg': 'L leg',
  'right leg': 'R leg',
  'left front leg': 'L front',
  'right front leg': 'R front',
  'left hind leg': 'L hind',
  'right hind leg': 'R hind',
  'main body': 'Body',
};
/** tab key → icon key */
export const TAB_ICONS: Record<string, string> = {
  status: 'heart',
  weapons: 'gun',
  armour: 'armour',
  inventory: 'bag',
  level: 'up',
  sheet: 'doc',
  camp: 'people',
  loot: 'crate',
  enc: 'pin',
  combat: 'swords',
  surv: 'fire',
  chars: 'person',
};
/** damage words that get an icon inside running text */
export const KEYWORD_PATTERN =
  /\b(Physical|Energy(?! Weapons)|Radiation|Radioactive|Poison|Piercing(?: \d+)?|Vicious|Stun|Burst|Spread|Persistent|Breaking|Blast)\b/g;
