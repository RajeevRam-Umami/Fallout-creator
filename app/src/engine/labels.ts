// Matching words on screen to icons: damage-type keywords, body parts and hit locations.
import { BODY_LOCATIONS } from '../data/body';
import { GAME_ICONS } from '../data/game-icons';
import { BODY_PARTS_BY_LABEL, KEYWORD_ICONS } from '../data/indicator-icons';

/** the KEYWORD_ICONS key for a label, if it has one */
export const keywordKey = (label) => {
  label = label
    .trim()
    .toLowerCase()
    .replace(/^(hp|luck) · max \d+$/, '$1')
    .replace(/\s+\d+$/, '');
  return KEYWORD_ICONS[label] ? label : '';
};
/** body parts named in a label like 'arms, legs, torso' */
export function bodyPartsIn(label) {
  const dot = String(label).match(/· ([a-z ,\/]+)$/i);
  if (dot) {
    const ps = [
      ...new Set(
        dot[1]
          .toLowerCase()
          .split(/,|\//)
          .flatMap((x) => BODY_PARTS_BY_LABEL[x.trim()] || []),
      ),
    ];
    if (ps.length) return ps;
  }
  const m = String(label)
    .toLowerCase()
    .match(
      /(?:location d20 \d+: |aimed at |· )(head|optics|face|torso|main body|left arm|right arm|arm [123]|left leg|right leg|thruster|arms?|legs?)\b/,
    );
  return m ? BODY_PARTS_BY_LABEL[m[1]] : null;
}
function gameIconSvg(k, o) {
  o = o || {};
  if (!GAME_ICONS[k]) return '';
  const m = o.mirror ? ' transform="matrix(-1 0 0 1 512 0)"' : '';
  // the L/R badge is drawn with CSS (attr content) so it never ends up in the page text
  const svg = `<svg class="gi ${o.letter ? '' : o.cls || ''}" viewBox="0 0 512 512" aria-hidden="true" focusable="false"><g${m}>${GAME_ICONS[k]}</g></svg>`;
  return o.letter
    ? `<span class="giw ${o.cls || ''}" aria-hidden="true">${svg}<span class="gil" data-l="${o.letter}"></span></span>`
    : svg;
}

/** a hit location from its name, for a body type */
export function findLocationByName(label, bodyType) {
  const t = String(label).trim().toLowerCase();
  for (const k of [bodyType, 'human', 'quad', 'fly', 'handy'].filter(Boolean)) {
    const x = BODY_LOCATIONS[k].find((l) => l[1].toLowerCase() === t);
    if (x) return { kind: k === bodyType ? k : bodyType || k, key: x[0], short: x[2] };
  }
  return null;
}
