// The whole app: header, stats bar, the current mode's content, and the floating bits.
import { useEffect } from 'react';
import { st, UI, uiReq, startBackground } from '../engine/core';
import { useEngine } from './store';
import { Header, Bar, Footer, Toast, Credits } from './shell';
import { Build } from './build';
import { WeaponRoom } from './weapons';
import { GearRoom } from './armour';
import { StatusRoom } from './status';
import { InvRoom } from './inventory';
import { LevelUp } from './level';
import { Sheet } from './sheet';
import { GmRoom } from './gm';
import { Roller, DiceFab } from './roller';

const LEVEL_LEDE = <p className="lede">Each new level gives you <b>+1 max HP</b>, <b>+1 rank in one skill</b> (up to 6) and <b>one new perk</b>. We step you through each change. Skip anything you'd rather work out yourself — skipped changes are left off the exported sheet, so fill them in by hand.</p>;

function Play() {
  const tab = st.tab || 'weapons';
  const body = {
    weapons: <div id="wpnroom"><WeaponRoom /></div>,
    armour: <div id="armroom"><GearRoom /></div>,
    status: <><h2 className="ph">Status</h2><div id="staroom"><StatusRoom /></div></>,
    inventory: <><h2 className="ph">Inventory</h2><div id="invroom"><InvRoom /></div></>,
    level: <><h2 className="ph">Level up</h2>{LEVEL_LEDE}<LevelUp /></>,
    sheet: <Sheet />,
  }[tab];
  return <section className="panel on" data-p={tab}>{body}</section>;
}

export function App() {
  useEngine();
  useEffect(() => startBackground(), []);
  useEffect(() => {
    const b = document.body.classList;
    b.toggle('icons', !!UI.icons); b.toggle('gm', st.mode === 'gm'); b.toggle('play', st.mode === 'play');
  });
  useEffect(() => {
    if (!uiReq.seq) return;
    if (uiReq.scroll && !uiReq.focus) window.scrollTo(0, 0);
    if (uiReq.focus) { const el = document.getElementById(uiReq.focus); if (el && uiReq.scroll) el.scrollIntoView({ block: 'start' }); }
  }, [uiReq.seq]);
  return (
    <>
      <Header />
      <Bar />
      <main><div className="wrap" id="app">
        {st.mode === 'gm' ? <section className="panel on" data-p="gm"><GmRoom /></section> : st.mode === 'play' ? <Play /> : <Build />}
      </div></main>
      <Credits />
      <Toast />
      <DiceFab />
      <Roller />
      <Footer />
    </>
  );
}
