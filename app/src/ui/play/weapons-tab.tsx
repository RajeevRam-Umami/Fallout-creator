// Play → Weapons: weapon cards (to hit, damage, mods, ammo, gun bash) and the ammo table.
import { useEffect, useState } from 'react';
import { WEAPON_ERRATA } from '../../data/errata';
import { WEAPON_MODS, WEAPON_MOD_SLOTS } from '../../data/weapon-mods';
import { QUALITY_DESCRIPTIONS, ROBOT_ARM_WEAPONS, WEAPONS, WEAPON_VARIANTS } from '../../data/weapons';
import { actions } from '../../engine/actions';
import { attribute, currentOrigin, perkRank, skillRank } from '../../engine/character';
import { character, uiRequest } from '../../engine/store';
import {
  ammoCount,
  ammoTypes,
  describeModEffect,
  qualityTooltip,
  startingAmmo,
  syncStartingWeapons,
  weaponInventory,
  weaponMessages,
  weaponStats,
} from '../../engine/weapons';
import { ErrataIcons, ErrataNotes, NumberField } from '../shared/controls';
import { GameIcon, KeywordText, Pill } from '../shared/icons';

const qKey = (x: string) => (/^Piercing/.test(x) ? 'Piercing' : x);

function WeaponCard({ weaponItem }: { weaponItem: any }) {
  const weapon = weaponStats(weaponItem),
    on = !!character.weq[weaponItem.id],
    wm = WEAPON_MOD_SLOTS[weaponItem.n],
    mods = character.wmods[weaponItem.id] || {},
    nm = Object.values(mods).filter(Boolean).length;
  const perkNeed = weapon.perks
    .flatMap((p) => p.split(', '))
    .filter((p) => {
      const m = p.match(/^(.*) (\d)$/);
      return m && perkRank(m[1]) < +m[2];
    });
  const fav = !!(character.fav || {})[weaponItem.id],
    stashed = !!(character.stash || {})[weaponItem.id];
  const errs = (WEAPON_ERRATA[weaponItem.n] || []).concat(
    weaponItem.label === 'Skirmisher Pipe Rifle' ? ['skirm'] : [],
  );
  const manual = !!character.ammoManual;
  let ammoUI = null;
  if (weapon.ammo && weapon.ranged) {
    const left = ammoCount(weapon.ammo),
      ext = Math.min(+(character.wext || {})[weaponItem.id] || 0, +weapon.fr || 0),
      per = weapon.gat ? 10 : weapon.shots,
      cost = per * (1 + ext),
      thrown = ['Throwing', 'Explosives'].includes(weapon.sk);
    ammoUI = (
      <>
        <div className="ammo">
          <span>
            <b>{weapon.ammo}</b>: {left} left
            {weapon.gat ? ' (10 per burst)' : weapon.shots > 1 ? ' (' + weapon.shots + ' per attack)' : ''}
          </span>
          {!thrown && +weapon.fr > 0 && (
            <span className="stepper">
              <button
                data-wx={weaponItem.id}
                data-v="-1"
                disabled={ext <= 0}
                aria-label="Fewer extra shots"
                onClick={() => actions.adjustExtraShots(weaponItem.id, -1)}
              >
                −
              </button>
              <span className="tn">
                +{ext} extra = <b>{weapon.total + ext * (weapon.gat ? 2 : 1)} CD</b>
              </span>
              <button
                data-wx={weaponItem.id}
                data-v="1"
                disabled={ext >= +weapon.fr}
                aria-label="More extra shots"
                onClick={() => actions.adjustExtraShots(weaponItem.id, 1)}
              >
                +
              </button>
            </span>
          )}
          {!manual && (
            <button
              className="btn"
              style={{ minHeight: 40 }}
              data-fire={weaponItem.id}
              disabled={left < cost}
              onClick={() => actions.fireWeapon(weaponItem.id)}
            >
              {thrown ? 'Throw' : 'Fire'} (uses {cost})
            </button>
          )}
        </div>
        {weaponMessages[weaponItem.id] && (
          <p className="tn" role="status">
            {weaponMessages[weaponItem.id]}
          </p>
        )}
      </>
    );
  }
  const b = weapon.bash;
  const explained = [...new Set([...weapon.effs, ...weapon.q])].filter((x) => QUALITY_DESCRIPTIONS[qKey(x)]);
  return (
    <div className={'wcard ' + (on ? 'on' : '') + (stashed ? ' stashed' : '')}>
      <div className="wact">
        <button
          className={'favbtn' + (fav ? ' on' : '')}
          data-wfav={weaponItem.id}
          aria-pressed={fav}
          aria-label={(fav ? 'Remove from' : 'Add to') + ' favourites'}
          title="Favourite"
          onClick={() => actions.toggleFavourite(weaponItem.id)}
        >
          {fav ? '★' : '☆'}
        </button>
        <button
          className="tagbtn"
          data-wroll={weaponItem.id}
          onClick={() => actions.rollWeaponAttack(weaponItem.id)}
        >
          <GameIcon k="d20" cls="gi" />
          Roll
        </button>
      </div>
      <label className="wtop">
        <input
          type="checkbox"
          data-weq={weaponItem.id}
          checked={on}
          onChange={(e) => actions.setWeaponEquipped(weaponItem.id, e.target.checked)}
        />
        <span>
          <b>{weapon.name}</b>
          {stashed && (
            <>
              {' '}
              <Pill text="stashed" />
            </>
          )}
          <ErrataIcons ks={errs} id={weaponItem.id} /> <span className="pill">{weapon.sk}</span>
          {on && <Pill text="equipped" className="gold" />}
        </span>
      </label>
      <ErrataNotes ks={errs} id={weaponItem.id} />
      <div className="wrow">
        <div>
          <span className="tn">To hit</span>
          <b className="big">TN {weapon.tn}</b>
          <span className="tn">
            {weapon.a} {weapon.av} + {weapon.sk} {weapon.r}
            {weapon.tag ? ' · tagged' : ''}
          </span>
          <span className="tn">
            Crit on {weapon.crit === 1 ? '1' : '1–' + weapon.crit} · complication on{' '}
            {weapon.comp === 20 ? '20' : weapon.comp + '–20'}
          </span>
        </div>
        <div>
          <span className="tn">Damage</span>
          <b className="big">{weapon.total} CD</b>
          <span className="tn">
            {weapon.parts
              .map(
                ([v, w]) => (w === 'base' ? '' : v < 0 ? '' : '+') + v + (w === 'base' ? ' base' : ' ' + w),
              )
              .join(' ')}
          </span>
          <span className="tn">
            <KeywordText text={weapon.ty} />
            {weapon.fr !== '' ? ' · Fire Rate ' + weapon.fr : ''}
            {weapon.rg ? ' · range ' + weapon.rg : ''}
          </span>
        </div>
      </div>
      <div>
        {weapon.effs.map((e) => (
          <Pill key={'e' + e} text={e} className="gold" title={qualityTooltip(e)} />
        ))}
        {weapon.q.map((x) => (
          <Pill key={'q' + x} text={x} title={qualityTooltip(x)} />
        ))}
      </div>
      {ammoUI}
      {b && (
        <div className="bash">
          <b>{b.n}</b> <span className="tn">(Melee Weapons)</span> · TN <b>{b.tn}</b> · <b>{b.dmg} CD</b>{' '}
          <span className="tn">{b.parts}</span>{' '}
          {b.eff.map((e) => (
            <Pill key={e} text={e} className="gold" title={qualityTooltip(e)} />
          ))}{' '}
          <span className="tn">
            · STR {attribute('STR')} + Melee {skillRank('Melee Weapons')}
            {b.comp < 20 ? ' · complication on 19–20' : ''}
          </span>
        </div>
      )}
      {wm && (
        <details
          className="mods"
          open={character.wopen === weaponItem.id}
          data-wo={weaponItem.id}
          onToggle={(e) => actions.setWeaponModsOpen(weaponItem.id, (e.target as HTMLDetailsElement).open)}
        >
          <summary>Mods ({nm} fitted)</summary>
          {Object.entries(wm[1] as Record<string, string[]>).map(([sl, list]) => (
            <div key={sl}>
              <label className="f" style={{ marginTop: 6 }}>
                {sl}
              </label>
              <select
                data-wmod={weaponItem.id}
                data-slot={sl}
                value={mods[sl] || ''}
                onChange={(e) => actions.setWeaponMod(weaponItem.id, sl, e.target.value)}
              >
                <option value="">— none —</option>
                {list
                  .filter((m) => WEAPON_MODS[wm[0] + ':' + m])
                  .map((m) => {
                    const M = WEAPON_MODS[wm[0] + ':' + m];
                    return (
                      <option key={m} value={m}>
                        {m} — {describeModEffect(M.e)}
                        {M.k ? ' · needs ' + M.k + ' to fit' : ''}
                      </option>
                    );
                  })}
              </select>
            </div>
          ))}
          {weaponItem.n === 'Pipe Bolt-Action' && (
            <p className="tn">A pipe bolt-action can’t have both a grip and a stock.</p>
          )}
          {weaponItem.n === 'Laser Musket' && <p className="tn">The muzzle slot needs a bracketed barrel.</p>}
          {perkNeed.length > 0 && (
            <p className="tn">
              To fit these mods yourself you’d need {[...new Set(perkNeed)].join(', ')}. Finding or buying a
              weapon that already has them is fine.
            </p>
          )}
        </details>
      )}
      {weapon.gained.length > 0 && <p className="tn">From your perks: {weapon.gained.join(', ')}</p>}
      {explained.length > 0 && (
        <details className="tn">
          <summary>What these mean</summary>
          <ul>
            {explained.map((x) => (
              <li key={x}>
                <b>{x}</b>: {QUALITY_DESCRIPTIONS[qKey(x)]}
              </li>
            ))}
          </ul>
        </details>
      )}
      {weapon.sit.length > 0 && (
        <p className="tn">
          <b>Situational:</b> {weapon.sit.join(' · ')}
        </p>
      )}
      {(weapon.note || weaponItem.vnote) && (
        <p className="tn">{[weaponItem.vnote, weapon.note].filter(Boolean).join(' ')}</p>
      )}
      {!on && (
        <>
          <button
            className="tagbtn"
            data-stash={weaponItem.id}
            onClick={() => actions.toggleStash(weaponItem.id)}
          >
            {stashed ? 'Take from stash' : 'Stash'}
          </button>{' '}
        </>
      )}
      {!weaponItem.kit && (
        <button
          className="tagbtn"
          data-wrm={weaponItem.id}
          onClick={() => actions.removeWeapon(weaponItem.id)}
        >
          Remove
        </button>
      )}
    </div>
  );
}

