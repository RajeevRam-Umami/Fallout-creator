// GM → Combat: encounter tracker with enemy cards (HP, hits with hit locations, body map, attacks, loot).
import { Fragment, useState } from 'react';
import { st, act, encList, foeOf, FOES, FOECAT, DRT, canGive, targetName, critRange, atkSkill, locTable, foeKind, drMap, drVal, critThr, SPL } from '../engine/core';
import { Gi, Words, Tn, LocIco, locByName } from './icons';
import { ApBar } from './status';
import { ConfirmButton } from './common';
import { BodyMap, InjList, CondChips, DrKey } from './body';
import { Ic } from './icons';

function FoeStats({ f }: { f: any }) {
  if (f.bm) {
    const L = ['Body', 'Mind', 'Melee', 'Guns', 'Other'];
    return <><div className="bmrow">{L.map((l, i) => { const v = f.bm[i], n = +v; return <div key={l}><span className="tn">{l}</span><b>{v == null ? '—' : v}</b>{i < 2 || v == null || isNaN(n) ? null : <span className="crit">crit {i < 4 ? critRange(n) : '1'}</span>}</div>; })}</div>
      <p className="tn">Target number = Body or Mind + the skill. Melee and Guns count as tagged, so any d20 at or under the skill is a crit; Other crits on a 1 only.</p></>;
  }
  if (f.sp) return <><div className="bmrow sp">{SPL.map((l, i) => <div key={l}><span className="tn">{l}</span><b>{String(f.sp[i])}</b></div>)}</div><SkillBlock f={f} /><p className="tn">Target number = attribute + skill. Tagged skills crit on any d20 at or under the rank; other skills crit on a 1 only.</p></>;
  return null;
}

function SkillBlock({ f }: { f: any }) {
  const E = Object.entries(f.sk || {}).sort((a: any, b: any) => b[1][0] - a[1][0] || a[0].localeCompare(b[0])) as [string, [number, boolean]][];
  const T = E.filter((x) => x[1][1]), O = E.filter((x) => !x[1][1]);
  return (
    <div className="sklist">
      {T.length > 0 && <div className="skt"><span className="tn">Tagged skills</span>{T.map(([k, [r]]) => <span key={k} className="skc"><b>{k}</b> {r}<span className="crit">crit {critRange(+r)}</span></span>)}</div>}
      {O.length > 0 && <p className="tn sko"><span>Other skills (crit on a 1):</span> {O.map(([k, [r]]) => k + ' ' + r).join(' · ')}</p>}
    </div>
  );
}

function FoeBody({ f, e }: { f: any; e: any }) {
  const kind = foeKind(f), T = locTable(f), pm: any = drMap(f.dr[3]), pv = !!pm && new Set(Object.values(pm)).size > 1, ty = pv ? [0, 1, 2, 3] : [0, 1, 2];
  const dr = T.map((l) => ty.map((ti) => { const v = drVal(f, ti, l[2]); return v.imm ? 'Imm' : v.n; }));
  const pz = /Imm/i.test(f.dr[3]) ? 'Imm' : pm ? pm.torso : f.dr[3];
  const cond = e.cond || [];
  return (
    <div className="fbody">
      <div className="ghead"><b>Body</b>{!pv && <span className="drv k-poison pdr" title={'Poison DR ' + String(pz)}><Ic k="poison" className="dri" /><span className="sr">Poison DR </span>{String(pz)}</span>}</div>
      <p className="tn">Damage resistance at each location: {[['physical', 'physical'], ['energy', 'energy'], ['radiation', 'radiation'], ['poison', 'poison']].slice(0, pv ? 4 : 3).map(([k, n], i) => <Fragment key={k}>{i ? ' ' : ''}<DrKey k={k} n={n} /></Fragment>)}{!pv && <>; <DrKey k="poison" n="poison" /> covers the whole body</>}. Tap a part to mark an injury; a hit doing {critThr(f)}+ damage injures it automatically.</p>
      <BodyMap kind={kind} dr={dr} inj={e.inj} last={e.last} data={{ 'data-finj': e.id, 'data-floc': '*' }} onTap={(k) => act.foeInjury(e.id, k)} />
      <InjList kind={kind} inj={e.inj} />
      <details open={cond.length > 0 || undefined}><summary className="tn">Conditions{cond.length ? ' (' + cond.length + ')' : ''}</summary><CondChips list={cond} data={{ 'data-fcond': e.id, 'data-c': '*' }} onTap={(k) => act.foeCondition(e.id, k)} /></details>
    </div>
  );
}

/** hit log: the hit location's icon, then the text with damage-type icons */
function FoeLog({ f, log }: { f: any; log: string }) {
  const m = log.match(/^(?:Location d20 \d+: |Aimed at )([^.]+)\./), one = m && locByName(m[1], foeKind(f));
  return <p className="tn" role="status">{one && <LocIco kind={one.kind} k={one.key} cls="big" />}<Words text={log} /></p>;
}

