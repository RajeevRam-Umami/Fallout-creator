// Play → Level up: XP, and a step-by-step level up (health, skill, perk, finish).
import { useState } from 'react';
import { st, act, level, xpFor, noDraft, luDone, lvText, perkMiss, perkRank, smax, amax, isTag, rank, val, d, SK, SP, ATTR, PERKS, statusMsg, pdfFallback } from '../engine/core';
import { PERR } from '../data/errata';
import { Pill } from './icons';
import { ErrIcon, ErrNote, NumberField } from './common';

export function PdfStatus({ id }: { id: string }) {
  return <span id={id} role="status">{pdfFallback ? <>Downloads aren’t available on this shared link. <a href={pdfFallback} target="_blank" rel="noopener">Try opening the PDF</a>. If that doesn’t work, ask for the standalone HTML version of this creator, which can download the sheet.</> : statusMsg}</span>;
}

function XpCards() {
  const L = level(), need = xpFor(L + 1), prev = xpFor(L), pct = Math.max(0, Math.min(100, (st.xp - prev) / (need - prev) * 100));
  const [add, setAdd] = useState('');
  return (
    <div className="row2">
      <div className="card"><span className="tn">Current level</span><div className="lvbig">{L}</div>
        <div className="prog"><i style={{ width: pct + '%' }} /></div><span className="tn"><b>{st.xp}</b> XP · level {L + 1} at <b>{need}</b> XP</span></div>
      <div className="card"><label className="f" htmlFor="xpadd">Add XP from your last session</label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}><input type="number" id="xpadd" min="0" inputMode="numeric" placeholder="e.g. 150" value={add} onChange={(e) => setAdd(e.target.value)} /><button className="btn" id="xpgo" onClick={() => { act.xpAdd(parseInt(add, 10) || 0); setAdd(''); }}>Add XP</button></div>
        <label className="f" htmlFor="xpv" style={{ marginTop: 10 }}>Or set total XP</label><NumberField id="xpv" min="0" value={st.xp} onCommit={act.xpSet} /></div>
    </div>
  );
}

function PerkStep({ L }: { L: number }) {
  const lu = st.lu, showAll = !!st.luall, q = (st.luq || '').toLowerCase();
  const list = PERKS.map((p) => ({ p, m: perkMiss(p, L + 1, perkRank(p[0]) - (lu.perk === p[0] ? 1 : 0)) })).filter(({ p, m }) => lu.perk ? lu.perk === p[0] : (showAll || !m.length) && (!q || (p[0] + p[3]).toLowerCase().includes(q)));
  return (
    <>
      <p>{lu.perk ? 'Tap the perk again to pick a different one.' : 'Choose one perk. Perks you already have can be taken again for their next rank, once you reach the level shown.'}</p>
      <div className="tools" hidden={!!lu.perk}>
        <input type="text" id="luq" value={st.luq || ''} placeholder="Search perks…" style={{ maxWidth: 240 }} aria-label="Search perks" onChange={(e) => act.luFilter(e.target.value, showAll)} />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}><input type="checkbox" id="luall" checked={showAll} onChange={(e) => act.luFilter(st.luq || '', e.target.checked)} style={{ width: 22, height: 22 }} /> Show locked</label>
      </div>
      <div className="grid">{list.length ? list.map(({ p, m }) => {
        const own = perkRank(p[0]) - (lu.perk === p[0] ? 1 : 0), on = lu.perk === p[0];
        return <button key={p[0]} className={'card perk ' + (on ? 'on' : '') + ' ' + (m.length && !on ? 'locked' : '')} data-lpk={p[0]} aria-disabled={m.length && !on ? 'true' : undefined} onClick={() => act.luPerk(p[0])}>
          <h3>{p[0]}{own ? <> <Pill className="gold" text={'rank ' + (own + 1)} /></> : null}{PERR[p[0]] && <ErrIcon k={PERR[p[0]]} id="l" />}</h3><span>{p[3]}</span>{PERR[p[0]] && <ErrNote k={PERR[p[0]]} id="l" />}{m.length > 0 && <span className="pill red">Missing: {m.join(', ')}</span>}
        </button>;
      }) : <p>No perks match.</p>}</div>
      {lu.perk === 'Intense Training' && <div className="note"><b>Intense Training:</b> pick an attribute to raise by 1.<div className="pickgrid">{SP.map((k) => { const v = noDraft(() => val(k)); return <button key={k} data-lit={k} className={lu.it === k ? 'on' : undefined} disabled={v >= amax(k)} onClick={() => act.luAttr(k)}><b>{ATTR[k][0]}</b><small>{v} → {v + 1}</small></button>; })}</div></div>}
      {lu.perk === 'Skilled' && <div className="note"><b>Skilled:</b> +1 to two skills, or tap one skill twice for +2. ({lu.sk2.length}/2) <button className="tagbtn" data-lu="sk2clear" onClick={() => act.lu('sk2clear')}>Clear</button><div className="pickgrid">{SK.map(([s]) => { const r = rank(s), n = lu.sk2.filter((x) => x === s).length; return <button key={s} data-ls2={s} className={n ? 'on' : undefined} disabled={(r >= smax() || lu.sk2.length >= 2) && !n} onClick={() => act.luSkilled(s)}><b>{s}</b><small>rank {r}{n ? ` (+${n})` : ''}</small></button>; })}</div></div>}
      {lu.perk === 'Tag!' && <div className="note"><b>Tag!:</b> pick a new tag skill (+2 ranks, max {smax()}).<div className="pickgrid">{SK.filter(([s]) => noDraft(() => !isTag(s))).map(([s]) => { const r = noDraft(() => rank(s)); return <button key={s} data-ltg={s} className={lu.tagp === s ? 'on' : undefined} onClick={() => act.luTag(s)}><b>{s}</b><small>rank {r} → {Math.min(smax(), r + 2)}</small></button>; })}</div></div>}
      <div className="tools"><button className="btn gold" data-lu="next" disabled={!(lu.perk && luDone(lu))} onClick={() => act.lu('next')}>Confirm {lu.perk || 'perk'}</button><SkipBtn /></div>
    </>
  );
}
const SkipBtn = () => <button className="btn ghost" data-lu="skip" onClick={() => act.lu('skip')}>Skip — I’ll update it myself</button>;

