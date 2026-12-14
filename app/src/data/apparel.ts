// Clothing, armour, robot plating and power armour (core rulebook ch. 3).
//
// Each piece: n name, t type, L where it goes, p/e/r physical/energy/radiation DR, cw carry weight change,
// hp (power armour), x note.
//   t: cloth | outfit | head | piece | plating | rarm (robot armour) | frame | pa (power armour)
//   L: body | headbody | head | torso | arm | leg | allbody;  robots: all | optics | main | arms | thruster

/** stands in for "immune" in DR numbers */
export const IMMUNE = 999;
/** what each apparel type (`t`) is called on screen */
export const APPAREL_TYPE_LABELS: Record<string, string> = {
  cloth: 'Clothing',
  outfit: 'Outfit',
  head: 'Headgear',
  piece: 'Armour piece',
  plating: 'Plating',
  rarm: 'Robot armour',
  frame: 'Power armour frame',
  pa: 'Power armour',
};
/** every piece of apparel, filled in below */
export const APPAREL: any[] = [];
const defineApparel = (t, L, list) =>
  list.forEach(([n, p, e, r, cw, x]) => APPAREL.push({ n, t, L, p, e, r: r || 0, cw: cw || 0, x }));
defineApparel('cloth', 'body', [
  ['Brotherhood of Steel Uniform', 1, 1, 1],
  ['Casual Clothing', 0, 0, 0],
  ['Harness', 0, 0, 0],
  ['Military Fatigues', 0, 1, 0],
  ['Road Leathers', 1, 1, 0],
  ['Tough Clothing', 1, 1, 0],
  ['Vault Jumpsuit', 0, 1, 2],
]);
defineApparel('outfit', 'body', [
  ['Brotherhood of Steel Fatigues', 2, 2, 2],
  ['Brotherhood Scribe’s Armor', 1, 2, 2],
  ['Drifter Outfit', 1, 2, 0],
  ['Engineer’s Armor', 1, 1, 0],
  ['Formal Clothing', 0, 0, 0],
  ['Heavy Coat', 1, 1, 1],
  ['Hides', 1, 0, 0],
  ['Lab Coat', 0, 0, 0],
  ['Utility Coveralls', 2, 0, 0],
]);
defineApparel('outfit', 'headbody', [
  ['Cage Armor', 3, 4, 0],
  ['Hazmat Suit', 0, 0, IMMUNE],
  ['Spike Armor', 2, 2, 0],
]);
defineApparel('head', 'head', [
  ['Army Helmet', 2, 0, 0],
  ['Brotherhood of Steel Hood', 0, 1, 0],
  ['Brotherhood Scribe’s Hat', 0, 2, 0],
  ['Casual Hat', 0, 0, 0],
  ['Formal Hat', 0, 0, 0],
  ['Gas Mask', 1, 0, 3],
  ['Hard Hat', 2, 0, 0],
  ['Hood or Cowl', 1, 0, 1],
  ['Sack Hood', 0, 0, 2],
  ['Welder’s Visor', 2, 2, 0],
  ['Vault-Tec Security Helmet', 2, 0, 0],
]);
[
  [
    'Raider',
    [
      [1, 1],
      [2, 2],
      [3, 3],
    ],
  ],
  [
    'Leather',
    [
      [1, 2],
      [2, 3],
      [3, 4],
    ],
  ],
  [
    'Metal',
    [
      [2, 1],
      [3, 2],
      [4, 3],
    ],
  ],
  [
    'Combat',
    [
      [2, 2],
      [3, 3],
      [4, 4],
    ],
  ],
  [
    'Synth',
    [
      [2, 3],
      [3, 4],
      [4, 5],
    ],
  ],
].forEach(([m, g]) =>
  ['', 'Sturdy ', 'Heavy '].forEach((q, i) => {
    const [p, e] = g[i];
    defineApparel('piece', 'torso', [[q + m + ' Chest Piece', p, e]]);
    defineApparel('piece', 'arm', [[q + m + ' Arm', p, e]]);
    defineApparel('piece', 'leg', [[q + m + ' Leg', p, e]]);
    if (m !== 'Raider' && m !== 'Leather') defineApparel('head', 'head', [[q + m + ' Helmet', p, e]]);
  }),
);
defineApparel('piece', 'allbody', [['Vault-Tec Security Armor', 2, 0, 2]]);
defineApparel('plating', 'all', [
  ['Standard Plating', 2, 0, 0],
  ['Mister Gutsy Plating', 2, 2, 0, -10],
]);
const ROBOT_ARMOUR: any[] = [
  ['Factory Armor', 1, 1, [0, 0, 0, 0]],
  ['Factory Storage Armor', 1, 1, [null, 20, null, null]],
  ['Primal Plate', 2, 0, [-10, -20, -10, -10]],
  ['Serrated Plate', 2, 0, [-10, -20, -10, -10]],
  ['Noxious Plate', 2, 0, [-10, -20, -10, -10]],
  ['Toxic Plate', 2, 0, [-10, -20, -10, -10]],
  ['Actuated Frame', 1, 1, [10, 20, 10, 10]],
  ['Voltaic Frame', 2, 2, [10, 20, 10, 10]],
  ['Hydraulic Frame', 3, 3, [5, 10, 5, 5]],
];
ROBOT_ARMOUR.forEach(([n, p, e, cw]) =>
  ['optics', 'main', 'arms', 'thruster'].forEach((L, i) => {
    if (cw[i] !== null)
      APPAREL.push({
        n: n + ' (' + ['Optics', 'Main Body', 'Arm', 'Thruster'][i] + ')',
        t: 'rarm',
        L,
        p,
        e,
        r: 0,
        cw: cw[i],
        x:
          /Plate/.test(n) && n !== 'Primal Plate' ? 'Has an extra special effect — see core book p.146.' : '',
      });
  }),
);
/** an apparel piece by name */
export const findApparel = (n) => APPAREL.find((a) => a.n === n);
/** apparel → weight in lb */
export const APPAREL_WEIGHTS: Record<string, number> = {
  'Brotherhood of Steel Uniform': 2,
  'Casual Clothing': 2,
  Harness: 1,
  'Military Fatigues': 3,
  'Road Leathers': 1,
  'Tough Clothing': 3,
  'Vault Jumpsuit': 1,
  'Brotherhood of Steel Fatigues': 4,
  'Brotherhood Scribe’s Armor': 4,
  'Cage Armor': 33,
  'Drifter Outfit': 10,
  'Engineer’s Armor': 2,
  'Formal Clothing': 2,
  'Hazmat Suit': 5,
  'Heavy Coat': 2,
  Hides: 4,
  'Lab Coat': 2,
  'Spike Armor': 17,
  'Utility Coveralls': 2,
  'Army Helmet': 3,
  'Brotherhood of Steel Hood': 0,
  'Brotherhood Scribe’s Hat': 0,
  'Casual Hat': 0,
  'Formal Hat': 0,
  'Gas Mask': 3,
  'Hard Hat': 0,
  'Hood or Cowl': 2,
  'Sack Hood': 1,
  'Welder’s Visor': 4,
  'Raider Chest Piece': 7,
  'Raider Leg': 3,
  'Raider Arm': 3,
  'Sturdy Raider Chest Piece': 12,
  'Sturdy Raider Leg': 7,
  'Sturdy Raider Arm': 7,
  'Heavy Raider Chest Piece': 17,
  'Heavy Raider Leg': 10,
  'Heavy Raider Arm': 10,
  'Leather Chest Piece': 5,
  'Leather Leg': 2,
  'Leather Arm': 2,
  'Sturdy Leather Chest Piece': 10,
  'Sturdy Leather Leg': 5,
  'Sturdy Leather Arm': 5,
  'Heavy Leather Chest Piece': 15,
  'Heavy Leather Leg': 7,
  'Heavy Leather Arm': 7,
  'Metal Helmet': 3,
  'Metal Chest Piece': 6,
  'Metal Leg': 3,
  'Metal Arm': 3,
  'Sturdy Metal Helmet': 8,
  'Sturdy Metal Chest Piece': 16,
  'Sturdy Metal Leg': 8,
  'Sturdy Metal Arm': 8,
  'Heavy Metal Helmet': 12,
  'Heavy Metal Chest Piece': 23,
  'Heavy Metal Leg': 12,
  'Heavy Metal Arm': 12,
  'Combat Helmet': 4,
  'Combat Chest Piece': 8,
  'Combat Leg': 2,
  'Combat Arm': 2,
  'Sturdy Combat Helmet': 5,
  'Sturdy Combat Chest Piece': 12,
  'Sturdy Combat Leg': 5,
  'Sturdy Combat Arm': 5,
  'Heavy Combat Helmet': 7,
  'Heavy Combat Chest Piece': 16,
  'Heavy Combat Leg': 7,
  'Heavy Combat Arm': 7,
  'Synth Helmet': 3,
  'Synth Chest Piece': 7,
  'Synth Leg': 3,
  'Synth Arm': 3,
  'Sturdy Synth Helmet': 7,
  'Sturdy Synth Chest Piece': 12,
  'Sturdy Synth Leg': 7,
  'Sturdy Synth Arm': 7,
  'Heavy Synth Helmet': 10,
  'Heavy Synth Chest Piece': 17,
  'Heavy Synth Leg': 10,
  'Heavy Synth Arm': 10,
  'Vault-Tec Security Helmet': 2,
  'Vault-Tec Security Armor': 8,
};
// Power armour pieces (core rulebook p.138–140): [model, rows for helm, chest, arm, leg as [phys, energy, rad, HP, weight]]
[
  [
    'Raider',
    [
      [6, 4, 7, 7, 14],
      [8, 6, 9, 10, 22],
      [4, 3, 7, 7, 16],
      [4, 3, 7, 7, 17],
    ],
  ],
  [
    'T-45',
    [
      [6, 4, 7, 7, 12],
      [8, 7, 9, 14, 20],
      [4, 3, 7, 7, 15],
      [4, 3, 7, 7, 15],
    ],
  ],
  [
    'T-51',
    [
      [6, 5, 7, 9, 12],
      [8, 7, 9, 18, 20],
      [5, 4, 7, 9, 15],
      [5, 4, 7, 9, 15],
    ],
  ],
  [
    'T-60',
    [
      [7, 6, 7, 10, 12],
      [9, 8, 9, 21, 20],
      [6, 5, 7, 10, 15],
      [6, 5, 7, 10, 15],
    ],
  ],
  [
    'X-01',
    [
      [8, 7, 7, 12, 12],
      [10, 8, 9, 24, 20],
      [7, 6, 7, 12, 15],
      [7, 6, 7, 12, 15],
    ],
  ],
].forEach(([m, rows]: any[]) =>
  ['Helm', 'Chest Piece', 'Arm', 'Leg'].forEach((p, i) => {
    const [ph, en, ra, hp, w] = rows[i],
      n = m + ' Power Armor ' + p;
    APPAREL.push({
      n,
      t: 'pa',
      L: ['head', 'torso', 'arm', 'leg'][i],
      p: ph,
      e: en,
      r: ra,
      cw: 0,
      hp,
      x: '',
    });
    APPAREL_WEIGHTS[n] = w;
  }),
);
APPAREL.push({
  n: 'Power Armor Frame',
  t: 'frame',
  L: 'frame',
  p: 0,
  e: 0,
  r: 0,
  cw: 0,
  x: 'STR 11 while powered; frame and pieces weigh nothing while powered.',
});
APPAREL_WEIGHTS['Power Armor Frame'] = 150;
