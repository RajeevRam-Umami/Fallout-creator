// GM → Campaign: create or open a campaign, the roster of players, and sending them loot.
import { useState } from 'react';
import { SPECIAL_LETTERS } from '../../data/attributes';
import { actions } from '../../engine/actions';
import {
  formatTime,
  gmCampaign,
  gmMessage,
  newCampaignCodes,
  remoteLootTarget,
  roster,
  rosterError,
  sendableItemGroups,
} from '../../engine/campaign';
import { currentOrigin } from '../../engine/character';
import { character } from '../../engine/store';
import { ConfirmButton, CopyButton } from '../shared/controls';
import { LabelNote } from '../shared/icons';

/** GM: "give loot and XP to" picker shown on the other GM tabs */
export function LootTargetBar() {
  if (!gmCampaign.code) return null;
  return (
    <div className="card target">
      <label className="f" htmlFor="gtarget" style={{ margin: 0 }}>
        Give loot and XP to
      </label>
      <select
        id="gtarget"
        value={remoteLootTarget() ? gmCampaign.target : 'local'}
        onChange={(e) => actions.setLootTarget(e.target.value, false)}
      >
        <option value="local">
          {character.name
            ? character.name + ' (this device)'
            : 'This device’s character' + (currentOrigin() ? '' : ' (none)')}
        </option>
        {/* the character on this device is already the first option; don't list it twice */}
        {(roster || [])
          .filter((c) => !character.sync || c.id !== character.sync.id)
          .map((c) => (
            <option key={c.id} value={c.id}>
              {(c.name || 'Unnamed') + ' · L' + String((c.data || {}).level || 1)}
            </option>
          ))}
      </select>
    </div>
  );
}

