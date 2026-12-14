// Play → Armour: apparel table, wearing rules, DR now, and power armour.
import { Fragment, useState } from 'react';
import { APPAREL, APPAREL_TYPE_LABELS } from '../../data/apparel';
import { actions } from '../../engine/actions';
import {
  apparelInventory,
  apparelMessage,
  coverageText,
  damageResistanceTable,
  drSummary,
  equipSlots,
  isHat,
  locationNames,
  wearRestriction,
  wornApparel,
} from '../../engine/apparel';
import { characterBodyType, currentOrigin, isRobot } from '../../engine/character';
import { isPowerArmourPieceBroken, powerArmourPieceHP } from '../../engine/power-armour';
import { character } from '../../engine/store';
import { GameIcon, LabelNote, LabelTd, LabelTh, Pill } from '../shared/icons';

function ApparelRow({ item }: { item: any }) {
  const eq = character.eq || {},
    a = item.a,
    on = eq[item.id] !== undefined,
    bl = wearRestriction(a),
    sl = equipSlots(a);
  return (
    <tr>
      <td>
        <b>{a.n}</b>
        {on && (
          <>
            {' '}
            <Pill
              className="gold"
              text={
                'worn' + (eq[item.id] != null && sl[0] != null ? ' · ' + locationNames()[eq[item.id]] : '')
              }
            />
          </>
        )}
        <br />
        <LabelNote
          t={`${APPAREL_TYPE_LABELS[a.t]} · ${coverageText(a, on ? eq[item.id] : null)}${a.cw ? ` · carry ${a.cw > 0 ? '+' : ''}${a.cw} lb` : ''}${a.x ? ' · ' + a.x : ''}${a.hp ? ' · ' + a.hp + ' HP' : ''}${isHat(a) && isRobot() ? ' · looks only' : ''}`}
        />
      </td>
      <td>
        <span className="tn">DR </span>
        {drSummary(a)}
      </td>
      <td>
        {on ? (
          <button className="tagbtn" data-uneq={item.id} onClick={() => actions.unequipApparel(item.id)}>
            Take off
          </button>
        ) : bl ? (
          <span className="tn">{bl}</span>
        ) : (
          sl.map((x, k) => (
            <Fragment key={k}>
              {k ? ' ' : ''}
              <button
                className="tagbtn"
                data-eq={item.id}
                data-sl={x ?? ''}
                onClick={() => actions.equipApparel(item.id, x)}
              >
                {x == null ? 'Equip' : 'Equip ' + locationNames()[x].toLowerCase()}
              </button>
            </Fragment>
          ))
        )}
        {!item.kit && (
          <>
            {' '}
            <button
              className="tagbtn"
              data-rmap={item.id}
              aria-label={'Remove ' + a.n}
              onClick={() => actions.removeApparel(item.id)}
            >
              Remove
            </button>
          </>
        )}
      </td>
    </tr>
  );
}

