// Build mode: the six steps of character creation.
import { useState } from 'react';
import {
  st, act, ORIG, TRAITS, SP, SK, ATTR, PERKS, PERR, PACKS, TAGITEMS, O, has, spLeft, cval, base, amax, tagMax, skLeft, cTag, crank, freeTag,
  robot, perkMax, perkMiss, itemsFor, rolled, needsTrinket, problems,
} from '../engine/core';
import { ErrIcon, ErrNote } from './common';
import { Review } from './review';

export function Build() {
  const s = st.step;
  return (
    <>
      {s === 0 && <StepOrigin />}
      {s === 1 && <StepSpecial />}
      {s === 2 && <StepSkills />}
      {s === 3 && <StepPerks />}
      {s === 4 && <StepGear />}
      {s === 5 && <StepReview />}
    </>
  );
}

function StepOrigin() {
  return (
    <section className="step on" data-s="0">
      <CampHostBuild />
      <h2>1. Who are you, and where do you come from?</h2>
      <p className="lede">Your origin is the biggest choice you make. It sets a special trait, some limits, and which starting gear you can pick. Tap one to see the full effect — you can change it later.</p>
      <div className="row2">
        <div><label className="f" htmlFor="nm">Character name</label><input type="text" id="nm" placeholder="e.g. Nora Vance" autoComplete="off" value={st.name} onChange={(e) => act.setName(e.target.value)} /></div>
        <div><label className="f" htmlFor="cn">One-line concept (optional)</label><input type="text" id="cn" placeholder="e.g. Ex-raider trying to go straight" autoComplete="off" value={st.concept} onChange={(e) => act.setConcept(e.target.value)} /></div>
      </div>
      <div className="grid" id="origins">
        {ORIG.map((o) => (
          <button key={o.id} className={'card ' + (st.origin === o.id ? 'on' : '')} data-o={o.id} aria-pressed={st.origin === o.id} onClick={() => act.origin(o.id)}>
            <h3>{o.n}{o.id === 'vault' && <ErrIcon k="vaultkid" />}</h3><p className="short">{o.s}</p><span className="pill gold">Trait: {o.trait}</span>{o.id === 'vault' && <ErrNote k="vaultkid" />}
            <ul>{o.good.map((g, i) => <li key={'g' + i} className="plus">{g}</li>)}{o.bad.map((g, i) => <li key={'b' + i} className="minus">{g}</li>)}</ul>
          </button>
        ))}
      </div>
      <div id="survivor">
        {st.origin === 'surv' && <>
          <h2 style={{ marginTop: 22, fontSize: 28 }}>Survivor traits <span className={'pill ' + (st.traits.length === 2 ? 'gold' : '')}>{st.traits.length}/2 chosen</span></h2>
          <p className="lede">Pick two. Each has an upside (green) and a catch (red).</p>
          <div className="grid">{TRAITS.map((t) => (
            <button key={t.id} className={'card ' + (st.traits.includes(t.id) ? 'on' : '')} data-t={t.id} aria-pressed={st.traits.includes(t.id)} onClick={() => act.trait(t.id)}>
              <h3>{t.n}</h3><ul><li className="plus">{t.g}</li>{t.b !== '—' && <li className="minus">{t.b}</li>}</ul>
            </button>
          ))}</div>
        </>}
      </div>
      <details className="note"><summary><b>New to 2d20? How a roll works (30 seconds)</b></summary>
        <p>When you try something risky, the GM picks a <b>skill</b> and an <b>attribute</b> and sets a difficulty (usually 0–3). Add them together to get your <b>target number (TN)</b>. Roll 2d20: each die that lands <b>at or under the TN</b> is one success. Meet the difficulty and you succeed. If the skill is <b>tagged</b>, any die at or under the skill's rank counts as <b>two</b> successes. A 20 causes a complication.</p>
        <p>Example: Sneak 2 + Agility 7 = TN 9. Roll 4 and 13 → one success.</p>
        <p>Damage uses <b>Combat Dice (CD)</b>, ordinary d6s read like this:</p>
        <div className="dice"><div>1<b>1</b></div><div>2<b>2</b></div><div>3<b>0</b></div><div>4<b>0</b></div><div>5<b>1+E</b></div><div>6<b>1+E</b></div></div>
        <p>“E” is an <b>Effect</b>, which triggers weapon extras like Piercing or Vicious.</p>
      </details>
    </section>
  );
}