function AddWeaponForm() {
  const groups = [
    'Small Guns',
    'Energy Weapons',
    'Big Guns',
    'Melee Weapons',
    'Unarmed',
    'Throwing',
    'Explosives',
  ].map(
    (g) =>
      [
        g,
        Object.keys(WEAPONS).filter(
          (n) =>
            WEAPONS[n][0] === g && !ROBOT_ARM_WEAPONS[n] && n !== 'Unarmed Strike' && !WEAPON_VARIANTS[n],
        ),
      ] as [string, string[]],
  );
  const [sel, setSel] = useState(groups[0][1][0]);
  return (
    <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
      <select
        id="wsel"
        aria-label="Weapon to add"
        style={{ flex: '1 1 240px' }}
        value={sel}
        onChange={(e) => setSel(e.target.value)}
      >
        {groups.map(([g, l]) => (
          <optgroup key={g} label={g}>
            {l.map((n) => (
              <option key={n}>{n}</option>
            ))}
          </optgroup>
        ))}
      </select>
      <button className="btn" id="wgo" onClick={() => actions.addWeapon(sel)}>
        Add weapon
      </button>
    </div>
  );
}

function ResetAmmoButton() {
  const [state, setState] = useState<'' | 'done' | 'same'>('');
  useEffect(() => {
    if (!state) return;
    const t = setTimeout(() => setState(''), 1400);
    return () => clearTimeout(t);
  }, [state]);
  return (
    <button
      className={'btn ghost' + (state ? ' pressed' : '')}
      id="amreset"
      onClick={() => setState(actions.resetAmmo() ? 'done' : 'same')}
    >
      {state === 'done'
        ? 'Ammo reset ✓'
        : state === 'same'
          ? 'Already at starting ammo ✓'
          : 'Reset to starting ammo'}
    </button>
  );
}

