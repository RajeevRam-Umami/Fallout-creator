// Dice roller: floating button and the 2d20 / combat dice panel.
import { useEffect, useRef } from 'react';
import { actions } from '../../engine/actions';
import { isRobot } from '../../engine/character';
import { COMBAT_DIE_FACES, roller, rollerResult } from '../../engine/dice';
import { character } from '../../engine/store';
import { GameIcon } from './icons';

export function DiceButton() {
  return (
    <button
      id="dicefab"
      type="button"
      aria-label="Dice roller"
      title="Dice roller"
      onClick={actions.toggleRoller}
    >
      <GameIcon k="d20" cls="gi" />
      <span>Dice</span>
    </button>
  );
}

export function DiceRoller() {
  const ref = useRef<HTMLDivElement>(null),
    wasOpen = useRef(false);
  useEffect(() => {
    if (roller.open && !wasOpen.current && ref.current && !ref.current.contains(document.activeElement))
      (ref.current.querySelector('#rroll') as HTMLElement)?.focus();
    wasOpen.current = roller.open;
  });
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && roller.open) actions.closeRoller();
    };
    document.addEventListener('keydown', k);
    return () => document.removeEventListener('keydown', k);
  }, []);
  if (!roller.open) return <div id="roller" hidden />;
  const { s, c } = rollerResult(),
    tn = +roller.tn || 0,
    rolled = roller.dice.length > 0,
    fat = roller.ctx === 'player' && !isRobot() ? (character.surv || {}).f || 0 : 0;
  const pass = rolled && tn ? s >= roller.diff : null,
    ap = pass ? Math.max(0, s - roller.diff - fat) : 0;
  const cdT = roller.cdd.reduce((a, v) => a + COMBAT_DIE_FACES[v][0], 0),
    cdE = roller.cdd.reduce((a, v) => a + COMBAT_DIE_FACES[v][1], 0);
  return (
    <div id="roller" ref={ref}>
      <div className="rollpanel" role="dialog" aria-label="Dice roller">
        <div className="rhead">
          <GameIcon k="d20" cls="gi big" />
          <div>
            <b>Dice roller</b>
            {roller.label && (
              <>
                <br />
                <span className="tn">{roller.label}</span>
              </>
            )}
          </div>
          <button
            className="tagbtn"
            id="rclose"
            aria-label="Close dice roller"
            onClick={() => {
              actions.closeRoller();
              setTimeout(() => document.getElementById('dicefab')?.focus(), 0);
            }}
          >
            Close
          </button>
        </div>
        <div className="rgrid">
          <label className="f">
            d20s
            <span className="stepper">
              <button
                data-rn="-1"
                disabled={roller.n <= 1}
                aria-label="One fewer d20"
                onClick={() => actions.adjustRollerDice(-1)}
              >
                −
              </button>
              <output>{roller.n}</output>
              <button
                data-rn="1"
                disabled={roller.n >= 5}
                aria-label="One more d20"
                onClick={() => actions.adjustRollerDice(1)}
              >
                +
              </button>
            </span>
          </label>
          <label className="f">
            Target number
            <input
              type="number"
              id="rtn"
              min="1"
              max="20"
              inputMode="numeric"
              value={String(roller.tn)}
              placeholder="attr + skill"
              onChange={(e) => actions.setRollerField('tn', e.target.value)}
            />
          </label>
          <label className="f">
            Crit on 1 to
            <input
              type="number"
              id="rcrit"
              min="1"
              max="20"
              inputMode="numeric"
              value={roller.crit}
              onChange={(e) => actions.setRollerField('crit', e.target.value)}
            />
          </label>
          <label className="f">
            Complication on
            <select
              id="rcomp"
              value={roller.comp}
              onChange={(e) => actions.setRollerField('comp', e.target.value)}
            >
              {[20, 19, 18, 17, 16].map((v) => (
                <option key={v} value={v}>
                  {v === 20 ? '20' : v + '–20'}
                </option>
              ))}
            </select>
          </label>
          <label className="f">
            Difficulty
            <span className="stepper">
              <button
                data-rdf="-1"
                disabled={roller.diff <= 0}
                aria-label="Lower difficulty"
                onClick={() => actions.adjustRollerDifficulty(-1)}
              >
                −
              </button>
              <output>{roller.diff}</output>
              <button
                data-rdf="1"
                disabled={roller.diff >= 5}
                aria-label="Raise difficulty"
                onClick={() => actions.adjustRollerDifficulty(1)}
              >
                +
              </button>
            </span>
          </label>
        </div>
        <p className="tn">
          {roller.n > 2
            ? `Bonus d20s cost ${['', '1', '1+2=3', '1+2+3=6'][roller.n - 2]} AP (or give the GM that many AP). `
            : ''}
          Each die at or under the target number is a success; at or under the crit number counts twice.
        </p>
        <div className="tools">
          <button className="btn gold" id="rroll" onClick={actions.rollD20s}>
            <GameIcon k="d20" cls="gi" />
            Roll {roller.n}d20
          </button>
          {rolled && (
            <button
              className="btn ghost"
              id="rreroll"
              disabled={!roller.sel.length}
              onClick={actions.rerollSelectedDice}
            >
              Re-roll {roller.sel.length || ''} selected
            </button>
          )}
        </div>
        {rolled && (
          <>
            <div className="dice">
              {roller.dice.map((v, i) => {
                const cls = tn && v <= Math.min(roller.crit, tn) ? 'crit' : tn && v <= tn ? 'succ' : '';
                return (
                  <button
                    key={i}
                    className={
                      'die ' +
                      cls +
                      (v >= roller.comp ? ' comp' : '') +
                      (roller.sel.includes(i) ? ' sel' : '')
                    }
                    data-rsel={i}
                    aria-pressed={roller.sel.includes(i)}
                    aria-label={'d20 showing ' + v}
                    onClick={() => actions.toggleDieSelected(i)}
                  >
                    {v}
                  </button>
                );
              })}
            </div>
            <p className="rsum" role="status">
              {tn ? (
                <>
                  <b>
                    {s} success{s === 1 ? '' : 'es'}
                  </b>
                  {c ? (
                    <>
                      {' '}
                      ·{' '}
                      <b className="bad">
                        {c} complication{c > 1 ? 's' : ''}
                      </b>
                    </>
                  ) : null}{' '}
                  ·{' '}
                  {pass ? (
                    <>
                      <b className="good">Passed</b> (difficulty {roller.diff})
                      {ap ? (
                        <>
                          {' '}
                          · <b>{ap} AP</b>
                          {fat ? ` (−${fat} fatigue)` : ''}
                        </>
                      ) : null}
                    </>
                  ) : (
                    <>
                      <b className="bad">Failed</b> (difficulty {roller.diff})
                    </>
                  )}
                </>
              ) : (
                'Enter a target number to count successes.'
              )}
            </p>
            <p className="tn">Tap dice to pick them, then re-roll (a Luck point, a perk or an AP spend).</p>
            {ap > 0 && (
              <div className="tools">
                <button className="tagbtn" data-rap="party" onClick={() => actions.saveRolledAP('party')}>
                  Save {ap} AP to the party pool
                </button>
                {roller.ctx === 'gm' && (
                  <button className="tagbtn" data-rap="gm" onClick={() => actions.saveRolledAP('gm')}>
                    Add {ap} AP to the GM pool
                  </button>
                )}
              </div>
            )}
          </>
        )}
        <h4 className="rh4">Damage (combat dice)</h4>
        <div className="tools">
          <label className="f" style={{ margin: 0 }}>
            CD
            <input
              type="number"
              id="rcd"
              min="1"
              max="30"
              inputMode="numeric"
              value={roller.cd || ''}
              onChange={(e) => actions.setRollerField('cd', e.target.value)}
              style={{ width: 80 }}
            />
          </label>
          <button className="btn" id="rcdroll" onClick={actions.rollDamage}>
            Roll damage
          </button>
          {roller.cdd.length > 0 && (
            <button className="tagbtn" id="rcdmore" onClick={actions.addDamageDie}>
              +1 CD
            </button>
          )}
        </div>
        {roller.cdd.length > 0 && (
          <>
            <div className="dice">
              {roller.cdd.map((v, i) => (
                <span key={i} className={'die cd ' + (COMBAT_DIE_FACES[v][1] ? 'eff' : '')}>
                  {COMBAT_DIE_FACES[v][0] || '·'}
                  {COMBAT_DIE_FACES[v][1] ? <small>E</small> : null}
                </span>
              ))}
            </div>
            <p className="rsum">
              <b>{cdT} damage</b> ·{' '}
              <b>
                {cdE} Effect{cdE === 1 ? '' : 's'}
              </b>
            </p>
            <p className="tn">
              Faces: 1 → 1, 2 → 2, 3–4 → 0, 5–6 → 1 + an Effect (triggers weapon effects like Piercing or
              Vicious).
            </p>
          </>
        )}
      </div>
    </div>
  );
}
