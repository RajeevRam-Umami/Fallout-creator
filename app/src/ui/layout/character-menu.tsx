// Header menu: pick up any character from the campaigns this device has joined, without codes.
import { useEffect, useRef, useState } from 'react';
import { actions } from '../../engine/actions';
import { knownCampaigns } from '../../engine/campaign';
import { character } from '../../engine/store';
import { CampaignCharacterList } from '../shared/join-campaign-card';

/** the joined campaign first, then the others this device remembers */
function campaignsOnThisDevice() {
  const list = [...knownCampaigns];
  const s = character.sync;
  if (s && !list.some((c) => c.code === s.code)) list.unshift({ code: s.code, name: s.name || s.code });
  if (s) list.sort((a, b) => +(b.code === s.code) - +(a.code === s.code));
  return list;
}

export function CharacterMenu() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  // close on a tap outside or Escape
  useEffect(() => {
    if (!open) return;
    const outside = (e: Event) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('pointerdown', outside);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', outside);
      document.removeEventListener('keydown', esc);
    };
  }, [open]);
  // a new character on screen closes the menu
  const characterId = character.sync && character.sync.id;
  useEffect(() => setOpen(false), [characterId]);

  const campaigns = campaignsOnThisDevice();
  return (
    <div className="charmenu" ref={ref}>
      <button
        id="charmenu"
        type="button"
        aria-expanded={open}
        aria-controls="charmenu-panel"
        onClick={() => setOpen(!open)}
      >
        Characters <span aria-hidden="true">▾</span>
      </button>
      {open && (
        <div
          className="charmenu-panel"
          id="charmenu-panel"
          role="dialog"
          aria-label="Your campaign characters"
        >
          {campaigns.length ? (
            campaigns.map((c) => (
              <section key={c.code} data-menucamp={c.code}>
                <h3>
                  {c.name} <span className="pill">{c.code}</span>
                </h3>
                <CampaignCharacterList code={c.code} />
              </section>
            ))
          ) : (
            <p className="tn">
              No campaigns on this device yet. Join one with your GM’s code, then your characters show up
              here.
            </p>
          )}
          <button
            className="tagbtn"
            id="charmenu-join"
            onClick={() => {
              setOpen(false);
              actions.goToJoinCampaign();
            }}
          >
            {campaigns.length ? 'Join another campaign' : 'Join a campaign'}
          </button>
        </div>
      )}
    </div>
  );
}