function FoeCard({ e }: { e: any }) {
  const f = foeOf(e), pct = Math.max(0, e.hp / Math.max(1, e.max) * 100), dead = e.hp <= 0;
  const [dmg, setDmg] = useState(''), [ti, setTi] = useState(String(+st.encT || 0)), [loc, setLoc] = useState('');
  const hit = () => { const v = parseInt(dmg, 10); act.foeHit(e.id, isNaN(v) ? -1 : v, +ti, loc === '' ? null : +loc); setDmg(''); setLoc(''); };
  return (
    <div className={'card foe ' + (dead ? 'dead' : '')} id={'f-' + e.id}>
      <div className="ghead"><h3>{e.label}</h3><span className="pill">{f.custom ? 'Custom' : 'L' + f.lv}</span>{dead && <span className="pill red">Defeated</span>}<button className="tagbtn" data-frm={e.id} aria-label={'Remove ' + e.label} onClick={() => act.foeRemove(e.id)}>Remove</button></div>
      <p className="tn">{f.t || ''}{f.xp ? ' · ' + f.xp + ' XP' : ''}{f.p ? ' · p.' + f.p : ''}</p>
      <div className="hpbar"><i style={{ width: pct + '%' }} /></div>
      <div className="foehp">
        <span className="stepper"><button data-fhp={e.id} data-v="-1" aria-label="Lose 1 HP" onClick={() => act.foeHP(e.id, -1)}>−</button><output>{e.hp}<small>/{e.max}</small></output><button data-fhp={e.id} data-v="1" aria-label="Heal 1 HP" onClick={() => act.foeHP(e.id, 1)}>+</button></span>
        <span className="dmgrow">
          <input type="number" min="0" inputMode="numeric" id={'fd-' + e.id} placeholder="Dmg" aria-label="Damage rolled" value={dmg} onChange={(x) => setDmg(x.target.value)} onKeyDown={(x) => { if (x.key === 'Enter') hit(); }} />
          <select id={'ft-' + e.id} aria-label="Damage type" value={ti} onChange={(x) => setTi(x.target.value)}>{DRT.map((t, i) => <option key={t} value={i}>{t}</option>)}</select>
          <select id={'fl-' + e.id} aria-label="Hit location" value={loc} onChange={(x) => setLoc(x.target.value)}><option value="">Roll location</option>{locTable(f).map((l, i) => <option key={i} value={i}>Aimed: {l[1]}</option>)}</select>
          <button className="btn" data-fhit={e.id} onClick={hit}>Hit</button>
        </span>
      </div>
      {e.log && <FoeLog f={f} log={e.log} />}
      <FoeStats f={f} />
      <div className="fstats"><div><Tn t="Initiative" /><b>{f.i}</b></div><div><Tn t="Defense" /><b>{String(f.df)}</b></div></div>
      {f.hpn && <p className="tn">HP note: {f.hpn}</p>}
      <FoeBody f={f} e={e} />
      <ul className="items atk">{(f.a || []).map((a, ai) => { const k = atkSkill(f, a); return (
        <li key={ai}><span><Words text={a} /></span>{k && <span className={'atkcrit' + (k.tag ? ' tag' : '')}>{k.sk} {k.r}{k.tag ? ' · tag' : ''} · <b>crit {k.crit}</b></span>}
          <button className="tagbtn aroll" data-aroll={e.id + '|' + ai} aria-label={'Roll ' + String(a).split(':')[0]} onClick={() => act.rollAttack(e.id, ai)}><Gi k="d20" cls="gi" />Roll</button></li>); })}</ul>
      {f.x && <p className="tn">{f.x}</p>}
      {f.s && f.s !== 'None' && <details><summary className="tn">Special abilities</summary><p className="tn">{f.s}</p></details>}
      <div className="lootbox"><div className="ghead"><b>On the body</b><button className="tagbtn" data-froll={e.id} onClick={() => act.foeLoot(e.id)}>{e.loot ? 'Re-roll loot' : 'Roll loot'}</button></div>
        {e.loot ? <>
          <ul className="items loot">{e.loot.map((x, k) => x.kind === 'note' ? <li key={k} className="tn">{x.t}</li> :
            <li key={k} className={x.got ? 'got' : undefined}><span><b>{x.t}</b>{x.q > 1 && x.kind === 'item' ? ' ×' + x.q : ''}{x.note && <> <span className="tn">({x.note})</span></>}</span>
              {canGive() && <button className="tagbtn" data-loot={e.id} data-lk={x.k} disabled={!!x.got} onClick={() => act.foeGive(e.id, x.k)}>{x.got ? 'Taken ✓' : 'Give to ' + targetName()}</button>}</li>)}</ul>
          {e.lmsg && <p className="tn">{e.lmsg}</p>}
        </> : <p className="tn">{f.inv || 'Nothing listed.'}</p>}
      </div>
    </div>
  );
}

