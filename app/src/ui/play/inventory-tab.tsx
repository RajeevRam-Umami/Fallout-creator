// Play → Items: health shortcuts, caps, carry weight, active effects and the inventory table.
import { Fragment, useState } from 'react';
import { ITEMS, ITEM_CATEGORIES } from '../../data/items';
import { actions } from '../../engine/actions';
import { currentOrigin, derivedStats, isRobot } from '../../engine/character';
import {
  activeEffects,
  currentCaps,
  currentHP,
  encumbrance,
  inventoryMessage,
  itemInventory,
  itemWeight,
  weightInfo,
} from '../../engine/inventory';
import { isPowerArmourPowered } from '../../engine/power-armour';
import { character } from '../../engine/store';
import { NumberField, PressButton } from '../shared/controls';
import { Pill } from '../shared/icons';

const DR_TYPE_NAMES: Record<string, string> = { p: 'physical', e: 'energy', r: 'radiation' };
const eff = (x) => {
  const e = x.e,
    o: string[] = [];
  if (e.hp) o.push('+' + e.hp + ' HP');
  if (e.rh) o.push('−' + e.rh + ' rads');
  if (e.mhp) o.push('+' + e.mhp + ' max HP');
  if (e.dr) Object.entries(e.dr).forEach(([k, v]) => o.push('+' + v + ' ' + DR_TYPE_NAMES[k] + ' DR'));
  if (e.cd) o.push('+' + e.cd + ' CD all attacks');
  if (e.mcd) o.push('+' + e.mcd + ' CD melee');
  if (e.carry) o.push('+' + e.carry + ' lb carry');
  if (e.pack) o.push('+' + e.pack + '×STR carry');
  if (e.note) o.push(e.note);
  if (e.cure) o.push('cures addictions');
  if (e.irr) o.push('irradiated');
  if (e.alc) o.push('alcoholic');
  if (e.add) o.push('addictive ' + e.add);
  return o.join(' · ');
};

function ItemRow({ item }: { item: any }) {
  const rob = isRobot(),
    x = item.it,
    cons = x && x.cat !== 'tool',
    tool = x && x.cat === 'tool',
    sh = !!(character.stash || {})[item.id];
  const can = !sh && cons && item.q > 0 && (rob ? x.e.robot : !x.e.robot),
    teq = tool && (character.tooleq || {})[item.id] !== false;
  return (
    <tr className={sh ? 'stashed' : undefined}>
      <td>
        <b>{item.n}</b>
        {sh && (
          <>
            {' '}
            <Pill text="stashed" />
          </>
        )}
        {item.noirr && (
          <>
            {' '}
            <Pill text="not irradiated" />
          </>
        )}
        {item.un && (
          <>
            {' '}
            <span className="tn">(roll dice in Gear)</span>
          </>
        )}
        <br />
        <span className="tn">
          {x
            ? ITEM_CATEGORIES[x.cat] + (x.e.dur && cons ? ' · ' + x.e.dur : '') + ' · ' + (eff(x) || '—')
            : item.note || 'Custom item'}{' '}
          · {itemWeight(item) ? itemWeight(item) + ' lb' : '<1 lb'}
        </span>
      </td>
      <td style={{ whiteSpace: 'nowrap' }}>
        <span className="stepper">
          <button
            data-iq={item.id}
            data-v="-1"
            disabled={item.q <= 0}
            aria-label={'One fewer ' + item.n}
            onClick={() => actions.adjustItemQuantity(item.id, -1)}
          >
            −
          </button>
          <output>{item.q}</output>
          <button
            data-iq={item.id}
            data-v="1"
            aria-label={'One more ' + item.n}
            onClick={() => actions.adjustItemQuantity(item.id, 1)}
          >
            +
          </button>
        </span>
      </td>
      <td>
        {cons && (
          <button
            className="btn"
            style={{ minHeight: 40, padding: '0 14px' }}
            data-use={item.id}
            disabled={!can}
            onClick={() => actions.useItem(item.id)}
          >
            {x.cat === 'food' ? 'Eat' : x.cat === 'drink' ? 'Drink' : 'Use'}
          </button>
        )}
        {tool && (x.e.pack || x.e.note) && (
          <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontSize: 14 }}>
            <input
              type="checkbox"
              data-teq={item.id}
              checked={teq}
              onChange={(e) => actions.setToolEquipped(item.id, e.target.checked)}
              style={{ width: 22, height: 22 }}
            />
            Equipped
          </label>
        )}{' '}
        <button className="tagbtn" data-stash={item.id} onClick={() => actions.toggleStash(item.id)}>
          {sh ? 'Unstash' : 'Stash'}
        </button>
        {!item.kit && (
          <>
            {' '}
            <button className="tagbtn" data-irm={item.id} onClick={() => actions.removeItem(item.id)}>
              Remove
            </button>
          </>
        )}
      </td>
    </tr>
  );
}

