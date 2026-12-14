import { Fragment } from 'react';
// Shared body map, injuries and condition chips (player Status tab and enemy cards).
import { BODY_LOCATIONS, CONDITIONS, DR_KINDS, HIT_LOCATION_DR_KEYS, INJURY_EFFECTS } from '../../data/body';
import { GameIcon, IndicatorIcon, LocationIcon } from './icons';

function DrValues({ D }: { D: any[] }) {
  return (
    <span className="ldr">
      {D.map((v, i) => (
        <Fragment key={i}>
          {i ? ' ' : ''}
          <span className={'drv k-' + DR_KINDS[i][0]} title={DR_KINDS[i][1] + ' DR ' + String(v)}>
            <IndicatorIcon k={DR_KINDS[i][0]} className="dri" />
            <span className="sr">{DR_KINDS[i][1]} </span>
            {String(v)}
          </span>
        </Fragment>
      ))}
    </span>
  );
}
export const DrLegendItem = ({ k, n }: { k: string; n: string }) => (
  <span className={'drv k-' + k}>
    <IndicatorIcon k={k} className="dri" />
    {n}
  </span>
);

export function BodyMap({
  kind,
  names,
  dr,
  inj,
  last,
  data,
  onTap,
}: {
  kind: string;
  names?: string[] | null;
  dr?: any[][] | null;
  inj?: string[];
  last?: string | null;
  data: Record<string, string>;
  onTap: (key: string) => void;
}) {
  return (
    <div className="bodymap" data-kind={kind}>
      {BODY_LOCATIONS[kind].map((l, i) => {
        const key = l[0],
          on = (inj || []).includes(key),
          D = dr && dr[i];
        const attrs: any = {};
        Object.entries(data).forEach(([a, v]) => {
          attrs[a] = v === '*' ? key : v;
        });
        return (
          <button
            key={key}
            className={'loct' + (on ? ' inj' : '') + (last === key ? ' last' : '')}
            {...attrs}
            aria-pressed={on}
            title={on ? 'Injured: tap once treated' : 'Tap to mark an injury'}
            onClick={() => onTap(key)}
          >
            <LocationIcon kind={kind} k={key} />
            <span className="ln">
              <span className="lfull">{names ? names[i] : l[1]}</span>
              <span className="lshort">{l[2]}</span>
            </span>
            {D && <DrValues D={D} />}
            {on && (
              <span className="injm">
                <GameIcon k="injury" cls="gi" />
                Injured
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function InjuryList({ kind, inj }: { kind: string; inj?: string[] }) {
  if (!inj || !inj.length) return null;
  return (
    <ul className="items injl">
      {inj.map((key) => {
        const i = BODY_LOCATIONS[kind].findIndex((l) => l[0] === key);
        if (i < 0) return null;
        return (
          <li key={key}>
            <b>{BODY_LOCATIONS[kind][i][1]}</b>: {INJURY_EFFECTS[HIT_LOCATION_DR_KEYS[i]]}
          </li>
        );
      })}
    </ul>
  );
}

export function ConditionChips({
  list,
  data,
  onTap,
}: {
  list?: string[];
  data: Record<string, string>;
  onTap: (k: string) => void;
}) {
  const L = list || [];
  return (
    <>
      <div className="conds">
        {CONDITIONS.map(([k, n, ic, tip]) => {
          const attrs: any = {};
          Object.entries(data).forEach(([a, v]) => {
            attrs[a] = v === '*' ? k : v;
          });
          return (
            <button
              key={k}
              className={'cond' + (L.includes(k) ? ' on' : '')}
              {...attrs}
              aria-pressed={L.includes(k)}
              title={tip}
              onClick={() => onTap(k)}
            >
              <GameIcon k={ic} cls="ic" />
              {n}
            </button>
          );
        })}
      </div>
      {L.length > 0 && (
        <ul className="items injl">
          {CONDITIONS.filter((c) => L.includes(c[0])).map((c) => (
            <li key={c[0]}>
              <b>{c[1]}</b>: {c[3]}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
