// Campaign sync: the player's join card and the GM's Campaign tab.
import { useEffect, useRef, useState } from 'react';
import { st, act, G, O, roster, rosterErr, gmMsg, newCodes, campMsg, syncInfo, fmtTime, SENDCAT, SPL, remoteTarget, uiReq } from '../engine/core';
import { ConfirmButton, CopyBtn } from './common';
import { Tn } from './icons';

/** player side: join form, or the joined campaign's status */
export function CampCard({ compact }: { compact?: boolean }) {
  const [code, setCode] = useState('');
  const [open, setOpen] = useState(!!campMsg);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => { if (uiReq.open === 'join') { setOpen(true); setTimeout(() => { ref.current?.scrollIntoView({ block: 'center' }); ref.current?.focus(); }, 0); } }, [uiReq.seq]);
  useEffect(() => { if (campMsg) setOpen(true); }, [campMsg]);
  const s = st.sync;
  if (!s) {
    const form = <>
      <div className="addfoe"><input ref={ref} type="text" id="campcode" placeholder="e.g. FROS-7Q2K" autoComplete="off" autoCapitalize="characters" style={{ textTransform: 'uppercase', flex: '1 1 180px' }} value={code} onChange={(e) => setCode(e.target.value)} /><button className="btn gold" id="campjoin" onClick={() => act.campJoin(code)}>Join</button></div>
      {campMsg && <p className="tn" role="status">{campMsg}</p>}
    </>;
    if (compact) return (
      <details className="card camp" id="campcard" open={open} onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}>
        <summary><b>Playing in a campaign?</b> Join with your GM’s code</summary>
        <p className="tn">Your character syncs as you build it, so the GM can see your sheet and send you items. You can also join later from Play → Sheet.</p>{form}
      </details>
    );
    return <div className="card camp" id="campcard"><h3>Join a campaign</h3><p className="tn">Got a code from your GM? Join and your character syncs automatically, so the GM can see your sheet and send you items.</p>{form}</div>;
  }
  const party = (syncInfo && syncInfo.players) || [];
  return (
    <div className="card camp" id="campcard">
      <div className="ghead"><h3>{s.name || 'Campaign'}</h3><span className="pill gold">{s.code}</span></div>
      <p className="tn">{s.err ? <b style={{ color: 'var(--bad)' }}>Not synced: {s.err}</b> : s.last ? 'Synced at ' + fmtTime(s.last) + '. Changes sync automatically.' : 'Syncing…'}</p>
      {party.length > 0 && <p className="tn">Party: {party.map((p) => (p.name || 'Unnamed') + (p.level ? ' (L' + p.level + ')' : '')).join(' · ')}</p>}
      {(st.giftLog || []).length > 0 && <p className="tn">From the GM: {(st.giftLog || []).slice(0, 5).map((g) => g.m).join(' · ')}</p>}
      {campMsg && <p className="tn" role="status">{campMsg}</p>}
      <div className="tools"><button className="btn ghost" id="campsync" onClick={act.campSync}>Sync now</button><ConfirmButton id="campleave" label="Leave campaign" confirm="Tap again to leave" onConfirm={act.campLeave} /></div>
    </div>
  );
}

/** GM: "give loot and XP to" picker shown on the other GM tabs */
export function TargetBar() {
  if (!G.code) return null;
  return (
    <div className="card target"><label className="f" htmlFor="gtarget" style={{ margin: 0 }}>Give loot and XP to</label>
      <select id="gtarget" value={remoteTarget() ? G.target : 'local'} onChange={(e) => act.gmTarget(e.target.value, false)}>
        <option value="local">{(st.name || 'This device’s character') + (O() ? '' : ' (none)')}</option>
        {(roster || []).map((c) => <option key={c.id} value={c.id}>{(c.name || 'Unnamed') + ' · L' + String((c.data || {}).level || 1)}</option>)}
      </select></div>
  );
}

