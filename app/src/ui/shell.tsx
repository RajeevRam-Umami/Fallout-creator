// Header (mode buttons, icon toggle, steps/tabs), the stats bar, the build footer, toast and credits.
import { st, d, O, curHP, luckCur, act, STEPS, TABS, GMC, level, xpFor, problems, UI, toastMsg, flashIdx } from '../engine/core';
import { tabIcon, Ic } from './icons';
import { Stepper } from './common';

export function Header() {
  const gm = st.mode === 'gm', play = st.mode === 'play';
  const lvReady = O() && st.xp >= xpFor(level() + 1) && !st.lu;
  let title: string, sub: string, mode;
  if (gm) {
    title = 'GM tools'; sub = 'Every roll table in the core rulebook, grouped by use. Roll, or tap a row to pick it.';
    mode = <button id="gmback" onClick={act.gmBack}>{st.gmPrev === 'play' ? 'Back to ' + (st.name || 'character') : 'Back to building'}</button>;
  } else if (play) {
    title = st.name || 'Unnamed survivor'; sub = `Level ${level()} ${O() ? O().n : ''}${st.concept ? ' · ' + st.concept : ''}`;
    mode = <><button id="gmopen" onClick={act.gmOpen}>GM tools</button><button id="editchar" onClick={act.editChar}>Edit character</button></>;
  } else {
    title = st.played ? 'Edit ' + (st.name || 'your character') : 'Build your wasteland survivor';
    sub = st.played ? 'Changing level 1 choices. Anything you gained by levelling up stays applied on top.' : 'A guided Fallout 2d20 character creator. Every choice explains what it does at the table, the numbers update as you go, and at the end you play your character here or take a fillable PDF sheet.';
    mode = <>{st.played ? <button id="toplay" onClick={act.toPlay}>Back to playing</button> : null}<button id="gmopen" onClick={act.gmOpen}>GM tools</button><button id="loadhdr" onClick={act.loadHeader}>Load a saved character</button></>;
  }
  const label = `Icons ${UI.icons ? 'on' : 'off'}`;
  return (
    <header><div className="wrap">
      <div className="mode">{mode}<button id="icontoggle" type="button" title="Show icons and colour-coded indicators" aria-pressed={UI.icons ? 'true' : 'false'} onClick={act.toggleIcons}><Ic k="star" />{label}</button></div>
      <h1 id="htitle">{title}</h1>
      <p id="hsub">{sub}</p>
      <p className="errleg" style={{ margin: '-6px 0 12px', fontSize: 14 }}><span className="info" style={{ margin: '0 6px 0 0', background: 'var(--gold)', color: '#1b2a44' }} aria-hidden="true">i</span>Marks rules that Modiphius’s official errata changed from the first printing. Tap it to see what changed.</p>
      <nav className="steps" id="steps" aria-label="Sections">
        {gm ? GMC.map(([k, l]) => <button key={k} data-gtab={k} className={(st.gmTab || 'loot') === k ? 'on' : ''} onClick={() => act.gmTab(k)}>{tabIcon(k)}{l}</button>)
          : play ? TABS.map(([k, l]) => <button key={k} data-tab={k} className={(st.tab || 'weapons') === k ? 'on' : ''} onClick={() => act.tab(k)}>{tabIcon(k)}{l}{k === 'level' && (lvReady || st.lu) ? <span className="dot" aria-label="ready" /> : null}</button>)
            : STEPS.map((s, i) => <button key={s} data-go={i} className={[i === st.step ? 'on' : '', i < st.step ? 'done' : ''].filter(Boolean).join(' ') || undefined} onClick={() => act.go(i)}>{i + 1}. {s}</button>)}
      </nav>
    </div></header>
  );
}

