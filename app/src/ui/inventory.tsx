// Play → Items: health shortcuts, caps, carry weight, active effects and the inventory table.
import { Fragment, useState } from 'react';
import { st, act, O, invList, d, weightInfo, encumbrance, curHP, robot, ICAT, ITEMS, iw, FX, capsNow, paOn, invMsg } from '../engine/core';
import { Pill } from './icons';
import { NumberField, PressButton } from './common';

const DRN: Record<string, string> = { p: 'physical', e: 'energy', r: 'radiation' };
const eff = (x) => { const e = x.e, o: string[] = []; if (e.hp) o.push('+' + e.hp + ' HP'); if (e.rh) o.push('−' + e.rh + ' rads'); if (e.mhp) o.push('+' + e.mhp + ' max HP'); if (e.dr) Object.entries(e.dr).forEach(([k, v]) => o.push('+' + v + ' ' + DRN[k] + ' DR')); if (e.cd) o.push('+' + e.cd + ' CD all attacks'); if (e.mcd) o.push('+' + e.mcd + ' CD melee'); if (e.carry) o.push('+' + e.carry + ' lb carry'); if (e.pack) o.push('+' + e.pack + '×STR carry'); if (e.note) o.push(e.note); if (e.cure) o.push('cures addictions'); if (e.irr) o.push('irradiated'); if (e.alc) o.push('alcoholic'); if (e.add) o.push('addictive ' + e.add); return o.join(' · '); };

function ItemRow({ i }: { i: any }) {
  const rob = robot(), x = i.it, cons = x && x.cat !== 'tool', tool = x && x.cat === 'tool', sh = !!(st.stash || {})[i.id];
  const can = !sh && cons && i.q > 0 && (rob ? x.e.robot : !x.e.robot), teq = tool && (st.tooleq || {})[i.id] !== false;
  return (
    <tr className={sh ? 'stashed' : undefined}>
      <td><b>{i.n}</b>{sh && <> <Pill text="stashed" /></>}{i.noirr && <> <Pill text="not irradiated" /></>}{i.un && <> <span className="tn">(roll dice in Gear)</span></>}<br />
        <span className="tn">{x ? ICAT[x.cat] + (x.e.dur && cons ? ' · ' + x.e.dur : '') + ' · ' + (eff(x) || '—') : i.note || 'Custom item'} · {iw(i) ? iw(i) + ' lb' : '<1 lb'}</span></td>
      <td style={{ whiteSpace: 'nowrap' }}><span className="stepper"><button data-iq={i.id} data-v="-1" disabled={i.q <= 0} aria-label={'One fewer ' + i.n} onClick={() => act.invQty(i.id, -1)}>−</button><output>{i.q}</output><button data-iq={i.id} data-v="1" aria-label={'One more ' + i.n} onClick={() => act.invQty(i.id, 1)}>+</button></span></td>
      <td>{cons && <button className="btn" style={{ minHeight: 40, padding: '0 14px' }} data-use={i.id} disabled={!can} onClick={() => act.use(i.id)}>{x.cat === 'food' ? 'Eat' : x.cat === 'drink' ? 'Drink' : 'Use'}</button>}
        {tool && (x.e.pack || x.e.note) && <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14 }}><input type="checkbox" data-teq={i.id} checked={teq} onChange={(e) => act.toolEquip(i.id, e.target.checked)} style={{ width: 22, height: 22 }} />Equipped</label>}
        {' '}<button className="tagbtn" data-stash={i.id} onClick={() => act.stash(i.id)}>{sh ? 'Unstash' : 'Stash'}</button>{!i.kit && <> <button className="tagbtn" data-irm={i.id} onClick={() => act.invRemove(i.id)}>Remove</button></>}</td>
    </tr>
  );
}

function AddItem() {
  const cats = Object.keys(ICAT);
  const [sel, setSel] = useState(ITEMS.find((x) => x.cat === cats[0])?.n || '');
  const [q, setQ] = useState('1');
  const [c, setC] = useState({ n: '', q: '1', w: '', note: '' });
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <select id="isel" aria-label="Item to add" style={{ flex: '1 1 220px' }} value={sel} onChange={(e) => setSel(e.target.value)}>{cats.map((k) => <optgroup key={k} label={ICAT[k]}>{ITEMS.filter((x) => x.cat === k).map((x) => <option key={x.n}>{x.n}</option>)}</optgroup>)}</select>
        <input type="number" id="iqty" min="1" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Quantity" style={{ width: 80 }} />
        <button className="btn" id="igo" onClick={() => act.invAdd(sel, parseInt(q, 10) || 1)}>Add</button>
      </div>
      <details style={{ marginTop: 8 }}><summary className="tn" style={{ cursor: 'pointer' }}>Add something not on the list</summary>
        <div className="row2" style={{ marginTop: 8 }}><input type="text" id="cn_n" placeholder="Item name" value={c.n} onChange={(e) => setC({ ...c, n: e.target.value })} /><div style={{ display: 'flex', gap: 8 }}><input type="number" id="cn_q" min="1" value={c.q} onChange={(e) => setC({ ...c, q: e.target.value })} aria-label="Quantity" style={{ width: 80 }} /><input type="number" id="cn_w" min="0" step="0.5" placeholder="Weight lb" aria-label="Weight in lb" value={c.w} onChange={(e) => setC({ ...c, w: e.target.value })} style={{ width: 110 }} /></div></div>
        <input type="text" id="cn_note" placeholder="Note (optional)" style={{ marginTop: 8 }} value={c.note} onChange={(e) => setC({ ...c, note: e.target.value })} />
        <button className="btn" id="cgo" style={{ marginTop: 8 }} onClick={() => { if (act.invCustom({ n: c.n, q: parseInt(c.q, 10) || 1, w: parseFloat(c.w) || 0, note: c.note }) !== false) setC({ n: '', q: '1', w: '', note: '' }); }}>Add custom item</button>
      </details>
    </>
  );
}

