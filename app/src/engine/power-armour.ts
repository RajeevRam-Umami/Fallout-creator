// Power armour (core rulebook p.138–140): frame, powered state, piece HP and ablative hits.
import { coveredLocations, locationNames, wornApparel } from './apparel';
import { isRobot } from './character';
import { character } from './store';

const powerArmourFrame = () => wornApparel().find((w) => w.a.t === 'frame');
/** wearing a frame with power on (STR 11, armour weighs nothing) */
export const isPowerArmourPowered = () =>
  !isRobot() && !!character.eq && !!powerArmourFrame() && !character.paOff;
/** a worn piece's HP left */
export const powerArmourPieceHP = (piece) =>
  Math.max(0, piece.a.hp - ((character.paDmg || {})[piece.id] || 0));
/** a piece at 0 HP, or hit for 5+ in one go, stops protecting */
export const isPowerArmourPieceBroken = (piece) =>
  powerArmourPieceHP(piece) <= 0 || !!(character.paBrk || {})[piece.id];
/** hit the piece at a location: damage minus its DR comes off the piece's HP */
export function applyHitToPowerArmour(damage: number, drType: string, locationIndex: number) {
  const loc = locationNames()[locationIndex];
  const w = wornApparel().find((w) => w.a.t === 'pa' && coveredLocations(w.a, w.s).includes(locationIndex));
  if (!w || isPowerArmourPieceBroken(w)) {
    character.paMsg = `No working piece on the ${loc.toLowerCase()}: the hit goes to you.`;
    return;
  }
  const after = Math.max(0, damage - w.a[drType]);
  character.paDmg = character.paDmg || {};
  character.paDmg[w.id] = Math.min(w.a.hp, (character.paDmg[w.id] || 0) + after);
  if (after >= 5) {
    character.paBrk = character.paBrk || {};
    character.paBrk[w.id] = 1;
  }
  character.paMsg =
    `${damage} − ${w.a[drType]} DR = ${after} to the ${w.a.n}.` +
    (isPowerArmourPieceBroken(w)
      ? ' It’s damaged and no longer protects.'
      : ` ${powerArmourPieceHP(w)}/${w.a.hp} HP left.`);
}