function PlayerCard({ c }: { c: any }) {
  const x = c.data || {}, id = c.id;
  const [choice, setChoice] = useState('Weapons|' + (SENDCAT()[0][1][0] || ''));
  const [q, setQ] = useState('1');
  const stat = (l: string, v: any) => <div key={l}><Tn t={l} /><b>{String(v)}</b></div>;
  return (
    <div className="card pcard" id={'p-' + id}>
      <div className="ghead"><h3>{c.name || 'Unnamed'}</h3><span className="pill">L{String(x.level || 1)}</span>{c.pending ? <span className="pill gold">{c.pending} item{c.pending > 1 ? 's' : ''} on the way</span> : null}</div>
      <p className="tn">{x.origin || ''} · updated {fmtTime(c.updated_at)}</p>
      <div className="hpbar"><i style={{ width: Math.max(0, Math.min(100, (x.hp || 0) / Math.max(1, x.hpMax || 1) * 100)) + '%' }} /></div>
      <div className="fstats">{stat('HP', (x.hp ?? '?') + ' / ' + (x.hpMax ?? '?'))}{stat('Radiation', x.rads || 0)}{stat('Luck', (x.luck ?? '?') + ' / ' + (x.luckMax ?? '?'))}{stat('Caps', x.caps ?? 0)}{stat('XP', x.xp || 0)}{stat('Carry', (x.weight ?? 0) + ' / ' + (x.carry ?? '?') + ' lb')}</div>
      {((x.fx || []).length > 0 || (x.addict || []).length > 0) && <p className="tn">{(x.fx || []).join(' · ')}{(x.addict || []).length ? <> · <b style={{ color: 'var(--bad)' }}>Addicted:</b> {x.addict.join(', ')}</> : null}</p>}
      <details open={G.open === c.id} data-popen={id} onToggle={(e) => act.gmPlayerOpen(id, (e.target as HTMLDetailsElement).open)}><summary className="tn" style={{ cursor: 'pointer' }}>Full sheet</summary>
        {x.special && <div className="bmrow sp">{SPL.map((l, i) => <div key={l}><span className="tn">{l}</span><b>{String(Object.values(x.special)[i])}</b></div>)}</div>}
        <p className="tn">{(x.skills || []).map((k) => k[0] + ' ' + k[1] + (k[2] ? '★' : '')).join(' · ')}</p>
        <p className="tn"><b>Defense</b> {String(x.def ?? '')} · <b>Initiative</b> {String(x.init ?? '')}{(x.perks || []).length ? <> · <b>Perks</b> {x.perks.join(', ')}</> : null}</p>
        {(x.weapons || []).length > 0 && <p className="tn"><b>Weapons:</b> {x.weapons.map((w) => w[0] + ' (TN ' + String(w[1]) + ', ' + w[2] + (w[4] ? ', ' + String(w[4]) + ' ammo' : '') + ')').join(' · ')}</p>}
        {(x.dr || []).length > 0 && <p className="tn"><b>DR phys/energy/rad:</b> {x.dr.map((r) => r[0] + ' ' + r[1] + '/' + r[2] + '/' + String(r[3])).join(' · ')}</p>}
        {(x.worn || []).length > 0 && <p className="tn"><b>Wearing:</b> {x.worn.join(', ')}</p>}
        {(x.inv || []).length > 0 && <p className="tn"><b>Inventory:</b> {x.inv.map((i) => i[0] + (i[1] > 1 ? ' ×' + i[1] : '')).join(', ')}</p>}
        {(x.ammo || []).length > 0 && <p className="tn"><b>Ammo:</b> {x.ammo.map((a) => a[0] + ' ' + a[1]).join(', ')}</p>}
      </details>
      <div className="sendrow">
        <select id={'ps-' + id} aria-label="Item to send" value={choice} onChange={(e) => setChoice(e.target.value)}>
          {SENDCAT().map(([g, l]) => <optgroup key={g} label={g}>{l.map((n) => <option key={g + n} value={g + '|' + n}>{n}</option>)}</optgroup>)}
          <optgroup label="Other"><option value="Caps|Caps">Caps</option><option value="XP|XP">XP</option></optgroup>
        </select>
        <input type="number" id={'pq-' + id} min="1" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Quantity" style={{ width: 76 }} />
        <button className="btn gold" data-psend={id} onClick={() => act.gmSend(id, choice, parseInt(q, 10) || 1)}>Send</button>
      </div>
      <div className="tools" style={{ marginTop: 6 }}>
        <button className="tagbtn" data-ptarget={id} onClick={() => act.gmTarget(id, true)}>{G.target === c.id ? 'Loot goes here ✓' : 'Send loot here'}</button>
        <ConfirmButton className="tagbtn" data={{ 'data-prm': id }} label="Remove from campaign" confirm="Tap again to remove" onConfirm={() => act.gmRemovePlayer(id)} />
      </div>
    </div>
  );
}

