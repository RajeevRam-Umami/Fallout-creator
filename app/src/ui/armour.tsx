// Play → Armour: apparel table, wearing rules, DR now, and power armour.
import { Fragment, useState } from 'react';
import { st, act, O, inv, worn, drTable, AP, wearBlock, slots, LOCN, robot, isHat, flashMsg, occ, IMM, paHP, paBroken, meKind } from '../engine/core';
import { Gi, Pill, Th, Td, Tn } from './icons';
import { NumberField } from './common';

const TYP: Record<string, string> = { cloth: 'Clothing', outfit: 'Outfit', head: 'Headgear', piece: 'Armour piece', plating: 'Plating', rarm: 'Robot armour', frame: 'Power armour frame', pa: 'Power armour' };
const drs = (a) => `${a.t === 'rarm' ? '+' : ''}${a.p} / ${a.t === 'rarm' ? '+' : ''}${a.e} / ${a.r >= IMM ? 'Immune' : a.r}`;
const covers = (a, s) => a.t === 'frame' ? 'the frame pieces attach to' : a.t === 'rarm' || a.L === 'arm' || a.L === 'leg' || a.L === 'arms'
  ? (s != null ? LOCN()[s] : ({ arm: 'an arm', leg: 'a leg', arms: 'an arm' } as any)[a.L] || LOCN()[occ(a, null)[0]])
  : ({ body: 'arms, legs, torso', headbody: 'head, arms, legs, torso', head: 'head', torso: 'torso', allbody: 'arms, legs, torso', all: 'everything' } as any)[a.L];

function ApparelRow({ i }: { i: any }) {
  const eq = st.eq || {}, a = i.a, on = eq[i.id] !== undefined, bl = wearBlock(a), sl = slots(a);
  return (
    <tr>
      <td><b>{a.n}</b>{on && <> <Pill className="gold" text={'worn' + (eq[i.id] != null && sl[0] != null ? " · " + LOCN()[eq[i.id]] : '')} /></>}<br />
        <Tn t={`${TYP[a.t]} · ${covers(a, on ? eq[i.id] : null)}${a.cw ? ` · carry ${a.cw > 0 ? '+' : ''}${a.cw} lb` : ''}${a.x ? ' · ' + a.x : ''}${a.hp ? ' · ' + a.hp + ' HP' : ''}${isHat(a) && robot() ? ' · looks only' : ''}`} /></td>
      <td><span className="tn">DR </span>{drs(a)}</td>
      <td>
        {on ? <button className="tagbtn" data-uneq={i.id} onClick={() => act.unequip(i.id)}>Take off</button>
          : bl ? <span className="tn">{bl}</span>
          : sl.map((x, k) => <Fragment key={k}>{k ? ' ' : ''}<button className="tagbtn" data-eq={i.id} data-sl={x ?? ''} onClick={() => act.equip(i.id, x)}>{x == null ? 'Equip' : 'Equip ' + LOCN()[x].toLowerCase()}</button></Fragment>)}
        {!i.kit && <> <button className="tagbtn" data-rmap={i.id} aria-label={'Remove ' + a.n} onClick={() => act.apparelRemove(i.id)}>Remove</button></>}
      </td>
    </tr>
  );
}

function PowerArmour() {
  const [dmg, setDmg] = useState(''), [ty, setTy] = useState('p'), [li, setLi] = useState('0');
  const W = worn(), F = W.find((w) => w.a.t === 'frame'), P = W.filter((w) => w.a.t === 'pa');
  if (!F && !inv().some((i) => /^(pa|frame)$/.test(i.a.t))) return null;
  return (
    <div className="card" id="pa" style={{ margin: '12px 0' }}><h3><Gi k="pa" cls="ic" />Power armour</h3>
      {F ? <label className="switch"><input type="checkbox" role="switch" id="papow" checked={!st.paOff} onChange={(e) => act.paPower(e.target.checked)} /><span className="track" aria-hidden="true" /><span><b>Powered: {st.paOff ? 'No' : 'Yes'}</b><br /><span className="tn">{st.paOff ? 'Unpowered: normal STR, and the armour counts toward carry weight.' : 'STR 11 for tests, carry weight and melee damage. The frame and pieces don’t count toward carry weight.'}</span></span></label>
        : <p className="tn">Wear a Power Armor Frame first, then equip pieces onto it.</p>}
      {P.length > 0 && <>
        <div className="scroll"><table><tbody><tr><th>Piece</th><th>DR</th><th>HP</th><th></th></tr>
          {P.map((w) => { const h = paHP(w), b = paBroken(w); return (
            <tr key={w.id} className={b ? 'brk' : undefined}><td><b>{w.a.n}</b>{b && <> <span className="pill red">Damaged</span></>}</td><td>{w.a.p} / {w.a.e} / {w.a.r}</td>
              <td><span className="stepper"><button data-pahp={w.id} data-v="-1" disabled={h <= 0} aria-label={w.a.n + ' loses 1 HP'} onClick={() => act.paHP(w.id, -1)}>−</button><output>{h}<small>/{w.a.hp}</small></output><button data-pahp={w.id} data-v="1" disabled={h >= w.a.hp} aria-label={w.a.n + ' regains 1 HP'} onClick={() => act.paHP(w.id, 1)}>+</button></span></td>
              <td><button className="tagbtn" data-parep={w.id} onClick={() => act.paRepair(w.id)}>Repair</button></td></tr>); })}
        </tbody></table></div>
        <div className="dmgrow" style={{ marginTop: 8 }}>
          <input type="number" min="0" id="padmg" placeholder="Damage" aria-label="Damage to the armour" value={dmg} onChange={(e) => setDmg(e.target.value)} />
          <select id="patype" aria-label="Damage type" value={ty} onChange={(e) => setTy(e.target.value)}><option value="p">Physical</option><option value="e">Energy</option><option value="r">Radiation</option></select>
          <select id="paloc" aria-label="Location hit" value={li} onChange={(e) => setLi(e.target.value)}>{LOCN().map((n, i) => <option key={i} value={i}>{n}</option>)}</select>
          <button className="btn" id="pahit" onClick={() => act.paHit(+dmg || 0, ty, +li)}>Hit armour</button>
        </div>
        {st.paMsg && <p className="tn" role="status">{st.paMsg}</p>}
      </>}
      <p className="tn">Ablative: damage at a location first comes off that piece’s DR, then its HP; the wearer takes none. A piece that takes 5+ damage in one hit, or drops to 0 HP, is damaged and stops protecting (hits go to you). Pieces are fixed with Repair, not Stimpaks.</p>
    </div>
  );
}

