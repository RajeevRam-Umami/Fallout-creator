// Character summary shown on the Build review step and the Play sheet tab.
import { st, d, O, itemsFor, weapons, level, SP, ATTR, SK, rank, isTag, val, drTable, TRAITS, PERKS, perkRank, rolled, needsTrinket } from '../engine/core';
import { Pill, Th, Td } from './icons';

export function Review() {
  const D = d(), o = O(), { pack, tag } = itemsFor(), wp = weapons();
  const perks = [...new Set([...st.perks, ...st.lv.map((e) => e.perk).filter(Boolean)])];
  const gear = [...pack, ...tag].map(rolled).concat(st.trinket && needsTrinket() ? ['Trinket: ' + st.trinket] : []);
  const skills = SK.filter(([s]) => rank(s) > 0);
  return (
    <>
      <div className="row2" style={{ marginTop: 18 }}>
        <div className="card"><h3>{st.name || 'Unnamed survivor'}</h3><p className="short">Level {level()} {o ? o.n : 'No origin'}{st.concept ? ' — ' + st.concept : ''}</p>
          <table><tbody>{SP.map((k) => <tr key={k}><Td t={ATTR[k][0]} /><td><b>{val(k)}</b></td></tr>)}</tbody></table></div>
        <div className="card"><h3>Derived stats</h3><table><tbody>
          {([['Max HP', D.hp], ['Defense', D.def], ['Initiative', D.init], ['Carry weight', D.carry + ' lbs'], ['Melee damage bonus', D.melee ? '+' + D.melee + ' CD' : 'None'], ['Luck Points', D.luck], ['Poison DR', D.poison]] as [string, any][]).map((r) => <tr key={r[0]}><Td t={r[0]} /><td><b>{String(r[1])}</b></td></tr>)}
        </tbody></table></div>
        <div className="card"><h3>Damage resistance</h3><table><tbody><tr><th>Location</th><Th t="Physical" /><Th t="Energy" /><Th t="Radiation" /></tr>
          {drTable().map((r) => <tr key={r.n}><Td t={r.n} /><td>{r.p}</td><td>{r.e}</td><td>{r.r}</td></tr>)}</tbody></table></div>
        <div className="card"><h3>Skills</h3><table><tbody>{skills.length ? skills.map(([s, a]) => <tr key={s}><td>{s}{isTag(s) && <> <Pill text="tag" className="gold" /></>}</td><td>rank {rank(s)}</td><td>TN <b>{val(a) + rank(s)}</b></td></tr>) : <tr><td>No ranks yet</td></tr>}</tbody></table></div>
        <div className="card"><h3>Trait &amp; perks</h3><p><b>{o ? o.trait : ''}</b>{st.origin === 'surv' ? ': ' + st.traits.map((t) => TRAITS.find((x) => x.id === t).n).filter((n) => n !== 'Extra perk').join(', ') : ''}</p>
          <ul>{perks.map((n) => <li key={n}><b>{n}</b>{perkRank(n) > 1 ? ' (rank ' + perkRank(n) + ')' : ''} — {PERKS.find((x) => x[0] === n)[3]}</li>)}</ul></div>
      </div>
      <div className="card" style={{ marginTop: 12 }}><h3>Weapons</h3>
        <div className="scroll"><table><tbody><tr><th>Weapon</th><th>Skill</th><th>TN</th><th>Damage</th><th>Effects</th><th>Rate</th><th>Range</th><th>Qualities</th></tr>
          {wp.map((w, i) => <tr key={i}><td>{w[0]}</td><td>{w[1]}</td><td>{w[2]}</td><Td t={String(w[4])} /><Td t={w[5] || '—'} /><td>{w[7]}</td><td>{w[8]}</td><Td t={String(w[9] ?? '')} /></tr>)}</tbody></table></div>
        <h3 style={{ marginTop: 14 }}>Gear</h3><p>{gear.join(' · ') || 'Choose a pack in step 5.'}</p></div>
    </>
  );
}