function AddFoe() {
  const first = st.encFsel && FOES.some((f) => f.n === st.encFsel) ? st.encFsel : FOES.filter((f) => f.c === FOECAT[0]).sort((a, b) => a.lv - b.lv)[0].n;
  const [sel, setSel] = useState(first), [n, setN] = useState('1');
  const blankC = { n: '', hp: '', i: '', d: '', bm: ['', '', '', '', ''], dr: ['', '', '', ''], a: '', inv: '' };
  const [c, setC] = useState(blankC);
  const num = (v: string) => (v === '' ? null : +v);
  return (
    <>
      <div className="addfoe"><select id="fsel" aria-label="Enemy" value={sel} onChange={(e) => setSel(e.target.value)}>{FOECAT.map((cat) => <optgroup key={cat} label={cat}>{FOES.filter((f) => f.c === cat).sort((a, b) => a.lv - b.lv).map((f) => <option key={f.n} value={f.n}>{f.n} (L{f.lv}, {f.hp} HP)</option>)}</optgroup>)}</select>
        <input type="number" id="fcount" min="1" max="12" value={n} onChange={(e) => setN(e.target.value)} aria-label="How many" style={{ width: 70 }} /><button className="btn gold" id="fadd" onClick={() => { act.foeAdd(sel, parseInt(n, 10) || 1); setN('1'); }}>Add</button></div>
      <details style={{ marginTop: 6 }}><summary className="tn" style={{ cursor: 'pointer' }}>Add a custom enemy</summary>
        <div className="row2" style={{ marginTop: 8 }}><input type="text" id="cf_n" placeholder="Name" value={c.n} onChange={(e) => setC({ ...c, n: e.target.value })} />
          <div style={{ display: 'flex', gap: 6 }}><input type="number" id="cf_hp" min="1" placeholder="HP" aria-label="HP" value={c.hp} onChange={(e) => setC({ ...c, hp: e.target.value })} /><input type="number" id="cf_i" min="0" placeholder="Init" aria-label="Initiative" value={c.i} onChange={(e) => setC({ ...c, i: e.target.value })} /><input type="number" id="cf_d" min="0" placeholder="Def" aria-label="Defense" value={c.d} onChange={(e) => setC({ ...c, d: e.target.value })} /></div></div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{['Body', 'Mind', 'Melee', 'Guns', 'Other'].map((t, i) => <input key={t} type="number" min="0" id={'cf_bm' + i} placeholder={t} aria-label={t} value={c.bm[i]} onChange={(e) => { const bm = c.bm.slice(); bm[i] = e.target.value; setC({ ...c, bm }); }} />)}</div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>{DRT.map((t, i) => <input key={t} type="text" id={'cf_dr' + i} placeholder={t + ' DR'} aria-label={t + ' DR'} value={c.dr[i]} onChange={(e) => { const dr = c.dr.slice(); dr[i] = e.target.value; setC({ ...c, dr }); }} />)}</div>
        <textarea id="cf_a" placeholder="Attacks, one per line" style={{ marginTop: 6, minHeight: 60 }} value={c.a} onChange={(e) => setC({ ...c, a: e.target.value })} />
        <input type="text" id="cf_inv" placeholder="Inventory, comma-separated (e.g. Pipe Gun, Wealth 1)" style={{ marginTop: 6 }} value={c.inv} onChange={(e) => setC({ ...c, inv: e.target.value })} />
        <button className="btn" id="cfadd" style={{ marginTop: 6 }} onClick={() => { if (act.foeCustom({ n: c.n, hp: parseInt(c.hp, 10) || 0, i: parseInt(c.i, 10) || 0, df: parseInt(c.d, 10) || 0, dr: c.dr, bm: c.bm.map(num), a: c.a, inv: c.inv }) !== false) setC(blankC); }}>Add custom enemy</button>
      </details>
    </>
  );
}

export function EncRoom() {
  const E = encList().slice().sort((a, b) => b.i - a.i);
  const xpDead = E.filter((e) => e.dead).reduce((a, e) => a + (foeOf(e).xp || 0), 0);
  return (
    <>
      <div className="card" id="enc" style={{ marginBottom: 14 }}><h3>Encounter</h3><ApBar gm />
        <p className="tn">Add enemies from the core bestiary, then track their HP. Cards are in initiative order. Press Hit and the hit location is rolled for you (or choose “Aimed” for a called shot); the enemy’s damage resistance for that location comes off automatically. When an enemy is defeated, roll its loot and hand items straight to {st.name || 'the active character'}.</p>
        <AddFoe />
        {E.length > 0 && <div className="tools" style={{ marginTop: 10 }}><span className="tn">{E.filter((e) => e.hp > 0).length} standing · {E.filter((e) => e.hp <= 0).length} defeated · {xpDead} XP earned</span>
          {xpDead > 0 && canGive() && <button className="btn" id="encxp" disabled={st.encXPGiven === xpDead} onClick={act.encXP}>{st.encXPGiven === xpDead ? 'XP added ✓' : 'Add ' + xpDead + ' XP to ' + targetName()}</button>}
          <ConfirmButton id="encclear" label="Clear encounter" confirm="Tap again to clear" onConfirm={act.encClear} /></div>}
      </div>
      <div className="glist foes">{E.map((e) => <FoeCard key={e.id} e={e} />)}</div>
    </>
  );
}
