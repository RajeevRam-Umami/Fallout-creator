// Play → Status: body map with injuries, conditions, Action Points and survival needs.
import { NEEDS } from '../../data/survival';
import { actions } from '../../engine/actions';
import { damageResistanceTable, locationNames } from '../../engine/apparel';
import { characterBodyType, currentOrigin, isRobot } from '../../engine/character';
import { character } from '../../engine/store';
import { survivalNeeds } from '../../engine/survival';
import { BodyMap, ConditionChips, InjuryList } from '../shared/body-map';
import { GameIcon } from '../shared/icons';

export function ActionPointsBar({ gm }: { gm?: boolean }) {
  return (
    <div className="apbar">
      <span className="apb">
        <span className="tn">Party AP</span>
        <span className="stepper">
          <button data-ap="-1" aria-label="Spend a party AP" onClick={() => actions.adjustPartyAP(-1)}>
            −
          </button>
          <output>{character.ap || 0}</output>
          <button
            data-ap="1"
            disabled={(character.ap || 0) >= 6}
            aria-label="Save a party AP"
            onClick={() => actions.adjustPartyAP(1)}
          >
            +
          </button>
        </span>
        <span className="tn">max 6</span>
      </span>
      {gm && (
        <span className="apb">
          <span className="tn">GM AP</span>
          <span className="stepper">
            <button data-apgm="-1" aria-label="Spend a GM AP" onClick={() => actions.adjustGmAP(-1)}>
              −
            </button>
            <output>{character.apGM || 0}</output>
            <button data-apgm="1" aria-label="Add a GM AP" onClick={() => actions.adjustGmAP(1)}>
              +
            </button>
          </span>
        </span>
      )}
      <button className="btn ghost" data-openroll="1" onClick={() => actions.openRoller({})}>
        <GameIcon k="d20" cls="gi" />
        Dice roller
      </button>
    </div>
  );
}

function NeedsCard() {
  if (isRobot())
    return (
      <div className="card">
        <h3>
          <GameIcon k="fatigue" cls="ic" />
          Needs
        </h3>
        <p className="tn">Robots don’t get hungry, thirsty or tired, and never gain Fatigue.</p>
      </div>
    );
  const needs = survivalNeeds();
  return (
    <div className="card" id="needs">
      <h3>Needs</h3>
      {NEEDS.map(([k, n, ic, L, tip]) => (
        <div key={k}>
          <div className="need">
            <span className="nl">
              <GameIcon k={ic} cls="ic" />
              {n}
            </span>
            <span className="stepper">
              <button
                data-need={k}
                data-v="-1"
                disabled={needs[k] <= 0}
                aria-label={n + ': better'}
                onClick={() => actions.adjustNeed(k, -1)}
              >
                −
              </button>
              <output className={needs[k] >= L.length - 2 ? 'bad' : undefined}>{L[needs[k]]}</output>
              <button
                data-need={k}
                data-v="1"
                disabled={needs[k] >= L.length - 1}
                aria-label={n + ': worse'}
                onClick={() => actions.adjustNeed(k, 1)}
              >
                +
              </button>
            </span>
            <span className="nbar">
              {L.map((x, i) => (
                <i key={i} className={(i <= needs[k] ? 'on' : '') + ' ' + (i >= L.length - 2 ? 'bad' : '')} />
              ))}
            </span>
          </div>
          <p className="tn ntip">{tip}</p>
        </div>
      ))}
      <div className="need">
        <span className="nl">
          <GameIcon k="fatigue" cls="ic" />
          Fatigue
        </span>
        <span className="stepper">
          <button
            data-fat="-1"
            disabled={needs.f <= 0}
            aria-label="Remove a Fatigue"
            onClick={() => actions.adjustFatigue(-1)}
          >
            −
          </button>
          <output className={needs.f ? 'bad' : undefined}>{needs.f}</output>
          <button data-fat="1" aria-label="Add a Fatigue" onClick={() => actions.adjustFatigue(1)}>
            +
          </button>
        </span>
      </div>
      <p className="tn">
        {needs.f
          ? `With ${needs.f} Fatigue you gain ${needs.f} fewer AP from each test${needs.f >= 2 ? `, and lose ${Math.floor(needs.f / 2)} HP at the start of each scene (DR doesn’t help)` : ' (at 2 Fatigue you also start losing HP each scene)'}. `
          : ''}
        Eating moves Hunger up one step (prepared food two); drinking moves Thirst up one (purified water
        two); soups and stews do both. Eating and drinking from your inventory updates these for you.
      </p>
      <div className="tools">
        <button className="btn ghost" id="needcombat" onClick={actions.applyAfterCombatNeeds}>
          After a combat scene
        </button>
        <button className="btn ghost" id="needsleep" onClick={actions.sleep}>
          Slept
        </button>
      </div>
      <p className="tn">
        After combat or similar intense activity, Thirst and Sleep each drop a step. Sleeping resets Sleep to
        rested.
      </p>
    </div>
  );
}

export function StatusTab() {
  if (!currentOrigin()) return <p className="note">Create your character first (step 1).</p>;
  const kind = characterBodyType(),
    drRows = damageResistanceTable(),
    dr = drRows.map((r) => [r.p, r.e, r.r === 'Immune' ? 'Imm' : r.r]),
    inj = character.inj || [];
  return (
    <>
      <div className="card" style={{ margin: '12px 0' }}>
        <h3>Body</h3>
        <p className="tn">
          Damage resistance (physical / energy / radiation) at each location from what you wear. A hit doing
          5+ damage after DR is a critical hit and injures that location: tap it to mark the injury, and again
          once it’s been treated (First Aid, Medicine or a Stimpak, core p.34).
        </p>
        <BodyMap
          kind={kind}
          names={locationNames()}
          dr={dr}
          inj={inj}
          data={{ 'data-pinj': '*' }}
          onTap={actions.toggleInjury}
        />
        <InjuryList kind={kind} inj={inj} />
      </div>
      <div className="row2">
        <div className="card">
          <h3>Conditions</h3>
          <ConditionChips
            list={character.cond}
            data={{ 'data-pcond': '*' }}
            onTap={actions.toggleCondition}
          />
        </div>
        <div className="card">
          <h3>Action Points</h3>
          <p className="tn">
            Successes beyond a test’s difficulty become AP. The group can save up to 6 to spend on extra
            actions, more damage, information or bonus d20s.
          </p>
          <ActionPointsBar />
        </div>
      </div>
      <div style={{ marginTop: 12 }}>
        <NeedsCard />
      </div>
    </>
  );
}
