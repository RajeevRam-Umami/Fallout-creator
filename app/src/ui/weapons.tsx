// Play → Weapons: weapon cards (to hit, damage, mods, ammo, gun bash) and the ammo table.
import { useEffect, useState } from 'react';
import { st, act, O, wsync, winv, wcalc, W, RW, VAR, WM, MODS, QD, WERR, perkRank, ammoCount, ammoTypes, ammoStart, modSum, wmsg, tipQ, val, rank, uiReq } from '../engine/core';
import { Gi, Pill, Words } from './icons';
import { ErrIcons, ErrNotes, NumberField } from './common';

const qKey = (x: string) => (/^Piercing/.test(x) ? 'Piercing' : x);

function WeaponCard({ i }: { i: any }) {
  const c = wcalc(i), on = !!st.weq[i.id], wm = WM[i.n], mods = st.wmods[i.id] || {}, nm = Object.values(mods).filter(Boolean).length;
  const perkNeed = c.perks.flatMap((p) => p.split(', ')).filter((p) => { const m = p.match(/^(.*) (\d)$/); return m && perkRank(m[1]) < +m[2]; });
  const fav = !!(st.fav || {})[i.id], stashed = !!(st.stash || {})[i.id];
  const errs = (WERR[i.n] || []).concat(i.label === 'Skirmisher Pipe Rifle' ? ['skirm'] : []);
  const manual = !!st.ammoManual;
  let ammoUI = null;
  if (c.ammo && c.ranged) {
    const left = ammoCount(c.ammo), ext = Math.min(+(st.wext || {})[i.id] || 0, +c.fr || 0), per = c.gat ? 10 : c.shots, cost = per * (1 + ext), thrown = ['Throwing', 'Explosives'].includes(c.sk);
    ammoUI = <>
      <div className="ammo"><span><b>{c.ammo}</b>: {left} left{c.gat ? ' (10 per burst)' : c.shots > 1 ? ' (' + c.shots + ' per attack)' : ''}</span>
        {!thrown && +c.fr > 0 && <span className="stepper"><button data-wx={i.id} data-v="-1" disabled={ext <= 0} aria-label="Fewer extra shots" onClick={() => act.extraShots(i.id, -1)}>−</button><span className="tn">+{ext} extra = <b>{c.total + ext * (c.gat ? 2 : 1)} CD</b></span><button data-wx={i.id} data-v="1" disabled={ext >= +c.fr} aria-label="More extra shots" onClick={() => act.extraShots(i.id, 1)}>+</button></span>}
        {!manual && <button className="btn" style={{ minHeight: 40 }} data-fire={i.id} disabled={left < cost} onClick={() => act.fire(i.id)}>{thrown ? 'Throw' : 'Fire'} (uses {cost})</button>}
      </div>
      {wmsg[i.id] && <p className="tn" role="status">{wmsg[i.id]}</p>}
    </>;
  }
  const b = c.bash;
  const explained = [...new Set([...c.effs, ...c.q])].filter((x) => QD[qKey(x)]);
  return (
    <div className={'wcard ' + (on ? 'on' : '') + (stashed ? ' stashed' : '')}>
      <div className="wact">
        <button className={'favbtn' + (fav ? ' on' : '')} data-wfav={i.id} aria-pressed={fav} aria-label={(fav ? 'Remove from' : 'Add to') + ' favourites'} title="Favourite" onClick={() => act.fav(i.id)}>{fav ? '★' : '☆'}</button>
        <button className="tagbtn" data-wroll={i.id} onClick={() => act.rollWeapon(i.id)}><Gi k="d20" cls="gi" />Roll</button>
      </div>
      <label className="wtop"><input type="checkbox" data-weq={i.id} checked={on} onChange={(e) => act.weaponEquip(i.id, e.target.checked)} /><span><b>{c.name}</b>{stashed && <> <Pill text="stashed" /></>}<ErrIcons ks={errs} id={i.id} /> <span className="pill">{c.sk}</span>{on && <Pill text="equipped" className="gold" />}</span></label>
      <ErrNotes ks={errs} id={i.id} />
      <div className="wrow">
        <div><span className="tn">To hit</span><b className="big">TN {c.tn}</b><span className="tn">{c.a} {c.av} + {c.sk} {c.r}{c.tag ? ' · tagged' : ''}</span><span className="tn">Crit on {c.crit === 1 ? '1' : '1–' + c.crit} · complication on {c.comp === 20 ? '20' : c.comp + '–20'}</span></div>
        <div><span className="tn">Damage</span><b className="big">{c.total} CD</b><span className="tn">{c.parts.map(([v, w]) => (w === 'base' ? '' : (v < 0 ? '' : '+')) + v + (w === 'base' ? ' base' : ' ' + w)).join(' ')}</span><span className="tn"><Words text={c.ty} />{c.fr !== '' ? ' · Fire Rate ' + c.fr : ''}{c.rg ? ' · range ' + c.rg : ''}</span></div>
      </div>
      <div>{c.effs.map((e) => <Pill key={'e' + e} text={e} className="gold" title={tipQ(e)} />)}{c.q.map((x) => <Pill key={'q' + x} text={x} title={tipQ(x)} />)}</div>
      {ammoUI}
      {b && <div className="bash"><b>{b.n}</b> <span className="tn">(Melee Weapons)</span> · TN <b>{b.tn}</b> · <b>{b.dmg} CD</b> <span className="tn">{b.parts}</span> {b.eff.map((e) => <Pill key={e} text={e} className="gold" title={tipQ(e)} />)} <span className="tn">· STR {val('STR')} + Melee {rank('Melee Weapons')}{b.comp < 20 ? ' · complication on 19–20' : ''}</span></div>}
      {wm && <details className="mods" open={st.wopen === i.id} data-wo={i.id} onToggle={(e) => act.weaponOpen(i.id, (e.target as HTMLDetailsElement).open)}><summary>Mods ({nm} fitted)</summary>
        {Object.entries(wm[1] as Record<string, string[]>).map(([sl, list]) => <div key={sl}>
          <label className="f" style={{ marginTop: 6 }}>{sl}</label>
          <select data-wmod={i.id} data-slot={sl} value={mods[sl] || ''} onChange={(e) => act.weaponMod(i.id, sl, e.target.value)}>
            <option value="">— none —</option>
            {list.filter((m) => MODS[wm[0] + ':' + m]).map((m) => { const M = MODS[wm[0] + ':' + m]; return <option key={m} value={m}>{m} — {modSum(M.e)}{M.k ? ' · needs ' + M.k + ' to fit' : ''}</option>; })}
          </select></div>)}
        {i.n === 'Pipe Bolt-Action' && <p className="tn">A pipe bolt-action can’t have both a grip and a stock.</p>}
        {i.n === 'Laser Musket' && <p className="tn">The muzzle slot needs a bracketed barrel.</p>}
        {perkNeed.length > 0 && <p className="tn">To fit these mods yourself you’d need {[...new Set(perkNeed)].join(', ')}. Finding or buying a weapon that already has them is fine.</p>}
      </details>}
      {c.gained.length > 0 && <p className="tn">From your perks: {c.gained.join(', ')}</p>}
      {explained.length > 0 && <details className="tn"><summary>What these mean</summary><ul>{explained.map((x) => <li key={x}><b>{x}</b>: {QD[qKey(x)]}</li>)}</ul></details>}
      {c.sit.length > 0 && <p className="tn"><b>Situational:</b> {c.sit.join(' · ')}</p>}
      {(c.note || i.vnote) && <p className="tn">{[i.vnote, c.note].filter(Boolean).join(' ')}</p>}
      {!on && <><button className="tagbtn" data-stash={i.id} onClick={() => act.stash(i.id)}>{stashed ? 'Take from stash' : 'Stash'}</button> </>}{!i.kit && <button className="tagbtn" data-wrm={i.id} onClick={() => act.weaponRemove(i.id)}>Remove</button>}
    </div>
  );
}