export function GearRoom() {
  const opts = AP.filter((a) => st.gmOK || !wearBlock(a));
  const groups = ['cloth', 'outfit', 'head', 'piece', 'frame', 'pa', 'plating', 'rarm'].map((t) => [t, opts.filter((a) => a.t === t)] as [string, any[]]).filter(([, o]) => o.length);
  const [sel, setSel] = useState('');
  if (!O()) return null;
  const I = inv(), T = drTable();
  const pick = opts.some((a) => a.n === sel) ? sel : (groups[0] ? groups[0][1][0].n : '');
  const rules = robot() ? <>Mister Handy: one plating covers every location; robot armour adds on top, one piece per location. Human clothing and armour don’t fit — hats can be worn for looks only.</>
    : st.origin === 'sm' ? <>Super mutants can only wear raider armour: one piece per location (torso, each arm, each leg) plus a head piece.</>
    : <>Wear one set of clothing <i>or</i> one outfit, one headgear item, and one armour piece per location (torso, each arm, each leg). Armour goes over clothing and the highest DR at each location counts. Outfits can’t be worn with armour.</>;
  return (
    <>
      <div className="card" style={{ margin: '18px 0 12px' }} id="armour"><h3>Armour &amp; clothing</h3>
        <p className="tn">{rules} Perks like Toughness add their DR on top of whatever you wear. No trait lets you stack two pieces on one location.</p>
        {flashMsg && <p className="note" role="status">{flashMsg}</p>}
        <div className="scroll"><table className="inv"><tbody><tr><th>Item</th><th>DR phys / energy / rad</th><th></th></tr>
          {I.length ? I.map((i) => <ApparelRow key={i.id} i={i} />) : <tr><td colSpan={3}>No apparel yet.</td></tr>}</tbody></table></div>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', margin: '10px 0' }}>
          <select id="apsel" aria-label="Armour to add" style={{ flex: '1 1 240px' }} value={pick} onChange={(e) => setSel(e.target.value)}>
            {groups.map(([t, o]) => <optgroup key={t} label={TYP[t]}>{o.map((a) => <option key={a.n} value={a.n}>{a.n} — {drs(a)}</option>)}</optgroup>)}
          </select>
          <button className="btn" id="apadd" onClick={() => act.apparelAdd(pick)}>Add</button>
        </div>
        <label style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 14, marginBottom: 10 }}><input type="checkbox" id="gmok" checked={!!st.gmOK} onChange={(e) => act.gmOK(e.target.checked)} style={{ width: 22, height: 22 }} /> My GM allows breaking these wearing rules</label>
        <h3 style={{ fontSize: 20, marginTop: 6 }}>Damage resistance now</h3>
        <div className="scroll"><table><tbody><tr><th>Location</th><Th t="Physical" /><Th t="Energy" /><Th t="Radiation" /></tr>
          {T.map((r) => <tr key={r.n}><Td t={r.n} kind={meKind()} /><td><b>{r.p}</b></td><td><b>{r.e}</b></td><td><b>{r.r}</b></td></tr>)}</tbody></table></div>
        <p className="tn">DR is subtracted from damage of that type before it reaches your HP.</p>
      </div>
      <PowerArmour />
    </>
  );
}