export function InvRoom() {
  if (!O()) return <p className="note">Create your character first (step 1).</p>;
  const L = invList(), D = d(), W_ = weightInfo(), enc = encumbrance(D.carry), cur = curHP(), rob = robot();
  const fx = FX(), ad = st.addict || [];
  const pct = Math.min(100, W_.total / Math.max(1, D.carry) * 100);
  const groups = ['chem', 'food', 'drink', 'other', 'tool'].map((c) => [c, L.filter((i) => i.it && i.it.cat === c && (i.q > 0 || !i.kit))] as [string, any[]]).filter(([, r]) => r.length);
  const other = L.filter((i) => !i.it);
  return (
    <>
      <div className="row2">
        <div className="card"><h3>Health &amp; scenes</h3>
          <p className="tn">HP {cur}/{D.hp}{st.rads ? ' · ' + st.rads + ' radiation (lowers max HP)' : ''}. Track HP, radiation and Luck with the +/− at the top of the screen.</p>
          <div className="tools"><PressButton className="btn ghost" id="hpfull" onClick={act.hpFull}>Full heal</PressButton><PressButton className="btn ghost" id="endscene" onClick={act.endScene}>End scene</PressButton><PressButton className="btn ghost" id="luckfull" onClick={act.luckFull}>Refill Luck</PressButton></div>
          <p className="tn">End scene clears effects that last “this scene” or are Brief. Effects lasting until the end of the next scene, and Lasting chems, end when you tap End on them.</p></div>
        <div className="card"><h3>Caps</h3><div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}><span className="stepper"><button data-caps="-1" aria-label="Spend 1 cap" onClick={() => act.caps(-1)}>−</button><output style={{ fontSize: 30 }}>{capsNow()}</output><button data-caps="1" aria-label="Gain 1 cap" onClick={() => act.caps(1)}>+</button></span><NumberField id="capsset" min="0" value={capsNow()} onCommit={act.capsSet} aria-label="Set caps" style={{ width: 100 }} /></div></div>
        <div className="card"><h3>Carry weight</h3><b className="big">{Math.round(W_.total * 10) / 10} / {D.carry} lb</b><div className="prog"><i style={{ width: pct + '%', ...(enc.lvl ? { background: 'var(--bad)' } : {}) }} /></div>
          <p className="tn">Items {W_.items} lb · weapons {W_.weap} lb · armour &amp; clothing {W_.app} lb{W_.stash ? <> · <b>stashed {W_.stash} lb (left behind, not counted)</b></> : null}{paOn() ? ' · powered armour weighs nothing' : ''}. Items under 1 lb count as nothing. Ammo and mod weights aren’t counted.</p>
          {enc.lvl ? <p className="note" style={{ color: 'var(--bad)' }}><b>{enc.txt}</b></p> : <p className="tn">Not encumbered.</p>}</div>
      </div>
      <div className="card" style={{ margin: '12px 0' }}><h3>Active effects</h3>
        {fx.length ? <ul className="items">{fx.map((f) => <li key={f.id}><b>{f.n}</b> <span className="tn">({f.dur || 'until ended'})</span>: {[f.mhp ? '+' + f.mhp + ' max HP' : '', f.dr ? Object.entries(f.dr).map(([k, v]) => '+' + v + ' ' + DRN[k] + ' DR').join(', ') : '', f.cd ? '+' + f.cd + ' CD to attacks' : '', f.mcd ? '+' + f.mcd + ' CD melee' : '', f.carry ? '+' + f.carry + ' lb carry' : '', f.note].filter(Boolean).join(' · ')} <button className="tagbtn" data-endfx={f.id} onClick={() => act.endFx(f.id)}>End</button></li>)}</ul>
          : <p className="tn">None. Chems, food and drinks with lasting effects show here and update your stats, weapons and resistances.</p>}
        {ad.length > 0 && <><p><b style={{ color: 'var(--bad)' }}>Addicted:</b> {ad.map((a, k) => <Fragment key={a}>{k ? ' ' : ''}{a} <button className="tagbtn" data-unadd={a} onClick={() => act.unaddict(a)}>Cured</button></Fragment>)}</p><p className="tn">Addiction effects are in each chem’s description in the core book (p.164–170).</p></>}
        {st.doses && Object.keys(st.doses).length > 0 && <p className="tn">Doses this session: {Object.entries(st.doses).map(([k, v]) => k + ' ×' + v).join(', ')} <button className="tagbtn" id="newsession" onClick={act.newSession}>New session</button></p>}
      </div>
      {invMsg && <p className="note" role="status">{invMsg}</p>}
      <div className="card" id="inventory"><h3>Inventory</h3>
        <p className="tn">{rob ? 'As a robot you can’t eat, drink or take chems, but robot repair kits work on you.' : 'Eating, drinking and chems apply their effects for you: healing, radiation, irradiated food rolls, addiction rolls and stat changes. Only one food item and one drink per scene.'} Tick tools as equipped to apply them (backpacks raise carry weight).</p>
        <div className="scroll"><table className="inv"><tbody>
          {groups.map(([c, r]) => [<tr key={'h' + c}><th colSpan={3}>{ICAT[c]}</th></tr>, ...r.map((i) => <ItemRow key={i.id} i={i} />)])}
          {other.length > 0 && [<tr key="ho"><th colSpan={3}>Other gear</th></tr>, ...other.map((i) => <ItemRow key={i.id} i={i} />)]}
          {!groups.length && !other.length && <tr><td>No items yet.</td></tr>}
        </tbody></table></div>
        <AddItem />
      </div>
    </>
  );
}