function AddWeapon() {
  const groups = ['Small Guns', 'Energy Weapons', 'Big Guns', 'Melee Weapons', 'Unarmed', 'Throwing', 'Explosives'].map((g) => [g, Object.keys(W).filter((n) => W[n][0] === g && !RW[n] && n !== 'Unarmed Strike' && !VAR[n])] as [string, string[]]);
  const [sel, setSel] = useState(groups[0][1][0]);
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
      <select id="wsel" aria-label="Weapon to add" style={{ flex: '1 1 240px' }} value={sel} onChange={(e) => setSel(e.target.value)}>{groups.map(([g, l]) => <optgroup key={g} label={g}>{l.map((n) => <option key={n}>{n}</option>)}</optgroup>)}</select>
      <button className="btn" id="wgo" onClick={() => act.weaponAdd(sel)}>Add weapon</button>
    </div>
  );
}

function ResetAmmo() {
  const [state, setState] = useState<'' | 'done' | 'same'>('');
  useEffect(() => { if (!state) return; const t = setTimeout(() => setState(''), 1400); return () => clearTimeout(t); }, [state]);
  return <button className={'btn ghost' + (state ? ' pressed' : '')} id="amreset" onClick={() => setState(act.ammoReset() ? 'done' : 'same')}>{state === 'done' ? 'Ammo reset ✓' : state === 'same' ? 'Already at starting ammo ✓' : 'Reset to starting ammo'}</button>;
}

