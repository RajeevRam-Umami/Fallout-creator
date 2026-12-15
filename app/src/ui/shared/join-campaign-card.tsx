// Player side of campaign sync: join a campaign, or pick up a character that's already in one,
// and once joined, the campaign's status and a way to switch character.
import { useEffect, useRef, useState } from 'react';
import { ORIGINS } from '../../data/origins';
import { actions } from '../../engine/actions';
import {
  campaignCharacters,
  campaignInfo,
  campaignMessage,
  formatTime,
  knownCampaigns,
} from '../../engine/campaign';
import { currentOrigin } from '../../engine/character';
import { character, uiRequest } from '../../engine/store';
import { ConfirmButton } from './controls';

// the server has the origin's name; older entries may have its id
const originName = (origin: string | null) => (ORIGINS.find((o) => o.id === origin) || { n: origin || '' }).n;

/** characters already in a campaign, each with a button to play it on this device */
export function CampaignCharacterList({ code }: { code: string }) {
  const list = campaignCharacters[code];
  // fetch fresh each time the list is shown
  useEffect(() => {
    actions.showCampaignCharacters(code);
  }, [code]);
  if (list === undefined || typeof list === 'string')
    return (
      <p className="tn" role="status">
        {typeof list === 'string' ? list : 'Loading…'}
      </p>
    );
  const playingId = character.sync && character.sync.code === code ? character.sync.id : null;
  // switching away from a character that isn't saved in a campaign would lose it, so that needs a second tap
  const unsaved = !character.sync && !!currentOrigin();
  return (
    <ul className="items camplist">
      {list.length === 0 && <li className="tn">No characters in this campaign yet.</li>}
      {list.map((c) => (
        <li key={c.id}>
          <span>
            <b>{c.name || 'Unnamed'}</b>{' '}
            <span className="tn">
              {[c.level ? 'Level ' + c.level : '', originName(c.origin)].filter(Boolean).join(' · ')}
            </span>
          </span>
          {c.id === playingId ? (
            <span className="pill gold">Playing now</span>
          ) : !c.can_open ? (
            <span className="tn">Open it once on its own device to make it available here.</span>
          ) : unsaved ? (
            <ConfirmButton
              className="tagbtn"
              data={{ 'data-playas': c.id }}
              label={'Play as ' + (c.name || 'Unnamed')}
              confirm="Tap again: replaces the character on screen"
              onConfirm={() => actions.playCampaignCharacter(code, c.id)}
            />
          ) : (
            <button
              className="tagbtn"
              data-playas={c.id}
              onClick={() => actions.playCampaignCharacter(code, c.id)}
            >
              Play as {c.name || 'Unnamed'}
            </button>
          )}
        </li>
      ))}
    </ul>
  );
}

/** campaigns this device has been in: pick up a character there, or join with the one on screen */
function KnownCampaigns() {
  const [openCode, setOpenCode] = useState('');
  if (!knownCampaigns.length) return null;
  return (
    <div className="known">
      <p className="tn">
        <b>Your campaigns on this device</b>
      </p>
      {knownCampaigns.map((c) => (
        <details
          key={c.code}
          data-known={c.code}
          open={openCode === c.code}
          onToggle={(e) => {
            const isOpen = (e.target as HTMLDetailsElement).open;
            if (isOpen) setOpenCode(c.code);
            else if (openCode === c.code) setOpenCode('');
          }}
        >
          <summary>
            {c.name} <span className="pill">{c.code}</span>
          </summary>
          {openCode === c.code && <CampaignCharacterList code={c.code} />}
          <div className="tools">
            {currentOrigin() && (
              <button className="tagbtn" data-joinknown={c.code} onClick={() => actions.joinCampaign(c.code)}>
                Join with {character.name || 'this character'}
              </button>
            )}
            <button className="tagbtn" data-forget={c.code} onClick={() => actions.forgetCampaign(c.code)}>
              Forget on this device
            </button>
          </div>
        </details>
      ))}
    </div>
  );
}

