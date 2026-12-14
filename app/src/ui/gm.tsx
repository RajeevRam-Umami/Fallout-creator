// GM mode: roll tables by category, item info for results, and the Campaign tab.
import { st, act, GMT, lootInfo, canGive, remoteTarget, targetName } from '../engine/core';
import { ErrIcon, ErrNote, CopyBtn } from './common';
import { CampRoom, TargetBar } from './campaign';
import { EncRoom } from './encounter';

const INTRO: Record<string, string> = { loot: 'Roll for what the party finds. A successful search finds a number of items per category; roll each one here. After rolling, the finder may spend 1 Luck Point to move the roll up or down by up to the location’s level.', enc: 'Encounters for travel, rest and vault crawling.', combat: 'Run fights: track enemies, then use the quick rolls and references below.', surv: 'Hazards of living in the wasteland.', chars: 'Small details for player characters.' };

export function LootInfo({ parts }: { parts?: any[] }) {
  const L: any[] = (parts || []).flatMap((p) => String(p).split(/,\s*(?=\d)|\s\+\s/)).map(lootInfo).filter(Boolean);
  if (!L.length) return null;
  return <>{L.map((i, k) => {
    const plain = `${i.title} (${i.kind}). ` + i.facts.map(([a, v]) => a + ': ' + v).join('. ') + (i.note ? '. ' + i.note : '');
    return <div className="ginfo" key={k}><div className="ghead"><b>{i.title}</b><span className="pill">{i.kind}</span><CopyBtn v={plain} label="Copy for player" /></div>
      <dl>{i.facts.map(([a, v]) => [<dt key={'t' + a}>{a}</dt>, <dd key={'d' + a}>{String(v)}</dd>])}</dl>{i.note && <p className="tn">{i.note}</p>}</div>;
  })}</>;
}

function TableCard({ t }: { t: any }) {
  const r = (st.gmRes || {})[t.id];
  let body = null;
  if (t.ref) body = <div className="scroll"><table><tbody>{t.ref.map((row, i) => <tr key={i}>{row.map((c, j) => i ? <td key={j}>{c}</td> : <th key={j}>{c}</th>)}</tr>)}</tbody></table></div>;
  else {
    const hl = new Set(r && r.rows || []);
    body = (
      <details open={!!(st.gmOpen && st.gmOpen[t.id])} data-gopen={t.id} onToggle={(e) => act.gmTableOpen(t.id, (e.target as HTMLDetailsElement).open)}>
        <summary>Show table ({t.rows.length} {t.rows.length === 1 ? 'row' : 'rows'})</summary>
        <div className="scroll"><table className="gt"><tbody>{t.rows.map((x, i) => (
          <tr key={i} className={hl.has(i) ? 'hit' : undefined} data-gpick={t.id} data-gi={i} tabIndex={0} onClick={() => act.gmPickRow(t.id, i)} onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); act.gmPickRow(t.id, i); } }}>
            <td className="rn">{x[0] === x[1] ? x[0] : x[0] + '–' + x[1]}</td><td>{x[2]}</td></tr>))}</tbody></table></div>
      </details>
    );
  }
  return (
    <div className="card gcard" id={'g-' + t.id}>
      <div className="ghead"><h3>{t.n}{t.err && <ErrIcon k={t.err} id={'g' + t.id} />}</h3>{t.d && <span className="pill">{t.d}</span>}<span className="tn">p.{t.p}</span></div>
      {t.err && <ErrNote k={t.err} id={'g' + t.id} />}{t.how && <p className="tn">{t.how}</p>}
      {t.id === 'cd' && <div style={{ display: 'flex', gap: 8, alignItems: 'center', marginBottom: 8 }}><label className="f" htmlFor="gcd" style={{ margin: 0 }}>Dice</label><input type="number" id="gcd" min="1" max="30" value={+(st.gmCD || 4)} onChange={(e) => act.gmCD(+e.target.value)} style={{ width: 80 }} /></div>}
      {t.d && <div className="tools" style={{ marginBottom: 6 }}><button className="btn gold" data-groll={t.id} onClick={() => act.gmRollTable(t.id)}>Roll {t.d}{t.twice ? ' twice' : ''}</button>{t.rows && !t.ref && t.id !== 'cd' && t.id !== 'junk' && <span className="tn">or tap a row to pick it</span>}</div>}
      {r && <><div className="gres"><span className="tn">{r.picked ? 'Picked' : 'Rolled'} {String(r.roll)}</span><b>{r.txt}</b>{r.note && <span className="tn">{r.note}</span>}
        {r.give && canGive() && <button className="btn" data-ggive={t.id} disabled={!!r.given} onClick={() => act.gmGiveResult(t.id)}>{r.given ? (remoteTarget() ? 'Sent ✓' : 'Added ✓') : (remoteTarget() ? 'Send to ' : 'Add to ') + targetName()}</button>}
        {r.gmsg && <span className="tn">{r.gmsg}</span>}</div><LootInfo parts={r.parts} /></>}
      {t.id === 'cd' || t.id === 'junk' ? null : body}
    </div>
  );
}

export function GmRoom() {
  const cat = st.gmTab || 'loot';
  if (cat === 'camp') return <div id="gmroom"><CampRoom /></div>;
  return (
    <div id="gmroom">
      <TargetBar />
      <p className="lede">{INTRO[cat]}</p>
      {cat === 'combat' && <><EncRoom /><h3 style={{ margin: '18px 0 8px' }}>Combat tables</h3></>}
      <div className="glist">{GMT.filter((t) => t.c === cat).map((t) => <TableCard key={t.id} t={t} />)}</div>
    </div>
  );
}