function PlayerCard({ player }: { player: any }) {
  const x = player.data || {},
    id = player.id;
  const [choice, setChoice] = useState('Weapons|' + (sendableItemGroups()[0][1][0] || ''));
  const [q, setQ] = useState('1');
  const stat = (l: string, v: any) => (
    <div key={l}>
      <LabelNote t={l} />
      <b>{String(v)}</b>
    </div>
  );
  return (
    <div className="card pcard" id={'p-' + id}>
      <div className="ghead">
        <h3>{player.name || 'Unnamed'}</h3>
        <span className="pill">L{String(x.level || 1)}</span>
        {player.pending ? (
          <span className="pill gold">
            {player.pending} item{player.pending > 1 ? 's' : ''} on the way
          </span>
        ) : null}
      </div>
      <p className="tn">
        {x.origin || ''} · updated {formatTime(player.updated_at)}
      </p>
      <div className="hpbar">
        <i
          style={{ width: Math.max(0, Math.min(100, ((x.hp || 0) / Math.max(1, x.hpMax || 1)) * 100)) + '%' }}
        />
      </div>
      <div className="fstats">
        {stat('HP', (x.hp ?? '?') + ' / ' + (x.hpMax ?? '?'))}
        {stat('Radiation', x.rads || 0)}
        {stat('Luck', (x.luck ?? '?') + ' / ' + (x.luckMax ?? '?'))}
        {stat('Caps', x.caps ?? 0)}
        {stat('XP', x.xp || 0)}
        {stat('Carry', (x.weight ?? 0) + ' / ' + (x.carry ?? '?') + ' lb')}
      </div>
      {((x.fx || []).length > 0 || (x.addict || []).length > 0) && (
        <p className="tn">
          {(x.fx || []).join(' · ')}
          {(x.addict || []).length ? (
            <>
              {' '}
              · <b style={{ color: 'var(--bad)' }}>Addicted:</b> {x.addict.join(', ')}
            </>
          ) : null}
        </p>
      )}
      <details
        open={gmCampaign.open === player.id}
        data-popen={id}
        onToggle={(e) => actions.setPlayerSheetOpen(id, (e.target as HTMLDetailsElement).open)}
      >
        <summary className="tn" style={{ cursor: 'pointer' }}>
          Full sheet
        </summary>
        {x.special && (
          <div className="bmrow sp">
            {SPECIAL_LETTERS.map((l, i) => (
              <div key={l}>
                <span className="tn">{l}</span>
                <b>{String(Object.values(x.special)[i])}</b>
              </div>
            ))}
          </div>
        )}
        <p className="tn">{(x.skills || []).map((k) => k[0] + ' ' + k[1] + (k[2] ? '★' : '')).join(' · ')}</p>
        <p className="tn">
          <b>Defense</b> {String(x.def ?? '')} · <b>Initiative</b> {String(x.init ?? '')}
          {(x.perks || []).length ? (
            <>
              {' '}
              · <b>Perks</b> {x.perks.join(', ')}
            </>
          ) : null}
        </p>
        {(x.weapons || []).length > 0 && (
          <p className="tn">
            <b>Weapons:</b>{' '}
            {x.weapons
              .map(
                (w) =>
                  w[0] +
                  ' (TN ' +
                  String(w[1]) +
                  ', ' +
                  w[2] +
                  (w[4] ? ', ' + String(w[4]) + ' ammo' : '') +
                  ')',
              )
              .join(' · ')}
          </p>
        )}
        {(x.dr || []).length > 0 && (
          <p className="tn">
            <b>DR phys/energy/rad:</b>{' '}
            {x.dr.map((r) => r[0] + ' ' + r[1] + '/' + r[2] + '/' + String(r[3])).join(' · ')}
          </p>
        )}
        {(x.worn || []).length > 0 && (
          <p className="tn">
            <b>Wearing:</b> {x.worn.join(', ')}
          </p>
        )}
        {(x.inv || []).length > 0 && (
          <p className="tn">
            <b>Inventory:</b> {x.inv.map((i) => i[0] + (i[1] > 1 ? ' ×' + i[1] : '')).join(', ')}
          </p>
        )}
        {(x.ammo || []).length > 0 && (
          <p className="tn">
            <b>Ammo:</b> {x.ammo.map((a) => a[0] + ' ' + a[1]).join(', ')}
          </p>
        )}
      </details>
      <div className="sendrow">
        <select
          id={'ps-' + id}
          aria-label="Item to send"
          value={choice}
          onChange={(e) => setChoice(e.target.value)}
        >
          {sendableItemGroups().map(([g, l]) => (
            <optgroup key={g} label={g}>
              {l.map((n) => (
                <option key={g + n} value={g + '|' + n}>
                  {n}
                </option>
              ))}
            </optgroup>
          ))}
          <optgroup label="Other">
            <option value="Caps|Caps">Caps</option>
            <option value="XP|XP">XP</option>
          </optgroup>
        </select>
        <input
          type="number"
          id={'pq-' + id}
          min="1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Quantity"
          style={{ width: 76 }}
        />
        <button
          className="btn gold"
          data-psend={id}
          onClick={() => actions.sendToPlayer(id, choice, parseInt(q, 10) || 1)}
        >
          Send
        </button>
      </div>
      <div className="tools" style={{ marginTop: 6 }}>
        <button className="tagbtn" data-ptarget={id} onClick={() => actions.setLootTarget(id, true)}>
          {gmCampaign.target === player.id ? 'Loot goes here ✓' : 'Send loot here'}
        </button>
        <ConfirmButton
          className="tagbtn"
          data={{ 'data-prm': id }}
          label="Remove from campaign"
          confirm="Tap again to remove"
          onConfirm={() => actions.removePlayer(id)}
        />
      </div>
    </div>
  );
}

/** GM: the Campaign tab */
/** GM: replace the player code. Everyone is signed out and joins again with the new code. */
function ChangePlayerCode() {
  const [newCode, setNewCode] = useState('');
  return (
    <details id="gchange" style={{ marginTop: 10 }}>
      <summary className="tn" style={{ cursor: 'pointer' }}>
        Change the player code
      </summary>
      <p className="tn">
        Use this if the code got out, or to remove everyone’s access. All players are signed out straight away
        and need the new code to join again; their characters and items stay in the campaign. Your GM code
        doesn’t change.
      </p>
      <div className="addfoe">
        <input
          type="text"
          id="gnewcode"
          placeholder="New code, or leave blank for a random one"
          aria-label="New player code"
          autoCapitalize="characters"
          style={{ textTransform: 'uppercase', flex: '1 1 220px' }}
          maxLength={20}
          value={newCode}
          onChange={(e) => setNewCode(e.target.value)}
        />
        <ConfirmButton
          id="gchangego"
          label="Change code"
          confirm="Tap again: every player is signed out"
          onConfirm={() => {
            actions.changePlayerCode(newCode);
            setNewCode('');
          }}
        />
      </div>
    </details>
  );
}