export function Bar() {
  const D = d();
  const items: [string, any, string][] = [['HP', (st.hpCur != null || st.rads) ? curHP() + '/' + D.hp : D.hp, 'Current / max HP (END + LCK)'], ['Defense', D.def, 'How hard you are to hit'], ['Initiative', D.init, 'PER + AGI'], ['Carry', D.enc.lvl ? Math.round(D.enc.w) + '/' + D.carry + ' lb' : D.carry + ' lb', D.enc.lvl ? D.enc.txt : '150 + STR × 10'], ['Melee bonus', D.melee ? '+' + D.melee + ' CD' : '—', 'From STR 7+'], ['Luck Points', D.luck, 'Spend on re-rolls']];
  const stat = ([l, v, t]: [string, any, string]) => <div key={l} className="stat" title={t}><b>{String(v)}</b><StatLabel text={l} /></div>;
  if (st.mode === 'play' && O()) {
    const lc = luckCur();
    const box = (i: number, label: string, kw: string, body: any) => <div className={flashIdx === i ? 'flash' : undefined}><StatLabel text={label} kw={kw} />{body}</div>;
    return (
      <div className="bar"><div className="wrap" id="bar">
        <div className="status" style={{ gridColumn: '1/-1' }}>
          {box(0, `HP · max ${D.hp}`, 'hp', <Stepper value={curHP()} outLabel={`HP ${curHP()} of ${D.hp}`} onDown={() => act.hp(-1)} onUp={() => act.hp(1)} downLabel="Lose 1 HP" upLabel="Heal 1 HP" data={{ down: { 'data-hp': '-1' }, up: { 'data-hp': '1' } }} />)}
          {box(1, 'Radiation', 'radiation', <Stepper value={st.rads || 0} onDown={() => act.rad(-1)} onUp={() => act.rad(1)} downLabel="Remove 1 radiation" upLabel="Take 1 radiation" data={{ down: { 'data-rad': '-1' }, up: { 'data-rad': '1' } }} />)}
          {box(2, `Luck · max ${D.luck}`, 'luck', <Stepper value={lc} outLabel={`Luck Points ${lc} of ${D.luck}`} onDown={() => act.luck(-1)} onUp={() => act.luck(1)} downLabel="Spend 1 Luck Point" upLabel="Regain 1 Luck Point" data={{ down: { 'data-luck': '-1' }, up: { 'data-luck': '1' } }} />)}
        </div>
        {items.slice(1).filter((x) => x[0] !== 'Luck Points').map(stat)}
      </div></div>
    );
  }
  return <div className="bar"><div className="wrap" id="bar">{items.map(stat)}</div></div>;
}
import { KW, kwKey } from '../engine/core';
import { Short } from './icons';
/** stat label: icon + short form when icons are on */
function StatLabel({ text, kw }: { text: string; kw?: string }) {
  const k = kw || kwKey(text);
  if (!k || !KW[k]) return <span>{text}</span>;
  const [i, c] = KW[k];
  return <span className={'k-' + c}><Ic k={i} />{kw && text.includes('·') ? text : <Short text={text} />}</span>;
}

export function Footer() {
  if (st.mode !== 'build') return null;
  return (
    <div className="foot"><div className="wrap">
      <button className="btn ghost" id="back" disabled={st.step === 0} onClick={act.back}>Back</button>
      <span className="msg" id="msg">{problems(st.step)[0] || ''}</span>
      <button className="btn gold" id="next" onClick={act.next}>{st.step === 5 ? 'Start playing' : 'Next'}</button>
    </div></div>
  );
}
export const Toast = () => <div id="toast" role="status" aria-live="polite" className={toastMsg ? 'show' : undefined}>{toastMsg}</div>;
export const Credits = () => (
  <p className="credits wrap">Icons from <a href="https://game-icons.net" target="_blank" rel="noopener">game-icons.net</a> by Lorc, Delapouite, sbed and Carl Olsen, licensed <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC BY 3.0</a>. Fallout is © Bethesda; the 2d20 rules are © Modiphius. This is an unofficial fan tool.</p>
);