function StepSpecial() {
  const L = spLeft();
  return (
    <section className="step on" data-s="1">
      <h2>2. S.P.E.C.I.A.L. attributes</h2>
      <p className="lede">Seven attributes describe your body and mind. Each starts at 5 and you get 5 points to raise them, up to 10. You can drop any one to 4 to get an extra point. Higher numbers make rolls easier, so put points where your character shines.</p>
      <div className="tools"><span className={'counter' + (L < 0 ? ' over' : '')} id="spc">Points left <b>{L}</b></span>
        {[['bal', 'Balanced'], ['foc', 'Focused'], ['spe', 'Specialised'], ['rst', 'Reset']].map(([k, l]) => <button key={k} className="btn ghost" data-arr={k} onClick={() => act.preset(k)}>{l}</button>)}
      </div>
      <p className="tn" style={{ marginTop: -6 }}>The preset buttons fill your highest values into the attributes that suit your origin’s tagged skills best; adjust after.</p>
      <div id="gifted">{has('gift') && <div className="note"><b>Gifted:</b> pick two attributes to get a free +1. {SP.map((k) => <button key={k} className="tagbtn" style={st.gifted.includes(k) ? { background: 'var(--gold)', color: '#1b2a44' } : undefined} data-g={k} onClick={() => act.gifted(k)}>{k}</button>)}</div>}</div>
      <div className="grid" id="special">
        {st.lv.length > 0 && <p className="note" style={{ gridColumn: '1/-1' }}>These are your level 1 values. Attribute gains from levelling up are in step 7.</p>}
        {SP.map((k) => {
          const v = cval(k), b = base(k), mx = amax(k), sk = SK.filter((s) => s[1] === k).map((s) => s[0]);
          return (
            <div key={k} className="card attr"><div><h3>{ATTR[k][0]} <span className="pill">{k}</span>{mx !== 10 && <span className="pill red">max {mx}</span>}</h3><p>{ATTR[k][1]}</p></div>
              <div className="stepper"><button data-a={k} data-v="-1" disabled={v <= b - 1} aria-label={'Lower ' + ATTR[k][0]} onClick={() => act.attr(k, -1)}>−</button><output>{v}</output><button data-a={k} data-v="1" disabled={v >= mx || L <= 0} aria-label={'Raise ' + ATTR[k][0]} onClick={() => act.attr(k, 1)}>+</button></div>
              <p className="uses">{sk.length ? 'Skills: ' + sk.join(', ') + '. ' : ''}{ATTR[k][2]}</p></div>
          );
        })}
      </div>
    </section>
  );
}

