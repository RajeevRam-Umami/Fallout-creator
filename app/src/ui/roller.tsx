// Dice roller: floating button and the 2d20 / combat dice panel.
import { useEffect, useRef } from 'react';
import { st, act, R, rollSum, CDF, robot } from '../engine/core';
import { Gi } from './icons';

export function DiceFab() {
  return <button id="dicefab" type="button" aria-label="Dice roller" title="Dice roller" onClick={act.rollerToggle}><Gi k="d20" cls="gi" /><span>Dice</span></button>;
}

export function Roller() {
  const ref = useRef<HTMLDivElement>(null), wasOpen = useRef(false);
  useEffect(() => {
    if (R.open && !wasOpen.current && ref.current && !ref.current.contains(document.activeElement)) (ref.current.querySelector('#rroll') as HTMLElement)?.focus();
    wasOpen.current = R.open;
  });
  useEffect(() => { const k = (e: KeyboardEvent) => { if (e.key === 'Escape' && R.open) act.rollerClose(); }; document.addEventListener('keydown', k); return () => document.removeEventListener('keydown', k); }, []);
  if (!R.open) return <div id="roller" hidden />;
  const { s, c } = rollSum(), tn = +R.tn || 0, rolled = R.dice.length > 0, fat = R.ctx === 'player' && !robot() ? ((st.surv || {}).f || 0) : 0;
  const pass = rolled && tn ? s >= R.diff : null, ap = pass ? Math.max(0, s - R.diff - fat) : 0;
  const cdT = R.cdd.reduce((a, v) => a + CDF[v][0], 0), cdE = R.cdd.reduce((a, v) => a + CDF[v][1], 0);
  return (
    <div id="roller" ref={ref}>
      <div className="rollpanel" role="dialog" aria-label="Dice roller">
        <div className="rhead"><Gi k="d20" cls="gi big" /><div><b>Dice roller</b>{R.label && <><br /><span className="tn">{R.label}</span></>}</div><button className="tagbtn" id="rclose" aria-label="Close dice roller" onClick={() => { act.rollerClose(); setTimeout(() => document.getElementById('dicefab')?.focus(), 0); }}>Close</button></div>
        <div className="rgrid">
          <label className="f">d20s<span className="stepper"><button data-rn="-1" disabled={R.n <= 1} aria-label="One fewer d20" onClick={() => act.rollerDice(-1)}>−</button><output>{R.n}</output><button data-rn="1" disabled={R.n >= 5} aria-label="One more d20" onClick={() => act.rollerDice(1)}>+</button></span></label>
          <label className="f">Target number<input type="number" id="rtn" min="1" max="20" inputMode="numeric" value={String(R.tn)} placeholder="attr + skill" onChange={(e) => act.rollerSet('tn', e.target.value)} /></label>
          <label className="f">Crit on 1 to<input type="number" id="rcrit" min="1" max="20" inputMode="numeric" value={R.crit} onChange={(e) => act.rollerSet('crit', e.target.value)} /></label>
          <label className="f">Complication on<select id="rcomp" value={R.comp} onChange={(e) => act.rollerSet('comp', e.target.value)}>{[20, 19, 18, 17, 16].map((v) => <option key={v} value={v}>{v === 20 ? '20' : v + '–20'}</option>)}</select></label>
          <label className="f">Difficulty<span className="stepper"><button data-rdf="-1" disabled={R.diff <= 0} aria-label="Lower difficulty" onClick={() => act.rollerDiff(-1)}>−</button><output>{R.diff}</output><button data-rdf="1" disabled={R.diff >= 5} aria-label="Raise difficulty" onClick={() => act.rollerDiff(1)}>+</button></span></label>
        </div>
        <p className="tn">{R.n > 2 ? `Bonus d20s cost ${['', '1', '1+2=3', '1+2+3=6'][R.n - 2]} AP (or give the GM that many AP). ` : ''}Each die at or under the target number is a success; at or under the crit number counts twice.</p>
        <div className="tools"><button className="btn gold" id="rroll" onClick={act.rollerRoll}><Gi k="d20" cls="gi" />Roll {R.n}d20</button>{rolled && <button className="btn ghost" id="rreroll" disabled={!R.sel.length} onClick={act.rollerReroll}>Re-roll {R.sel.length || ''} selected</button>}</div>
        {rolled && <>
          <div className="dice">{R.dice.map((v, i) => { const cls = tn && v <= Math.min(R.crit, tn) ? 'crit' : tn && v <= tn ? 'succ' : ''; return <button key={i} className={'die ' + cls + (v >= R.comp ? ' comp' : '') + (R.sel.includes(i) ? ' sel' : '')} data-rsel={i} aria-pressed={R.sel.includes(i)} aria-label={'d20 showing ' + v} onClick={() => act.rollerSelect(i)}>{v}</button>; })}</div>
          <p className="rsum" role="status">{tn ? <><b>{s} success{s === 1 ? '' : 'es'}</b>{c ? <> · <b className="bad">{c} complication{c > 1 ? 's' : ''}</b></> : null} · {pass ? <><b className="good">Passed</b> (difficulty {R.diff}){ap ? <> · <b>{ap} AP</b>{fat ? ` (−${fat} fatigue)` : ''}</> : null}</> : <><b className="bad">Failed</b> (difficulty {R.diff})</>}</> : 'Enter a target number to count successes.'}</p>
          <p className="tn">Tap dice to pick them, then re-roll (a Luck point, a perk or an AP spend).</p>
          {ap > 0 && <div className="tools"><button className="tagbtn" data-rap="party" onClick={() => act.rollerSaveAP('party')}>Save {ap} AP to the party pool</button>{R.ctx === 'gm' && <button className="tagbtn" data-rap="gm" onClick={() => act.rollerSaveAP('gm')}>Add {ap} AP to the GM pool</button>}</div>}
        </>}
        <h4 className="rh4">Damage (combat dice)</h4>
        <div className="tools"><label className="f" style={{ margin: 0 }}>CD<input type="number" id="rcd" min="1" max="30" inputMode="numeric" value={R.cd || ''} onChange={(e) => act.rollerSet('cd', e.target.value)} style={{ width: 80 }} /></label><button className="btn" id="rcdroll" onClick={act.rollerDamage}>Roll damage</button>{R.cdd.length > 0 && <button className="tagbtn" id="rcdmore" onClick={act.rollerMoreDamage}>+1 CD</button>}</div>
        {R.cdd.length > 0 && <><div className="dice">{R.cdd.map((v, i) => <span key={i} className={'die cd ' + (CDF[v][1] ? 'eff' : '')}>{CDF[v][0] || '·'}{CDF[v][1] ? <small>E</small> : null}</span>)}</div>
          <p className="rsum"><b>{cdT} damage</b> · <b>{cdE} Effect{cdE === 1 ? '' : 's'}</b></p><p className="tn">Faces: 1 → 1, 2 → 2, 3–4 → 0, 5–6 → 1 + an Effect (triggers weapon effects like Piercing or Vicious).</p></>}
      </div>
    </div>
  );
}