function AddItemForm() {
  const cats = Object.keys(ITEM_CATEGORIES);
  const [sel, setSel] = useState(ITEMS.find((x) => x.cat === cats[0])?.n || '');
  const [q, setQ] = useState('1');
  const [c, setC] = useState({ n: '', q: '1', w: '', note: '' });
  return (
    <>
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 10 }}>
        <select
          id="isel"
          aria-label="Item to add"
          style={{ flex: '1 1 220px' }}
          value={sel}
          onChange={(e) => setSel(e.target.value)}
        >
          {cats.map((k) => (
            <optgroup key={k} label={ITEM_CATEGORIES[k]}>
              {ITEMS.filter((x) => x.cat === k).map((x) => (
                <option key={x.n}>{x.n}</option>
              ))}
            </optgroup>
          ))}
        </select>
        <input
          type="number"
          id="iqty"
          min="1"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          aria-label="Quantity"
          style={{ width: 80 }}
        />
        <button className="btn" id="igo" onClick={() => actions.addItem(sel, parseInt(q, 10) || 1)}>
          Add
        </button>
      </div>
      <details style={{ marginTop: 8 }}>
        <summary className="tn" style={{ cursor: 'pointer' }}>
          Add something not on the list
        </summary>
        <div className="row2" style={{ marginTop: 8 }}>
          <input
            type="text"
            id="cn_n"
            placeholder="Item name"
            value={c.n}
            onChange={(e) => setC({ ...c, n: e.target.value })}
          />
          <div style={{ display: 'flex', gap: 8 }}>
            <input
              type="number"
              id="cn_q"
              min="1"
              value={c.q}
              onChange={(e) => setC({ ...c, q: e.target.value })}
              aria-label="Quantity"
              style={{ width: 80 }}
            />
            <input
              type="number"
              id="cn_w"
              min="0"
              step="0.5"
              placeholder="Weight lb"
              aria-label="Weight in lb"
              value={c.w}
              onChange={(e) => setC({ ...c, w: e.target.value })}
              style={{ width: 110 }}
            />
          </div>
        </div>
        <input
          type="text"
          id="cn_note"
          placeholder="Note (optional)"
          style={{ marginTop: 8 }}
          value={c.note}
          onChange={(e) => setC({ ...c, note: e.target.value })}
        />
        <button
          className="btn"
          id="cgo"
          style={{ marginTop: 8 }}
          onClick={() => {
            if (
              actions.addCustomItem({
                n: c.n,
                q: parseInt(c.q, 10) || 1,
                w: parseFloat(c.w) || 0,
                note: c.note,
              }) !== false
            )
              setC({ n: '', q: '1', w: '', note: '' });
          }}
        >
          Add custom item
        </button>
      </details>
    </>
  );
}