export function WeaponRoom() {
  useEffect(() => { if (uiReq.focus === 'weapons') document.getElementById('weapons')?.scrollIntoView({ block: 'start' }); }, [uiReq.seq]);
  if (!O()) return null;
  wsync();
  const I = winv(), manual = !!st.ammoManual, types = ammoTypes(), un = ammoStart().un;
  const sorted = I.slice().sort((a, b) => +!!(st.fav || {})[b.id] - +!!(st.fav || {})[a.id]);
  return (
    <>
      <div className="card" style={{ margin: '12px 0' }} id="weapons"><h3>Weapons</h3>
        <p className="tn">Tick the weapons you carry ready to use. To hit is the target number for 2d20: each die at or under it is a success, and you usually need as many successes as the target’s Defense (1 or 2), plus 1 for each range step away from the weapon’s ideal range. Damage already includes your Strength, traits, perks and mods. Any gun can also be swung as a club — that’s the gun bash line.</p>
        <div className="wlist">{sorted.map((i) => <WeaponCard key={i.id} i={i} />)}</div>
        <AddWeapon />
      </div>
      <div className="card" style={{ margin: '12px 0' }} id="ammo"><h3>Ammo <span className={'pill ' + (manual ? '' : 'gold')} style={{ verticalAlign: 'middle' }}>{manual ? 'Manual tracking' : 'Auto-tracking on'}</span></h3>
        <p className="tn">Each attack uses 1 shot; you can spend extra shots, up to the Fire Rate, for +1 CD each. Thrown weapons and grenades use up the item.</p>
        <label className="switch"><input type="checkbox" role="switch" id="amauto" checked={!manual} aria-checked={!manual} onChange={(e) => act.ammoAuto(e.target.checked)} /><span className="track" aria-hidden="true" /><span><b>Track ammo automatically: {manual ? 'Off' : 'On'}</b><br /><span className="tn">{manual ? 'Fire buttons are hidden. Change counts yourself below.' : 'Fire buttons take shots off your counts.'}</span></span></label>
        {st.lastShot && !manual && <p className="note">Last shot: {st.lastShot.name} used {st.lastShot.cost} {st.lastShot.t}. <button className="tagbtn" id="amundo" onClick={act.ammoUndo}>Undo</button></p>}
        <div className="scroll"><table><tbody><tr><th>Type</th><th>Count</th><th></th></tr>
          {types.length ? types.map((t) => <tr key={t} className={(st.amFlash || []).includes(t) ? 'rowflash' : undefined}><td>{t}{un[t] && <> <span className="tn">(dice not rolled yet)</span></>}</td><td><NumberField min="0" inputMode="numeric" data-amset={t} value={ammoCount(t)} onCommit={(n) => act.ammoSet(t, n)} style={{ width: 90 }} /></td><td style={{ whiteSpace: 'nowrap' }}><button className="tagbtn" data-amd={t} data-v="-1" onClick={() => act.ammoAdd(t, -1)}>−1</button> <button className="tagbtn" data-amd={t} data-v="1" onClick={() => act.ammoAdd(t, 1)}>+1</button></td></tr>)
            : <tr><td colSpan={3}>No ammo yet.</td></tr>}
        </tbody></table></div>
        <div className="tools" style={{ marginTop: 8 }}><ResetAmmo /></div>
      </div>
    </>
  );
}