function PowerArmourCard() {
  const [dmg, setDmg] = useState(''),
    [ty, setTy] = useState('p'),
    [li, setLi] = useState('0');
  const worn = wornApparel(),
    F = worn.find((w) => w.a.t === 'frame'),
    P = worn.filter((w) => w.a.t === 'pa');
  if (!F && !apparelInventory().some((i) => /^(pa|frame)$/.test(i.a.t))) return null;
  return (
    <div className="card" id="pa" style={{ margin: '12px 0' }}>
      <h3>
        <GameIcon k="pa" cls="ic" />
        Power armour
      </h3>
      {F ? (
        <label className="switch">
          <input
            type="checkbox"
            role="switch"
            id="papow"
            checked={!character.paOff}
            onChange={(e) => actions.setPowerArmourPowered(e.target.checked)}
          />
          <span className="track" aria-hidden="true" />
          <span>
            <b>Powered: {character.paOff ? 'No' : 'Yes'}</b>
            <br />
            <span className="tn">
              {character.paOff
                ? 'Unpowered: normal STR, and the armour counts toward carry weight.'
                : 'STR 11 for tests, carry weight and melee damage. The frame and pieces don’t count toward carry weight.'}
            </span>
          </span>
        </label>
      ) : (
        <p className="tn">Wear a Power Armor Frame first, then equip pieces onto it.</p>
      )}
      {P.length > 0 && (
        <>
          <div className="scroll">
            <table>
              <tbody>
                <tr>
                  <th>Piece</th>
                  <th>DR</th>
                  <th>HP</th>
                  <th></th>
                </tr>
                {P.map((w) => {
                  const h = powerArmourPieceHP(w),
                    b = isPowerArmourPieceBroken(w);
                  return (
                    <tr key={w.id} className={b ? 'brk' : undefined}>
                      <td>
                        <b>{w.a.n}</b>
                        {b && (
                          <>
                            {' '}
                            <span className="pill red">Damaged</span>
                          </>
                        )}
                      </td>
                      <td>
                        {w.a.p} / {w.a.e} / {w.a.r}
                      </td>
                      <td>
                        <span className="stepper">
                          <button
                            data-pahp={w.id}
                            data-v="-1"
                            disabled={h <= 0}
                            aria-label={w.a.n + ' loses 1 HP'}
                            onClick={() => actions.adjustPowerArmourHP(w.id, -1)}
                          >
                            −
                          </button>
                          <output>
                            {h}
                            <small>/{w.a.hp}</small>
                          </output>
                          <button
                            data-pahp={w.id}
                            data-v="1"
                            disabled={h >= w.a.hp}
                            aria-label={w.a.n + ' regains 1 HP'}
                            onClick={() => actions.adjustPowerArmourHP(w.id, 1)}
                          >
                            +
                          </button>
                        </span>
                      </td>
                      <td>
                        <button
                          className="tagbtn"
                          data-parep={w.id}
                          onClick={() => actions.repairPowerArmour(w.id)}
                        >
                          Repair
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="dmgrow" style={{ marginTop: 8 }}>
            <input
              type="number"
              min="0"
              id="padmg"
              placeholder="Damage"
              aria-label="Damage to the armour"
              value={dmg}
              onChange={(e) => setDmg(e.target.value)}
            />
            <select id="patype" aria-label="Damage type" value={ty} onChange={(e) => setTy(e.target.value)}>
              <option value="p">Physical</option>
              <option value="e">Energy</option>
              <option value="r">Radiation</option>
            </select>
            <select id="paloc" aria-label="Location hit" value={li} onChange={(e) => setLi(e.target.value)}>
              {locationNames().map((n, i) => (
                <option key={i} value={i}>
                  {n}
                </option>
              ))}
            </select>
            <button className="btn" id="pahit" onClick={() => actions.hitPowerArmour(+dmg || 0, ty, +li)}>
              Hit armour
            </button>
          </div>
          {character.paMsg && (
            <p className="tn" role="status">
              {character.paMsg}
            </p>
          )}
        </>
      )}
      <p className="tn">
        Ablative: damage at a location first comes off that piece’s DR, then its HP; the wearer takes none. A
        piece that takes 5+ damage in one hit, or drops to 0 HP, is damaged and stops protecting (hits go to
        you). Pieces are fixed with Repair, not Stimpaks.
      </p>
    </div>
  );
}

export function ApparelTab() {
  const opts = APPAREL.filter((a) => character.gmOK || !wearRestriction(a));
  const groups = ['cloth', 'outfit', 'head', 'piece', 'frame', 'pa', 'plating', 'rarm']
    .map((t) => [t, opts.filter((a) => a.t === t)] as [string, any[]])
    .filter(([, o]) => o.length);
  const [sel, setSel] = useState('');
  if (!currentOrigin()) return null;
  const apparelItems = apparelInventory(),
    drRows = damageResistanceTable();
  const pick = opts.some((a) => a.n === sel) ? sel : groups[0] ? groups[0][1][0].n : '';
  const rules = isRobot() ? (
    <>
      Mister Handy: one plating covers every location; robot armour adds on top, one piece per location. Human
      clothing and armour don’t fit — hats can be worn for looks only.
    </>
  ) : character.origin === 'sm' ? (
    <>
      Super mutants can only wear raider armour: one piece per location (torso, each arm, each leg) plus a
      head piece.
    </>
  ) : (
    <>
      Wear one set of clothing <i>or</i> one outfit, one headgear item, and one armour piece per location
      (torso, each arm, each leg). Armour goes over clothing and the highest DR at each location counts.
      Outfits can’t be worn with armour.
    </>
  );
  return (
    <>
      <div className="card" style={{ margin: '18px 0 12px' }} id="armour">
        <h3>Armour &amp; clothing</h3>
        <p className="tn">
          {rules} Perks like Toughness add their DR on top of whatever you wear. No trait lets you stack two
          pieces on one location.
        </p>
        {apparelMessage && (
          <p className="note" role="status">
            {apparelMessage}
          </p>
        )}
        <div className="scroll">
          <table className="inv">
            <tbody>
              <tr>
                <th>Item</th>
                <th>DR phys / energy / rad</th>
                <th></th>
              </tr>
              {apparelItems.length ? (
                apparelItems.map((i) => <ApparelRow key={i.id} item={i} />)
              ) : (
                <tr>
                  <td colSpan={3}>No apparel yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
          <select
            id="apsel"
            aria-label="Armour to add"
            style={{ flex: '1 1 240px' }}
            value={pick}
            onChange={(e) => setSel(e.target.value)}
          >
            {groups.map(([t, o]) => (
              <optgroup key={t} label={APPAREL_TYPE_LABELS[t]}>
                {o.map((a) => (
                  <option key={a.n} value={a.n}>
                    {a.n} — {drSummary(a)}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
          <button className="btn" id="apadd" onClick={() => actions.addApparel(pick)}>
            Add
          </button>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, marginBottom: 10 }}>
          <input
            type="checkbox"
            id="gmok"
            checked={!!character.gmOK}
            onChange={(e) => actions.setGmAllowsAnyApparel(e.target.checked)}
            style={{ width: 22, height: 22 }}
          />{' '}
          My GM allows breaking these wearing rules
        </label>
        <h3 style={{ fontSize: 20, marginTop: 6 }}>Damage resistance now</h3>
        <div className="scroll">
          <table>
            <tbody>
              <tr>
                <th>Location</th>
                <LabelTh t="Physical" />
                <LabelTh t="Energy" />
                <LabelTh t="Radiation" />
              </tr>
              {drRows.map((r) => (
                <tr key={r.n}>
                  <LabelTd t={r.n} kind={characterBodyType()} />
                  <td>
                    <b>{r.p}</b>
                  </td>
                  <td>
                    <b>{r.e}</b>
                  </td>
                  <td>
                    <b>{r.r}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="tn">DR is subtracted from damage of that type before it reaches your HP.</p>
      </div>
      <PowerArmourCard />
    </>
  );
}