export function InventoryTab() {
  if (!currentOrigin()) return <p className="note">Create your character first (step 1).</p>;
  const L = itemInventory(),
    stats = derivedStats(),
    weight = weightInfo(),
    enc = encumbrance(stats.carry),
    cur = currentHP(),
    rob = isRobot();
  const effects = activeEffects(),
    ad = character.addict || [];
  const pct = Math.min(100, (weight.total / Math.max(1, stats.carry)) * 100);
  const groups = ['chem', 'food', 'drink', 'other', 'tool']
    .map((c) => [c, L.filter((i) => i.it && i.it.cat === c && (i.q > 0 || !i.kit))] as [string, any[]])
    .filter(([, r]) => r.length);
  const other = L.filter((i) => !i.it);
  return (
    <>
      <div className="row2">
        <div className="card">
          <h3>Health &amp; scenes</h3>
          <p className="tn">
            HP {cur}/{stats.hp}
            {character.rads ? ' · ' + character.rads + ' radiation (lowers max HP)' : ''}. Track HP, radiation
            and Luck with the +/− at the top of the screen.
          </p>
          <div className="tools">
            <PressButton className="btn ghost" id="hpfull" onClick={actions.healFully}>
              Full heal
            </PressButton>
            <PressButton className="btn ghost" id="endscene" onClick={actions.endScene}>
              End scene
            </PressButton>
            <PressButton className="btn ghost" id="luckfull" onClick={actions.refillLuck}>
              Refill Luck
            </PressButton>
          </div>
          <p className="tn">
            End scene clears effects that last “this scene” or are Brief. Effects lasting until the end of the
            next scene, and Lasting chems, end when you tap End on them.
          </p>
        </div>
        <div className="card">
          <h3>Caps</h3>
          <div style={{ display: 'flex', gap: 8, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="stepper">
              <button data-caps="-1" aria-label="Spend 1 cap" onClick={() => actions.adjustCaps(-1)}>
                −
              </button>
              <output style={{ fontSize: 30 }}>{currentCaps()}</output>
              <button data-caps="1" aria-label="Gain 1 cap" onClick={() => actions.adjustCaps(1)}>
                +
              </button>
            </span>
            <NumberField
              id="capsset"
              min="0"
              value={currentCaps()}
              onCommit={actions.setCaps}
              aria-label="Set caps"
              style={{ width: 100 }}
            />
          </div>
        </div>
        <div className="card">
          <h3>Carry weight</h3>
          <b className="big">
            {Math.round(weight.total * 10) / 10} / {stats.carry} lb
          </b>
          <div className="prog">
            <i style={{ width: pct + '%', ...(enc.lvl ? { background: 'var(--bad)' } : {}) }} />
          </div>
          <p className="tn">
            Items {weight.items} lb · weapons {weight.weap} lb · armour &amp; clothing {weight.app} lb
            {weight.stash ? (
              <>
                {' '}
                · <b>stashed {weight.stash} lb (left behind, not counted)</b>
              </>
            ) : null}
            {isPowerArmourPowered() ? ' · powered armour weighs nothing' : ''}. Items under 1 lb count as
            nothing. Ammo and mod weights aren’t counted.
          </p>
          {enc.lvl ? (
            <p className="note" style={{ color: 'var(--bad)' }}>
              <b>{enc.txt}</b>
            </p>
          ) : (
            <p className="tn">Not encumbered.</p>
          )}
        </div>
      </div>
      <div className="card" style={{ margin: '12px 0' }}>
        <h3>Active effects</h3>
        {effects.length ? (
          <ul className="items">
            {effects.map((f) => (
              <li key={f.id}>
                <b>{f.n}</b> <span className="tn">({f.dur || 'until ended'})</span>:{' '}
                {[
                  f.mhp ? '+' + f.mhp + ' max HP' : '',
                  f.dr
                    ? Object.entries(f.dr)
                        .map(([k, v]) => '+' + v + ' ' + DR_TYPE_NAMES[k] + ' DR')
                        .join(', ')
                    : '',
                  f.cd ? '+' + f.cd + ' CD to attacks' : '',
                  f.mcd ? '+' + f.mcd + ' CD melee' : '',
                  f.carry ? '+' + f.carry + ' lb carry' : '',
                  f.note,
                ]
                  .filter(Boolean)
                  .join(' · ')}{' '}
                <button className="tagbtn" data-endfx={f.id} onClick={() => actions.endEffect(f.id)}>
                  End
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="tn">
            None. Chems, food and drinks with lasting effects show here and update your stats, weapons and
            resistances.
          </p>
        )}
        {ad.length > 0 && (
          <>
            <p>
              <b style={{ color: 'var(--bad)' }}>Addicted:</b>{' '}
              {ad.map((a, k) => (
                <Fragment key={a}>
                  {k ? ' ' : ''}
                  {a}{' '}
                  <button className="tagbtn" data-unadd={a} onClick={() => actions.cureAddiction(a)}>
                    Cured
                  </button>
                </Fragment>
              ))}
            </p>
            <p className="tn">
              Addiction effects are in each chem’s description in the core book (p.164–170).
            </p>
          </>
        )}
        {character.doses && Object.keys(character.doses).length > 0 && (
          <p className="tn">
            Doses this session:{' '}
            {Object.entries(character.doses)
              .map(([k, v]) => k + ' ×' + v)
              .join(', ')}{' '}
            <button className="tagbtn" id="newsession" onClick={actions.startNewSession}>
              New session
            </button>
          </p>
        )}
      </div>
      {inventoryMessage && (
        <p className="note" role="status">
          {inventoryMessage}
        </p>
      )}
      <div className="card" id="inventory">
        <h3>Inventory</h3>
        <p className="tn">
          {rob
            ? 'As a robot you can’t eat, drink or take chems, but robot repair kits work on you.'
            : 'Eating, drinking and chems apply their effects for you: healing, radiation, irradiated food rolls, addiction rolls and stat changes. Only one food item and one drink per scene.'}{' '}
          Tick tools as equipped to apply them (backpacks raise carry weight).
        </p>
        <div className="scroll">
          <table className="inv">
            <tbody>
              {groups.map(([c, r]) => [
                <tr key={'h' + c}>
                  <th colSpan={3}>{ITEM_CATEGORIES[c]}</th>
                </tr>,
                ...r.map((i) => <ItemRow key={i.id} item={i} />),
              ])}
              {other.length > 0 && [
                <tr key="ho">
                  <th colSpan={3}>Other gear</th>
                </tr>,
                ...other.map((i) => <ItemRow key={i.id} item={i} />),
              ]}
              {!groups.length && !other.length && (
                <tr>
                  <td>No items yet.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <AddItemForm />
      </div>
    </>
  );
}