function StepSkills() {
  const tl = tagMax(), tc = st.tags.length, L = skLeft();
  const n: React.ReactNode[] = [];
  if (st.origin === 'ghoul') n.push(<><b>Ghoul:</b> Survival is tagged for free and doesn’t use one of your tags.</>);
  if (st.origin === 'bos') n.push(<><b>Brotherhood:</b> you get 4 tags, and at least one must be Energy Weapons, Science or Repair.</>);
  if (st.origin === 'vault') n.push(<><b>Vault Dweller:</b> you get a 4th tag of your choice.</>);
  if (has('edu')) n.push(<><b>Educated:</b> +1 tag.</>);
  if (robot()) n.push(<><b>Mister Handy:</b> without a pincer arm you can’t use Lockpick, Repair or Throwing. Melee and Unarmed are rarely useful unless you take a buzz-saw or pincer.</>);
  n.push(<>Not sure? Pick the skills your character would use every day: one way to fight, one way to talk or sneak, one practical skill.</>);
  return (
    <section className="step on" data-s="2">
      <h2>3. Tag skills and buy ranks</h2>
      <p className="lede">Tag skills are your specialities: they start at rank 2 and score <b>double successes</b> more often. Then spend skill points (9 + your Intelligence) to buy ranks, 1 point each. No skill can go above rank 3 at character creation. Each card shows your target number: attribute + rank.</p>
      <div className="tools"><span className="counter" id="tgc">Tags <b>{tc}/{tl}</b></span><span className={'counter' + (L < 0 ? ' over' : '')} id="skc">Skill points left <b>{L}</b></span></div>
      <div id="tagnote"><div className="note">{n.map((x, i) => <span key={i}>{i > 0 && <br />}{x}</span>)}</div></div>
      <div className="grid" id="skills">
        {st.lv.length > 0 && <p className="note" style={{ gridColumn: '1/-1' }}>These are your level 1 ranks. Ranks gained by levelling up are in step 7.</p>}
        {SK.map(([s, a, t]) => {
          const tg = cTag(s), r = crank(s), free = s === freeTag(), b = st.buy[s] || 0;
          return (
            <div key={s} className={'skill ' + (tg ? 'tag' : '')}>
              <div><h3>{s} <span className="pill">{a}</span></h3><span className="tn">Target number <b>{cval(a) + r}</b> ({a} {cval(a)} + rank {r}){tg ? ` · double success on ${r} or less` : ''}</span></div>
              <div className="stepper"><button data-k={s} data-v="-1" disabled={b <= 0} aria-label={'Lower ' + s} onClick={() => act.skill(s, -1)}>−</button><output>{r}</output><button data-k={s} data-v="1" disabled={r >= 3 || L <= 0} aria-label={'Raise ' + s} onClick={() => act.skill(s, 1)}>+</button></div>
              <p className="d">{t}</p>
              <div><button className="tagbtn" data-tag={s} disabled={free} aria-pressed={tg} onClick={() => act.tag(s)}>{free ? 'Tagged (free)' : tg ? 'Tagged ✓' : 'Tag this skill'}</button></div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StepPerks() {
  const [q, setQ] = useState(''), [showAll, setAll] = useState(false);
  const ql = q.toLowerCase();
  const list = PERKS.map((p) => { let m = perkMiss(p, 1, 0); if (p[5] && st.perks.includes(p[5])) m = m.filter((x) => x !== 'not with ' + p[5]).concat(['not with ' + p[5]]); return { p, m }; })
    .filter(({ p, m }) => (showAll || !m.length || st.perks.includes(p[0])) && (!ql || (p[0] + p[3]).toLowerCase().includes(ql)));
  return (
    <section className="step on" data-s="3">
      <h2>4. Pick your first perk</h2>
      <p className="lede">Perks are special edges — a re-roll here, extra damage there. You start with one. Only perks you qualify for right now are shown; flip the switch to see the rest and what they need.</p>
      <div className="tools"><span className="counter" id="pkc">Perks <b>{st.perks.length}/{perkMax()}</b></span>
        <input type="text" id="pkq" placeholder="Search perks…" style={{ maxWidth: 260 }} aria-label="Search perks" value={q} onChange={(e) => setQ(e.target.value)} />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}><input type="checkbox" id="pkall" style={{ width: 22, height: 22 }} checked={showAll} onChange={(e) => setAll(e.target.checked)} /> Show locked perks</label></div>
      <div className="grid" id="perks">
        {list.length ? list.map(({ p, m }) => {
          const on = st.perks.includes(p[0]), locked = m.length > 0 && !on;
          const req = Object.entries(p[2]).map(([k, v]) => (k === 'L' ? 'Level ' + v : k + ' ' + v)).join(', ') || 'None';
          return (
            <button key={p[0]} className={'card perk ' + (on ? 'on' : '') + ' ' + (locked ? 'locked' : '')} data-p={p[0]} aria-disabled={locked ? 'true' : undefined} aria-pressed={on} onClick={() => { if (!locked) act.perk(p[0]); }}>
              <h3>{p[0]}{PERR[p[0]] && <ErrIcon k={PERR[p[0]]} id="c" />}</h3><span>{p[3]}</span>{PERR[p[0]] && <ErrNote k={PERR[p[0]]} id="c" />}
              <span className="req">Needs: {req}{p[1] > 1 ? ` · up to ${p[1]} ranks over time` : ''}</span>{m.length > 0 && <span className="pill red">Missing: {m.join(', ')}</span>}
            </button>
          );
        }) : <p>No perks match.</p>}
      </div>
    </section>
  );
}

function Pick({ k, opts, label }: { k: string; opts: string[]; label?: string }) {
  return <select data-pick={k} aria-label={label || 'Choose'} value={st.picks[k]} onChange={(e) => act.pick(k, e.target.value)}>{opts.map((o) => <option key={o}>{o}</option>)}</select>;
}

function StepGear() {
  const o = O();
  if (!o) return <section className="step on" data-s="4"><GearIntro /><div className="grid" id="packs"><p>Choose an origin first.</p></div><div id="packitems" /></section>;
  const list = PACKS[o.pack];
  const { pack, P } = itemsFor();
  const noP = robot() && !pack.includes('Arm: Pincer');
  return (
    <section className="step on" data-s="4">
      <GearIntro />
      <div className="grid" id="packs">
        {list.map((p) => (
          <button key={p.n} className={'card ' + (st.pack === p.n ? 'on' : '')} data-pk={p.n} aria-pressed={st.pack === p.n} onClick={() => act.pack(p.n)}>
            <h3>{p.n}{o.pack === 'sm' && <ErrIcon k="nohead" id={'pk' + p.n} />}{p.n === 'Skirmisher' && <ErrIcon k="skirm" id="pk" />}</h3><p className="short">{p.s}</p>
            {o.pack === 'sm' && <ErrNote k="nohead" id={'pk' + p.n} />}{p.n === 'Skirmisher' && <ErrNote k="skirm" id="pk" />}
            <ul>{p.i.map((x, i) => <li key={i}>{typeof x === 'string' ? x : x.p.join(' or ')}</li>)}</ul>
          </button>
        ))}
      </div>
      <div id="packitems">
        {P && <>
          <div className="row2" style={{ marginTop: 18 }}>
            <div className="card"><h3>Your {P.n} kit</h3><ul className="items">{P.i.map((it, i) => typeof it === 'string' ? <li key={i}>{rolled(it)}</li> : <li key={i}>{it.l || 'Choose'}: <Pick k={P.n + ':' + i} opts={it.p} label={it.l} /></li>)}</ul></div>
            <div className="card"><h3>From your tag skills</h3><ul className="items">{
              [...st.tags, freeTag()].filter(Boolean).map((s) => { const t = TAGITEMS[s]; return <li key={s}><b>{s}:</b> {typeof t === 'string' ? rolled(t) : <Pick k={'tag:' + s} opts={t.p} label={s + ' item'} />}</li>; })
            }{![...st.tags, freeTag()].filter(Boolean).length && <li>Tag some skills in step 3 to get extra kit.</li>}</ul></div>
          </div>
          {noP && <div className="note"><b>No pincer arm:</b> you can’t make unarmed attacks, handle objects, or use Lockpick, Repair or Throwing.</div>}
          {robot() && <div className="note">Each weapon arm comes with 20 shots of ammo. Arm weapon stats: 10mm auto pistol (core book p.95), flamer (p.106), laser emitter (p.101); the buzz-saw hits for 3 CD Piercing 1, the pincer for 2 CD.</div>}
          <div className="tools"><button className="btn" id="roll" onClick={act.rollGear}>Roll the dice</button><span className="tn">Settles every “+ CD” amount{needsTrinket() ? ' and rolls a trinket' : ''}.</span></div>
          {needsTrinket() && <>
            <label className="f" htmlFor="trk">Personal trinket — once per quest, a quiet moment with it restores 1 Luck Point</label>
            <div style={{ display: 'flex', gap: 8 }}><input type="text" id="trk" value={st.trinket} placeholder="Describe it, or roll" onChange={(e) => act.setTrinket(e.target.value)} /><button className="btn ghost" id="trroll" onClick={act.rollTrinket}>Roll d20</button></div>
          </>}
        </>}
      </div>
    </section>
  );
}
const GearIntro = () => <><h2>5. Starting gear</h2><p className="lede">Pick one equipment pack for your origin. Where a pack offers a choice, pick from the menu. Your tag skills also give you extra kit. Amounts written like “6 + 3 CD” mean 6 plus a roll of three Combat Dice — hit <b>Roll the dice</b> to settle them. Your starting weapons and armour are equipped for you; you can change them, fit mods and add more in Play mode.</p></>;

function StepReview() {
  return (
    <section className="step on" data-s="5">
      <h2>6. Review</h2>
      <p className="lede">Here is your survivor. Fix anything flagged in red, then start playing. In Play mode you track HP and ammo, fire weapons, manage armour and inventory, level up, and download the PDF sheet.</p>
      <div id="warnB"><Warnings /></div>
      <div className="tools"><button className="btn gold" id="startplay" onClick={act.startPlay}>Start playing</button></div>
      <label className="f" htmlFor="notes2">Background and appearance notes (go on the sheet)</label>
      <textarea id="notes2" placeholder="Where did they grow up? What do they want? What do they look like?" value={st.notes} onChange={(e) => act.setNotes(e.target.value)} />
      <div id="reviewB"><Review /></div>
    </section>
  );
}
export function Warnings() {
  const p = problems(5);
  return p.length ? <div className="note"><b>Still to do</b><ul className="warn">{p.map((x) => <li key={x}>{x}</li>)}</ul></div> : <div className="note"><b>All rules checks pass.</b> Your character is ready.</div>;
}
import { CampCard } from './campaign';
const CampHostBuild = () => <div className="camphost" data-where="build"><CampCard compact /></div>;