export function CampaignTab() {
  const [name, setName] = useState(''),
    [code, setCode] = useState(''),
    [gm, setGm] = useState('');
  if (!gmCampaign.code)
    return (
      <>
        <p className="lede">
          Run a shared campaign: players join with a code, their characters appear here live, and you can send
          them items, ammo, caps and XP.
        </p>
        <div className="row2">
          <div className="card">
            <h3>Start a new campaign</h3>
            <input
              type="text"
              id="gname"
              placeholder="Campaign name, e.g. Commonwealth Run"
              maxLength={60}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
            <button
              className="btn gold"
              id="gcreate"
              style={{ marginTop: 8 }}
              onClick={() => actions.createCampaign(name)}
            >
              Create campaign
            </button>
          </div>
          <div className="card">
            <h3>Open your campaign</h3>
            <input
              type="text"
              id="gcode"
              placeholder="Player code"
              autoCapitalize="characters"
              style={{ textTransform: 'uppercase' }}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
            <input
              type="text"
              id="ggm"
              placeholder="GM code (GM-…)"
              autoCapitalize="characters"
              style={{ textTransform: 'uppercase', marginTop: 8 }}
              value={gm}
              onChange={(e) => setGm(e.target.value)}
            />
            <button
              className="btn"
              id="gopen"
              style={{ marginTop: 8 }}
              onClick={() => actions.openCampaign(code, gm)}
            >
              Open
            </button>
          </div>
        </div>
        <div className="card">
          <h3>Joining as a player?</h3>
          <p className="tn">
            You don’t need GM tools. Players join from their own character: on the first Build step, or Play →
            Sheet.
          </p>
          <button className="btn ghost" id="gasplayer" onClick={actions.joinAsPlayer}>
            Join as a player
          </button>
        </div>
        {gmMessage && (
          <p className="note" role="status">
            {gmMessage}
          </p>
        )}
      </>
    );
  return (
    <>
      {newCampaignCodes && (
        <div className="card codes">
          <h3>Campaign created — save these codes</h3>
          <p>
            <span className="tn">Player code (share with players)</span>
            <br />
            <b className="big">{newCampaignCodes.code}</b> <CopyButton v={newCampaignCodes.code} />
          </p>
          <p>
            <span className="tn">GM code (keep secret; you need it on any other device)</span>
            <br />
            <b className="big">{newCampaignCodes.gm_code}</b> <CopyButton v={newCampaignCodes.gm_code} />
          </p>
          <button className="btn ghost" id="gcodesok" onClick={actions.dismissNewCodes}>
            I’ve saved them
          </button>
        </div>
      )}
      <div className="card">
        <div className="ghead">
          <h3>{gmCampaign.name || 'Campaign'}</h3>
          <span className="pill gold">{gmCampaign.code}</span>
        </div>
        <p className="tn">
          Players join from Play mode → Sheet → Join a campaign, using code <b>{gmCampaign.code}</b>.{' '}
          {roster ? roster.length + ' character' + (roster.length === 1 ? '' : 's') + ' joined' : 'Loading…'}
          {gmCampaign.rosterAt ? ' · refreshed ' + formatTime(gmCampaign.rosterAt) : ''}.
        </p>
        {rosterError && (
          <p className="tn" style={{ color: 'var(--bad)' }}>
            {rosterError}
          </p>
        )}
        {gmMessage && (
          <p className="tn" role="status">
            {gmMessage}
          </p>
        )}
        <div className="tools">
          <button className="btn ghost" id="grefresh" onClick={actions.refreshRoster}>
            Refresh
          </button>
          <ConfirmButton
            id="gclose"
            label="Close campaign on this device"
            confirm="Tap again (you’ll need the GM code to reopen)"
            onConfirm={actions.closeCampaign}
          />
        </div>
        <ChangePlayerCode />
      </div>
      <div className="glist">
        {(roster || []).length ? (
          roster.map((c) => <PlayerCard key={c.id} player={c} />)
        ) : (
          <p className="tn">No players yet. Share the player code.</p>
        )}
      </div>
    </>
  );
}