/** player side: join form, or the joined campaign's status */
export function JoinCampaignCard({ compact }: { compact?: boolean }) {
  const [code, setCode] = useState('');
  const [listedCode, setListedCode] = useState('');
  const [switchOpen, setSwitchOpen] = useState(false);
  const [open, setOpen] = useState(!!campaignMessage || knownCampaigns.length > 0 || !!character.kickedFrom);
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (uiRequest.open === 'join') {
      setOpen(true);
      setTimeout(() => {
        ref.current?.scrollIntoView({ block: 'center' });
        ref.current?.focus();
      }, 0);
    }
  }, [uiRequest.seq]);
  useEffect(() => {
    if (campaignMessage) setOpen(true);
  }, [campaignMessage]);
  const s = character.sync;
  if (!s) {
    const typedCode = code.trim().toUpperCase();
    const kicked = character.kickedFrom;
    const form = (
      <>
        {kicked && (
          <p className="note" id="campkicked">
            Your GM changed the code for <b>{kicked.name}</b>, so you’ve been signed out. Ask them for the new
            code and join again below: you’ll carry on as {character.name || 'this character'}.
          </p>
        )}
        <KnownCampaigns />
        <div className="addfoe">
          <input
            ref={ref}
            type="text"
            id="campcode"
            placeholder="e.g. FROS-7Q2K"
            autoComplete="off"
            autoCapitalize="characters"
            style={{ textTransform: 'uppercase', flex: '1 1 180px' }}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
          <button className="btn gold" id="campjoin" onClick={() => actions.joinCampaign(code)}>
            Join
          </button>
          <button className="btn ghost" id="campshow" onClick={() => setListedCode(typedCode)}>
            Pick an existing character
          </button>
        </div>
        {listedCode && listedCode === typedCode && <CampaignCharacterList code={listedCode} />}
        {campaignMessage && (
          <p className="tn" role="status">
            {campaignMessage}
          </p>
        )}
      </>
    );
    if (compact)
      return (
        <details
          className="card camp"
          id="campcard"
          open={open}
          onToggle={(e) => setOpen((e.target as HTMLDetailsElement).open)}
        >
          <summary>
            <b>Playing in a campaign?</b> Join with your GM’s code, or pick up your character
          </summary>
          <p className="tn">
            Join and your character syncs as you build it, so the GM can see your sheet and send you items.
            Already in a campaign? Pick your character and carry on, on any device. You can also do this later
            from Play → Sheet.
          </p>
          {form}
        </details>
      );
    return (
      <div className="card camp" id="campcard">
        <h3>Join a campaign</h3>
        <p className="tn">
          Got a code from your GM? Join and your character syncs automatically, so the GM can see your sheet
          and send you items. Already in the campaign? Pick your character to carry on with it here.
        </p>
        {form}
      </div>
    );
  }
  const party = (campaignInfo && campaignInfo.players) || [];
  return (
    <div className="card camp" id="campcard">
      <div className="ghead">
        <h3>{s.name || 'Campaign'}</h3>
        <span className="pill gold">{s.code}</span>
      </div>
      <p className="tn">
        {s.err ? (
          <b style={{ color: 'var(--bad)' }}>Not synced: {s.err}</b>
        ) : s.last ? (
          'Synced at ' + formatTime(s.last) + '. Changes sync automatically.'
        ) : (
          'Syncing…'
        )}
      </p>
      {party.length > 0 && (
        <p className="tn">
          Party:{' '}
          {party.map((p) => (p.name || 'Unnamed') + (p.level ? ' (L' + p.level + ')' : '')).join(' · ')}
        </p>
      )}
      {(character.giftLog || []).length > 0 && (
        <p className="tn">
          From the GM:{' '}
          {(character.giftLog || [])
            .slice(0, 5)
            .map((g) => g.m)
            .join(' · ')}
        </p>
      )}
      {campaignMessage && (
        <p className="tn" role="status">
          {campaignMessage}
        </p>
      )}
      <details
        id="campswitch"
        open={switchOpen}
        onToggle={(e) => setSwitchOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary className="tn">Switch to another character in this campaign</summary>
        {switchOpen && <CampaignCharacterList code={s.code} />}
      </details>
      <div className="tools">
        <button className="btn ghost" id="campsync" onClick={actions.syncNow}>
          Sync now
        </button>
        <ConfirmButton
          id="campleave"
          label="Leave campaign"
          confirm="Tap again to leave"
          onConfirm={actions.leaveCampaign}
        />
      </div>
    </div>
  );
}
