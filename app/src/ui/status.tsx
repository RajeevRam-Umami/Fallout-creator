// Play → Status: body map with injuries, conditions, Action Points and survival needs.
import { st, act, O, meKind, drTable, LOCN, robot, NEEDS, SURV } from '../engine/core';
import { Gi } from './icons';
import { BodyMap, InjList, CondChips } from './body';

export function ApBar({ gm }: { gm?: boolean }) {
  return (
    <div className="apbar">
      <span className="apb"><span className="tn">Party AP</span><span className="stepper"><button data-ap="-1" aria-label="Spend a party AP" onClick={() => act.ap(-1)}>−</button><output>{st.ap || 0}</output><button data-ap="1" disabled={(st.ap || 0) >= 6} aria-label="Save a party AP" onClick={() => act.ap(1)}>+</button></span><span className="tn">max 6</span></span>
      {gm && <span className="apb"><span className="tn">GM AP</span><span className="stepper"><button data-apgm="-1" aria-label="Spend a GM AP" onClick={() => act.apGM(-1)}>−</button><output>{st.apGM || 0}</output><button data-apgm="1" aria-label="Add a GM AP" onClick={() => act.apGM(1)}>+</button></span></span>}
      <button className="btn ghost" data-openroll="1" onClick={() => act.openRoller({})}><Gi k="d20" cls="gi" />Dice roller</button>
    </div>
  );
}

function NeedsCard() {
  if (robot()) return <div className="card"><h3><Gi k="fatigue" cls="ic" />Needs</h3><p className="tn">Robots don’t get hungry, thirsty or tired, and never gain Fatigue.</p></div>;
  const S = SURV();
  return (
    <div className="card" id="needs"><h3>Needs</h3>
      {NEEDS.map(([k, n, ic, L, tip]) => <div key={k}>
        <div className="need"><span className="nl"><Gi k={ic} cls="ic" />{n}</span>
          <span className="stepper"><button data-need={k} data-v="-1" disabled={S[k] <= 0} aria-label={n + ': better'} onClick={() => act.need(k, -1)}>−</button><output className={S[k] >= L.length - 2 ? 'bad' : undefined}>{L[S[k]]}</output><button data-need={k} data-v="1" disabled={S[k] >= L.length - 1} aria-label={n + ': worse'} onClick={() => act.need(k, 1)}>+</button></span>
          <span className="nbar">{L.map((x, i) => <i key={i} className={(i <= S[k] ? 'on' : '') + ' ' + (i >= L.length - 2 ? 'bad' : '')} />)}</span></div>
        <p className="tn ntip">{tip}</p></div>)}
      <div className="need"><span className="nl"><Gi k="fatigue" cls="ic" />Fatigue</span><span className="stepper"><button data-fat="-1" disabled={S.f <= 0} aria-label="Remove a Fatigue" onClick={() => act.fatigue(-1)}>−</button><output className={S.f ? 'bad' : undefined}>{S.f}</output><button data-fat="1" aria-label="Add a Fatigue" onClick={() => act.fatigue(1)}>+</button></span></div>
      <p className="tn">{S.f ? `With ${S.f} Fatigue you gain ${S.f} fewer AP from each test${S.f >= 2 ? `, and lose ${Math.floor(S.f / 2)} HP at the start of each scene (DR doesn’t help)` : ' (at 2 Fatigue you also start losing HP each scene)'}. ` : ''}Eating moves Hunger up one step (prepared food two); drinking moves Thirst up one (purified water two); soups and stews do both. Eating and drinking from your inventory updates these for you.</p>
      <div className="tools"><button className="btn ghost" id="needcombat" onClick={act.afterCombat}>After a combat scene</button><button className="btn ghost" id="needsleep" onClick={act.slept}>Slept</button></div>
      <p className="tn">After combat or similar intense activity, Thirst and Sleep each drop a step. Sleeping resets Sleep to rested.</p>
    </div>
  );
}

export function StatusRoom() {
  if (!O()) return <p className="note">Create your character first (step 1).</p>;
  const kind = meKind(), T = drTable(), dr = T.map((r) => [r.p, r.e, r.r === 'Immune' ? 'Imm' : r.r]), inj = st.inj || [];
  return (
    <>
      <div className="card" style={{ margin: '12px 0' }}><h3>Body</h3><p className="tn">Damage resistance (physical / energy / radiation) at each location from what you wear. A hit doing 5+ damage after DR is a critical hit and injures that location: tap it to mark the injury, and again once it’s been treated (First Aid, Medicine or a Stimpak, core p.34).</p>
        <BodyMap kind={kind} names={LOCN()} dr={dr} inj={inj} data={{ 'data-pinj': '*' }} onTap={act.injury} /><InjList kind={kind} inj={inj} /></div>
      <div className="row2">
        <div className="card"><h3>Conditions</h3><CondChips list={st.cond} data={{ 'data-pcond': '*' }} onTap={act.condition} /></div>
        <div className="card"><h3>Action Points</h3><p className="tn">Successes beyond a test’s difficulty become AP. The group can save up to 6 to spend on extra actions, more damage, information or bonus d20s.</p><ApBar /></div>
      </div>
      <div style={{ marginTop: 12 }}><NeedsCard /></div>
    </>
  );
}
