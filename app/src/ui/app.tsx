// The whole app: header, stats bar, the current mode's content, and the floating bits.
import { useEffect } from 'react';
import { startBackgroundSync } from '../engine/campaign';
import { character, uiPrefs, uiRequest } from '../engine/store';
import { BuildMode } from './build/build-mode';
import { GmMode } from './gm/gm-mode';
import { BuildFooter, Credits, Header, StatsBar, Toast } from './layout/app-shell';
import { ApparelTab } from './play/apparel-tab';
import { InventoryTab } from './play/inventory-tab';
import { LevelUpTab } from './play/level-up-tab';
import { SheetTab } from './play/sheet-tab';
import { StatusTab } from './play/status-tab';
import { WeaponsTab } from './play/weapons-tab';
import { DiceButton, DiceRoller } from './shared/dice-roller';
import { useEngine } from './use-engine';

const LEVEL_UP_INTRO = (
  <p className="lede">
    Each new level gives you <b>+1 max HP</b>, <b>+1 rank in one skill</b> (up to 6) and <b>one new perk</b>.
    We step you through each change. Skip anything you'd rather work out yourself — skipped changes are left
    off the exported sheet, so fill them in by hand.
  </p>
);

function PlayMode() {
  const tab = character.tab || 'weapons';
  const body = {
    weapons: (
      <div id="wpnroom">
        <WeaponsTab />
      </div>
    ),
    armour: (
      <div id="armroom">
        <ApparelTab />
      </div>
    ),
    status: (
      <>
        <h2 className="ph">Status</h2>
        <div id="staroom">
          <StatusTab />
        </div>
      </>
    ),
    inventory: (
      <>
        <h2 className="ph">Inventory</h2>
        <div id="invroom">
          <InventoryTab />
        </div>
      </>
    ),
    level: (
      <>
        <h2 className="ph">Level up</h2>
        {LEVEL_UP_INTRO}
        <LevelUpTab />
      </>
    ),
    sheet: <SheetTab />,
  }[tab];
  return (
    <section className="panel on" data-p={tab}>
      {body}
    </section>
  );
}

export function App() {
  useEngine();
  useEffect(() => startBackgroundSync(), []);
  useEffect(() => {
    const b = document.body.classList;
    b.toggle('icons', !!uiPrefs.icons);
    b.toggle('gm', character.mode === 'gm');
    b.toggle('play', character.mode === 'play');
  });
  useEffect(() => {
    if (!uiRequest.seq) return;
    if (uiRequest.scroll && !uiRequest.focus) window.scrollTo(0, 0);
    if (uiRequest.focus) {
      const el = document.getElementById(uiRequest.focus);
      if (el && uiRequest.scroll) el.scrollIntoView({ block: 'start' });
    }
  }, [uiRequest.seq]);
  return (
    <>
      <Header />
      <StatsBar />
      <main>
        <div className="wrap" id="app">
          {character.mode === 'gm' ? (
            <section className="panel on" data-p="gm">
              <GmMode />
            </section>
          ) : character.mode === 'play' ? (
            <PlayMode />
          ) : (
            <BuildMode />
          )}
        </div>
      </main>
      <Credits />
      <Toast />
      <DiceButton />
      <DiceRoller />
      <BuildFooter />
    </>
  );
}