export function WeaponsTab() {
  useEffect(() => {
    if (uiRequest.focus === 'weapons') document.getElementById('weapons')?.scrollIntoView({ block: 'start' });
  }, [uiRequest.seq]);
  if (!currentOrigin()) return null;
  syncStartingWeapons();
  const weaponItems = weaponInventory(),
    manual = !!character.ammoManual,
    types = ammoTypes(),
    un = startingAmmo().un;
  const sorted = weaponItems
    .slice()
    .sort((a, b) => +!!(character.fav || {})[b.id] - +!!(character.fav || {})[a.id]);
  return (
    <>
      <div className="card" style={{ margin: '12px 0' }} id="weapons">
        <h3>Weapons</h3>
        <p className="tn">
          Tick the weapons you carry ready to use. To hit is the target number for 2d20: each die at or under
          it is a success, and you usually need as many successes as the target’s Defense (1 or 2), plus 1 for
          each range step away from the weapon’s ideal range. Damage already includes your Strength, traits,
          perks and mods. Any gun can also be swung as a club — that’s the gun bash line.
        </p>
        <div className="wlist">
          {sorted.map((i) => (
            <WeaponCard key={i.id} weaponItem={i} />
          ))}
        </div>
        <AddWeaponForm />
      </div>
      <div className="card" style={{ margin: '12px 0' }} id="ammo">
        <h3>
          Ammo{' '}
          <span className={'pill ' + (manual ? '' : 'gold')} style={{ verticalAlign: 'middle' }}>
            {manual ? 'Manual tracking' : 'Auto-tracking on'}
          </span>
        </h3>
        <p className="tn">
          Each attack uses 1 shot; you can spend extra shots, up to the Fire Rate, for +1 CD each. Thrown
          weapons and grenades use up the item.
        </p>
        <label className="switch">
          <input
            type="checkbox"
            role="switch"
            id="amauto"
            checked={!manual}
            aria-checked={!manual}
            onChange={(e) => actions.setAmmoAutoTracking(e.target.checked)}
          />
          <span className="track" aria-hidden="true" />
          <span>
            <b>Track ammo automatically: {manual ? 'Off' : 'On'}</b>
            <br />
            <span className="tn">
              {manual
                ? 'Fire buttons are hidden. Change counts yourself below.'
                : 'Fire buttons take shots off your counts.'}
            </span>
          </span>
        </label>
        {character.lastShot && !manual && (
          <p className="note">
            Last shot: {character.lastShot.name} used {character.lastShot.cost} {character.lastShot.t}.{' '}
            <button className="tagbtn" id="amundo" onClick={actions.undoLastShot}>
              Undo
            </button>
          </p>
        )}
        <div className="scroll">
          <table>
            <tbody>
              <tr>
                <th>Type</th>
                <th>Count</th>
                <th></th>
              </tr>
              {types.length ? (
                types.map((t) => (
                  <tr key={t} className={(character.amFlash || []).includes(t) ? 'rowflash' : undefined}>
                    <td>
                      {t}
                      {un[t] && (
                        <>
                          {' '}
                          <span className="tn">(dice not rolled yet)</span>
                        </>
                      )}
                    </td>
                    <td>
                      <NumberField
                        min="0"
                        inputMode="numeric"
                        data-amset={t}
                        value={ammoCount(t)}
                        onCommit={(n) => actions.setAmmoCount(t, n)}
                        style={{ width: 90 }}
                      />
                    </td>
                    <td style={{ whiteSpace: 'nowrap' }}>
                      <button
                        className="tagbtn"
                        data-amd={t}
                        data-v="-1"
                        onClick={() => actions.adjustAmmo(t, -1)}
                      >
                        −1
                      </button>{' '}
                      <button
                        className="tagbtn"
                        data-amd={t}
                        data-v="1"
                        onClick={() => actions.adjustAmmo(t, 1)}
                      >
                        +1
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={3}>No ammo yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="tools" style={{ marginTop: 8 }}>
          <ResetAmmoButton />
        </div>
      </div>
    </>
  );
}