export function LevelUp() {
  if (!st.origin) return <div id="lvl"><p className="note">Create your character first (step 1).</p></div>;
  const L = level(), need = xpFor(L + 1), lu = st.lu;
  if (!lu) {
    const ready = st.xp >= need;
    return (
      <div id="lvl"><XpCards />
        <div className="tools"><button className="btn gold" id="lvgo" disabled={!ready} onClick={act.lvStart}>Level up to {L + 1}</button><button className="btn ghost" id="lvms" onClick={act.lvStart}>GM awarded a level (milestone)</button>{!ready && <span className="tn">{need - st.xp} XP to go</span>}</div>
        {st.lv.length > 0 && <div className="card"><h3>Level history</h3><ul>{st.lv.map((e, k) => <li key={k}><b>Level {e.to}:</b> {lvText(e)}</li>)}</ul><button className="btn ghost" id="lvundo" style={{ marginTop: 8 }} onClick={act.lvUndo}>Undo level {L}</button></div>}
        {st.justLevelled && <div className="note"><b>Level {L} done.</b> <button className="btn gold" id="pdf2" style={{ marginLeft: 6 }} onClick={act.pdf}>Download updated PDF</button> <PdfStatus id="status2" /></div>}
      </div>
    );
  }
  const names = ['Health', 'Skill', 'Perk', 'Finish'];
  return (
    <div id="lvl"><XpCards />
      <div className="card" style={{ borderColor: 'var(--gold)' }}><h3>Levelling up to {L + 1}</h3>
        <div className="dots">{names.map((n, i) => <span key={n} className={i === lu.i ? 'on' : i < lu.i ? 'ok' : undefined}>{i + 1}. {n}</span>)}</div>
        {lu.i === 0 && (() => { const hp = noDraft(() => d().hp); return <><p>Your maximum health goes up by 1: <b>{hp} → {hp + 1}</b>.</p><div className="tools"><button className="btn gold" data-lu="hp" onClick={() => act.lu('hp')}>Add +1 max HP</button><SkipBtn /></div></>; })()}
        {lu.i === 1 && <>
          <p>Pick one skill to raise by 1 rank (max {smax()}). Your tag skills are marked ★ — they also widen your double-success range.</p>
          <div className="pickgrid">{SK.map(([s, a]) => { const r0 = noDraft(() => rank(s)), tn = val(a) + r0; return <button key={s} data-lsk={s} className={lu.skill === s ? 'on' : undefined} disabled={r0 >= smax()} onClick={() => act.luSkill(s)}>{isTag(s) ? '★ ' : ''}<b>{s}</b><small>rank {r0} → {Math.min(smax(), r0 + 1)} · TN {tn} → {tn + 1}</small></button>; })}</div>
          <div className="tools"><button className="btn gold" data-lu="next" disabled={!lu.skill} onClick={() => act.lu('next')}>Confirm {lu.skill || 'skill'}</button><SkipBtn /></div>
        </>}
        {lu.i === 2 && <PerkStep L={L} />}
        {lu.i === 3 && <>
          <p>Here’s what changes. The stats bar at the top already shows your new numbers.</p><ul>{lvText(lu).split('; ').map((x, k) => <li key={k}>{x}</li>)}</ul>
          {lu.skipped.length > 0 && <div className="note"><b>You skipped:</b> {lu.skipped.join(', ')}. Update {lu.skipped.length > 1 ? 'these' : 'this'} on your sheet by hand — and remember a re-export won’t include {lu.skipped.length > 1 ? 'them' : 'it'}.</div>}
          <div className="tools"><button className="btn gold" data-lu="finish" onClick={() => act.lu('finish')}>Finish level up</button></div>
        </>}
        <div className="tools" style={{ marginTop: 6 }}>{lu.i > 0 && <button className="btn ghost" data-lu="back" onClick={() => act.lu('back')}>Back</button>}<button className="btn ghost" data-lu="cancel" onClick={() => act.lu('cancel')}>Cancel level up</button></div>
      </div>
    </div>
  );
}