/** GM: the Campaign tab */
export function CampRoom() {
  const [name, setName] = useState(''), [code, setCode] = useState(''), [gm, setGm] = useState('');
  if (!G.code) return (
    <>
      <p className="lede">Run a shared campaign: players join with a code, their characters appear here live, and you can send them items, ammo, caps and XP.</p>
      <div className="row2">
        <div className="card"><h3>Start a new campaign</h3><input type="text" id="gname" placeholder="Campaign name, e.g. Commonwealth Run" maxLength={60} value={name} onChange={(e) => setName(e.target.value)} /><button className="btn gold" id="gcreate" style={{ marginTop: 8 }} onClick={() => act.gmCreate(name)}>Create campaign</button></div>
        <div className="card"><h3>Open your campaign</h3>
          <input type="text" id="gcode" placeholder="Player code" autoCapitalize="characters" style={{ textTransform: 'uppercase' }} value={code} onChange={(e) => setCode(e.target.value)} />
          <input type="text" id="ggm" placeholder="GM code (GM-…)" autoCapitalize="characters" style={{ textTransform: 'uppercase', marginTop: 8 }} value={gm} onChange={(e) => setGm(e.target.value)} />
          <button className="btn" id="gopen" style={{ marginTop: 8 }} onClick={() => act.gmOpenCampaign(code, gm)}>Open</button></div>
      </div>
      <div className="card"><h3>Joining as a player?</h3><p className="tn">You don’t need GM tools. Players join from their own character: on the first Build step, or Play → Sheet.</p><button className="btn ghost" id="gasplayer" onClick={act.gmAsPlayer}>Join as a player</button></div>
      {gmMsg && <p className="note" role="status">{gmMsg}</p>}
    </>
  );
  return (
    <>
      {newCodes && <div className="card codes"><h3>Campaign created — save these codes</h3>
        <p><span className="tn">Player code (share with players)</span><br /><b className="big">{newCodes.code}</b> <CopyBtn v={newCodes.code} /></p>
        <p><span className="tn">GM code (keep secret; you need it on any other device)</span><br /><b className="big">{newCodes.gm_code}</b> <CopyBtn v={newCodes.gm_code} /></p>
        <button className="btn ghost" id="gcodesok" onClick={act.gmCodesOk}>I’ve saved them</button></div>}
      <div className="card"><div className="ghead"><h3>{G.name || 'Campaign'}</h3><span className="pill gold">{G.code}</span></div>
        <p className="tn">Players join from Play mode → Sheet → Join a campaign, using code <b>{G.code}</b>. {roster ? roster.length + ' character' + (roster.length === 1 ? '' : 's') + ' joined' : 'Loading…'}{G.rosterAt ? ' · refreshed ' + fmtTime(G.rosterAt) : ''}.</p>
        {rosterErr && <p className="tn" style={{ color: 'var(--bad)' }}>{rosterErr}</p>}{gmMsg && <p className="tn" role="status">{gmMsg}</p>}
        <div className="tools"><button className="btn ghost" id="grefresh" onClick={act.gmRefresh}>Refresh</button><ConfirmButton id="gclose" label="Close campaign on this device" confirm="Tap again (you’ll need the GM code to reopen)" onConfirm={act.gmClose} /></div></div>
      <div className="glist">{(roster || []).length ? roster.map((c) => <PlayerCard key={c.id} c={c} />) : <p className="tn">No players yet. Share the player code.</p>}</div>
    </>
  );
}
