// GM → Combat: encounter tracker with enemy cards (HP, hits with hit locations, body map, attacks, loot).
import { Fragment, useState } from 'react';
import { SPECIAL_LETTERS } from '../../data/attributes';
import { BESTIARY } from '../../data/bestiary';
import { DAMAGE_TYPES, ENEMY_CATEGORIES } from '../../data/enemies';
import { actions } from '../../engine/actions';
import { canGiveLoot, lootTargetName } from '../../engine/campaign';
import {
  attackSkill,
  critRange,
  criticalHitThreshold,
  encounterEnemies,
  enemyBodyType,
  enemyDR,
  enemyStats,
  hitLocationTable,
  parseLocationDR,
} from '../../engine/encounter';
import { findLocationByName } from '../../engine/labels';
import { character } from '../../engine/store';
import { ActionPointsBar } from '../play/status-tab';
import { BodyMap, ConditionChips, DrLegendItem, InjuryList } from '../shared/body-map';
import { ConfirmButton } from '../shared/controls';
import { GameIcon, IndicatorIcon, KeywordText, LabelNote, LocationIcon } from '../shared/icons';

function EnemyStatBlock({ enemy }: { enemy: any }) {
  if (enemy.bm) {
    const L = ['Body', 'Mind', 'Melee', 'Guns', 'Other'];
    return (
      <>
        <div className="bmrow">
          {L.map((l, i) => {
            const v = enemy.bm[i],
              n = +v;
            return (
              <div key={l}>
                <span className="tn">{l}</span>
                <b>{v == null ? '—' : v}</b>
                {i < 2 || v == null || isNaN(n) ? null : (
                  <span className="crit">crit {i < 4 ? critRange(n) : '1'}</span>
                )}
              </div>
            );
          })}
        </div>
        <p className="tn">
          Target number = Body or Mind + the skill. Melee and Guns count as tagged, so any d20 at or under the
          skill is a crit; Other crits on a 1 only.
        </p>
      </>
    );
  }
  if (enemy.sp)
    return (
      <>
        <div className="bmrow sp">
          {SPECIAL_LETTERS.map((l, i) => (
            <div key={l}>
              <span className="tn">{l}</span>
              <b>{String(enemy.sp[i])}</b>
            </div>
          ))}
        </div>
        <EnemySkills enemy={enemy} />
        <p className="tn">
          Target number = attribute + skill. Tagged skills crit on any d20 at or under the rank; other skills
          crit on a 1 only.
        </p>
      </>
    );
  return null;
}

function EnemySkills({ enemy }: { enemy: any }) {
  const E = Object.entries(enemy.sk || {}).sort(
    (a: any, b: any) => b[1][0] - a[1][0] || a[0].localeCompare(b[0]),
  ) as [string, [number, boolean]][];
  const T = E.filter((x) => x[1][1]),
    O = E.filter((x) => !x[1][1]);
  return (
    <div className="sklist">
      {T.length > 0 && (
        <div className="skt">
          <span className="tn">Tagged skills</span>
          {T.map(([k, [r]]) => (
            <span key={k} className="skc">
              <b>{k}</b> {r}
              <span className="crit">crit {critRange(+r)}</span>
            </span>
          ))}
        </div>
      )}
      {O.length > 0 && (
        <p className="tn sko">
          <span>Other skills (crit on a 1):</span> {O.map(([k, [r]]) => k + ' ' + r).join(' · ')}
        </p>
      )}
    </div>
  );
}

function EnemyBody({ enemy, entry }: { enemy: any; entry: any }) {
  const kind = enemyBodyType(enemy),
    locations = hitLocationTable(enemy),
    pm: any = parseLocationDR(enemy.dr[3]),
    pv = !!pm && new Set(Object.values(pm)).size > 1,
    ty = pv ? [0, 1, 2, 3] : [0, 1, 2];
  const dr = locations.map((l) =>
    ty.map((ti) => {
      const v = enemyDR(enemy, ti, l[2]);
      return v.imm ? 'Imm' : v.n;
    }),
  );
  const pz = /Imm/i.test(enemy.dr[3]) ? 'Imm' : pm ? pm.torso : enemy.dr[3];
  const cond = entry.cond || [];
  return (
    <div className="fbody">
      <div className="ghead">
        <b>Body</b>
        {!pv && (
          <span className="drv k-poison pdr" title={'Poison DR ' + String(pz)}>
            <IndicatorIcon k="poison" className="dri" />
            <span className="sr">Poison DR </span>
            {String(pz)}
          </span>
        )}
      </div>
      <p className="tn">
        Damage resistance at each location:{' '}
        {[
          ['physical', 'physical'],
          ['energy', 'energy'],
          ['radiation', 'radiation'],
          ['poison', 'poison'],
        ]
          .slice(0, pv ? 4 : 3)
          .map(([k, n], i) => (
            <Fragment key={k}>
              {i ? ' ' : ''}
              <DrLegendItem k={k} n={n} />
            </Fragment>
          ))}
        {!pv && (
          <>
            ; <DrLegendItem k="poison" n="poison" /> covers the whole body
          </>
        )}
        . Tap a part to mark an injury; a hit doing {criticalHitThreshold(enemy)}+ damage injures it
        automatically.
      </p>
      <BodyMap
        kind={kind}
        dr={dr}
        inj={entry.inj}
        last={entry.last}
        data={{ 'data-finj': entry.id, 'data-floc': '*' }}
        onTap={(k) => actions.toggleEnemyInjury(entry.id, k)}
      />
      <InjuryList kind={kind} inj={entry.inj} />
      <details open={cond.length > 0 || undefined}>
        <summary className="tn">Conditions{cond.length ? ' (' + cond.length + ')' : ''}</summary>
        <ConditionChips
          list={cond}
          data={{ 'data-fcond': entry.id, 'data-c': '*' }}
          onTap={(k) => actions.toggleEnemyCondition(entry.id, k)}
        />
      </details>
    </div>
  );
}

/** hit log: the hit location's icon, then the text with damage-type icons */
function HitLog({ enemy, log }: { enemy: any; log: string }) {
  const m = log.match(/^(?:Location d20 \d+: |Aimed at )([^.]+)\./),
    one = m && findLocationByName(m[1], enemyBodyType(enemy));
  return (
    <p className="tn" role="status">
      {one && <LocationIcon kind={one.kind} k={one.key} cls="big" />}
      <KeywordText text={log} />
    </p>
  );
}

function EnemyCard({ e }: { e: any }) {
  const enemy = enemyStats(e),
    pct = Math.max(0, (e.hp / Math.max(1, e.max)) * 100),
    dead = e.hp <= 0;
  const [dmg, setDmg] = useState(''),
    [ti, setTi] = useState(String(+character.encT || 0)),
    [loc, setLoc] = useState('');
  const hit = () => {
    const v = parseInt(dmg, 10);
    actions.hitEnemy(e.id, isNaN(v) ? -1 : v, +ti, loc === '' ? null : +loc);
    setDmg('');
    setLoc('');
  };
  return (
    <div className={'card foe ' + (dead ? 'dead' : '')} id={'f-' + e.id}>
      <div className="ghead">
        <h3>{e.label}</h3>
        <span className="pill">{enemy.custom ? 'Custom' : 'L' + enemy.lv}</span>
        {dead && <span className="pill red">Defeated</span>}
        <button
          className="tagbtn"
          data-frm={e.id}
          aria-label={'Remove ' + e.label}
          onClick={() => actions.removeEnemy(e.id)}
        >
          Remove
        </button>
      </div>
      <p className="tn">
        {enemy.t || ''}
        {enemy.xp ? ' · ' + enemy.xp + ' XP' : ''}
        {enemy.p ? ' · p.' + enemy.p : ''}
      </p>
      <div className="hpbar">
        <i style={{ width: pct + '%' }} />
      </div>
      <div className="foehp">
        <span className="stepper">
          <button
            data-fhp={e.id}
            data-v="-1"
            aria-label="Lose 1 HP"
            onClick={() => actions.adjustEnemyHP(e.id, -1)}
          >
            −
          </button>
          <output>
            {e.hp}
            <small>/{e.max}</small>
          </output>
          <button
            data-fhp={e.id}
            data-v="1"
            aria-label="Heal 1 HP"
            onClick={() => actions.adjustEnemyHP(e.id, 1)}
          >
            +
          </button>
        </span>
        <span className="dmgrow">
          <input
            type="number"
            min="0"
            inputMode="numeric"
            id={'fd-' + e.id}
            placeholder="Dmg"
            aria-label="Damage rolled"
            value={dmg}
            onChange={(x) => setDmg(x.target.value)}
            onKeyDown={(x) => {
              if (x.key === 'Enter') hit();
            }}
          />
          <select
            id={'ft-' + e.id}
            aria-label="Damage type"
            value={ti}
            onChange={(x) => setTi(x.target.value)}
          >
            {DAMAGE_TYPES.map((t, i) => (
              <option key={t} value={i}>
                {t}
              </option>
            ))}
          </select>
          <select
            id={'fl-' + e.id}
            aria-label="Hit location"
            value={loc}
            onChange={(x) => setLoc(x.target.value)}
          >
            <option value="">Roll location</option>
            {hitLocationTable(enemy).map((l, i) => (
              <option key={i} value={i}>
                Aimed: {l[1]}
              </option>
            ))}
          </select>
          <button className="btn" data-fhit={e.id} onClick={hit}>
            Hit
          </button>
        </span>
      </div>
      {e.log && <HitLog enemy={enemy} log={e.log} />}
      <EnemyStatBlock enemy={enemy} />
      <div className="fstats">
        <div>
          <LabelNote t="Initiative" />
          <b>{enemy.i}</b>
        </div>
        <div>
          <LabelNote t="Defense" />
          <b>{String(enemy.df)}</b>
        </div>
      </div>
      {enemy.hpn && <p className="tn">HP note: {enemy.hpn}</p>}
      <EnemyBody enemy={enemy} entry={e} />
      <ul className="items atk">
        {(enemy.a || []).map((a, ai) => {
          const k = attackSkill(enemy, a);
          return (
            <li key={ai}>
              <span>
                <KeywordText text={a} />
              </span>
              {k && (
                <span className={'atkcrit' + (k.tag ? ' tag' : '')}>
                  {k.sk} {k.r}
                  {k.tag ? ' · tag' : ''} · <b>crit {k.crit}</b>
                </span>
              )}
              <button
                className="tagbtn aroll"
                data-aroll={e.id + '|' + ai}
                aria-label={'Roll ' + String(a).split(':')[0]}
                onClick={() => actions.rollEnemyAttack(e.id, ai)}
              >
                <GameIcon k="d20" cls="gi" />
                Roll
              </button>
            </li>
          );
        })}
      </ul>
      {enemy.x && <p className="tn">{enemy.x}</p>}
      {enemy.s && enemy.s !== 'None' && (
        <details>
          <summary className="tn">Special abilities</summary>
          <p className="tn">{enemy.s}</p>
        </details>
      )}
      <div className="lootbox">
        <div className="ghead">
          <b>On the body</b>
          <button className="tagbtn" data-froll={e.id} onClick={() => actions.rollEnemyLoot(e.id)}>
            {e.loot ? 'Re-roll loot' : 'Roll loot'}
          </button>
        </div>
        {e.loot ? (
          <>
            <ul className="items loot">
              {e.loot.map((x, k) =>
                x.kind === 'note' ? (
                  <li key={k} className="tn">
                    {x.t}
                  </li>
                ) : (
                  <li key={k} className={x.got ? 'got' : undefined}>
                    <span>
                      <b>{x.t}</b>
                      {x.q > 1 && x.kind === 'item' ? ' ×' + x.q : ''}
                      {x.note && (
                        <>
                          {' '}
                          <span className="tn">({x.note})</span>
                        </>
                      )}
                    </span>
                    {canGiveLoot() && (
                      <button
                        className="tagbtn"
                        data-loot={e.id}
                        data-lk={x.k}
                        disabled={!!x.got}
                        onClick={() => actions.giveEnemyLoot(e.id, x.k)}
                      >
                        {x.got ? 'Taken ✓' : 'Give to ' + lootTargetName()}
                      </button>
                    )}
                  </li>
                ),
              )}
            </ul>
            {e.lmsg && <p className="tn">{e.lmsg}</p>}
          </>
        ) : (
          <p className="tn">{enemy.inv || 'Nothing listed.'}</p>
        )}
      </div>
    </div>
  );
}

function AddEnemyForm() {
  const first =
    character.encFsel && BESTIARY.some((f) => f.n === character.encFsel)
      ? character.encFsel
      : BESTIARY.filter((f) => f.c === ENEMY_CATEGORIES[0]).sort((a, b) => a.lv - b.lv)[0].n;
  const [sel, setSel] = useState(first),
    [n, setN] = useState('1');
  const blankC = {
    n: '',
    hp: '',
    i: '',
    d: '',
    bm: ['', '', '', '', ''],
    dr: ['', '', '', ''],
    a: '',
    inv: '',
  };
  const [c, setC] = useState(blankC);
  const num = (v: string) => (v === '' ? null : +v);
  return (
    <>
      <div className="addfoe">
        <select id="fsel" aria-label="Enemy" value={sel} onChange={(e) => setSel(e.target.value)}>
          {ENEMY_CATEGORIES.map((cat) => (
            <optgroup key={cat} label={cat}>
              {BESTIARY.filter((f) => f.c === cat)
                .sort((a, b) => a.lv - b.lv)
                .map((f) => (
                  <option key={f.n} value={f.n}>
                    {f.n} (L{f.lv}, {f.hp} HP)
                  </option>
                ))}
            </optgroup>
          ))}
        </select>
        <input
          type="number"
          id="fcount"
          min="1"
          max="12"
          value={n}
          onChange={(e) => setN(e.target.value)}
          aria-label="How many"
          style={{ width: 70 }}
        />
        <button
          className="btn gold"
          id="fadd"
          onClick={() => {
            actions.addEnemies(sel, parseInt(n, 10) || 1);
            setN('1');
          }}
        >
          Add
        </button>
      </div>
      <details style={{ marginTop: 6 }}>
        <summary className="tn" style={{ cursor: 'pointer' }}>
          Add a custom enemy
        </summary>
        <div className="row2" style={{ marginTop: 8 }}>
          <input
            type="text"
            id="cf_n"
            placeholder="Name"
            value={c.n}
            onChange={(e) => setC({ ...c, n: e.target.value })}
          />
          <div style={{ display: 'flex', gap: 6 }}>
            <input
              type="number"
              id="cf_hp"
              min="1"
              placeholder="HP"
              aria-label="HP"
              value={c.hp}
              onChange={(e) => setC({ ...c, hp: e.target.value })}
            />
            <input
              type="number"
              id="cf_i"
              min="0"
              placeholder="Init"
              aria-label="Initiative"
              value={c.i}
              onChange={(e) => setC({ ...c, i: e.target.value })}
            />
            <input
              type="number"
              id="cf_d"
              min="0"
              placeholder="Def"
              aria-label="Defense"
              value={c.d}
              onChange={(e) => setC({ ...c, d: e.target.value })}
            />
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          {['Body', 'Mind', 'Melee', 'Guns', 'Other'].map((t, i) => (
            <input
              key={t}
              type="number"
              min="0"
              id={'cf_bm' + i}
              placeholder={t}
              aria-label={t}
              value={c.bm[i]}
              onChange={(e) => {
                const bm = c.bm.slice();
                bm[i] = e.target.value;
                setC({ ...c, bm });
              }}
            />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
          {DAMAGE_TYPES.map((t, i) => (
            <input
              key={t}
              type="text"
              id={'cf_dr' + i}
              placeholder={t + ' DR'}
              aria-label={t + ' DR'}
              value={c.dr[i]}
              onChange={(e) => {
                const dr = c.dr.slice();
                dr[i] = e.target.value;
                setC({ ...c, dr });
              }}
            />
          ))}
        </div>
        <textarea
          id="cf_a"
          placeholder="Attacks, one per line"
          style={{ marginTop: 6, minHeight: 60 }}
          value={c.a}
          onChange={(e) => setC({ ...c, a: e.target.value })}
        />
        <input
          type="text"
          id="cf_inv"
          placeholder="Inventory, comma-separated (e.g. Pipe Gun, Wealth 1)"
          style={{ marginTop: 6 }}
          value={c.inv}
          onChange={(e) => setC({ ...c, inv: e.target.value })}
        />
        <button
          className="btn"
          id="cfadd"
          style={{ marginTop: 6 }}
          onClick={() => {
            if (
              actions.addCustomEnemy({
                n: c.n,
                hp: parseInt(c.hp, 10) || 0,
                i: parseInt(c.i, 10) || 0,
                df: parseInt(c.d, 10) || 0,
                dr: c.dr,
                bm: c.bm.map(num),
                a: c.a,
                inv: c.inv,
              }) !== false
            )
              setC(blankC);
          }}
        >
          Add custom enemy
        </button>
      </details>
    </>
  );
}

export function EncounterTracker() {
  const E = encounterEnemies()
    .slice()
    .sort((a, b) => b.i - a.i);
  const xpDead = E.filter((e) => e.dead).reduce((a, e) => a + (enemyStats(e).xp || 0), 0);
  return (
    <>
      <div className="card" id="enc" style={{ marginBottom: 14 }}>
        <h3>Encounter</h3>
        <ActionPointsBar gm />
        <p className="tn">
          Add enemies from the core bestiary, then track their HP. Cards are in initiative order. Press Hit
          and the hit location is rolled for you (or choose “Aimed” for a called shot); the enemy’s damage
          resistance for that location comes off automatically. When an enemy is defeated, roll its loot and
          hand items straight to {character.name || 'the active character'}.
        </p>
        <AddEnemyForm />
        {E.length > 0 && (
          <div className="tools" style={{ marginTop: 10 }}>
            <span className="tn">
              {E.filter((e) => e.hp > 0).length} standing · {E.filter((e) => e.hp <= 0).length} defeated ·{' '}
              {xpDead} XP earned
            </span>
            {xpDead > 0 && canGiveLoot() && (
              <button
                className="btn"
                id="encxp"
                disabled={character.encXPGiven === xpDead}
                onClick={actions.giveEncounterXP}
              >
                {character.encXPGiven === xpDead
                  ? 'XP added ✓'
                  : 'Add ' + xpDead + ' XP to ' + lootTargetName()}
              </button>
            )}
            <ConfirmButton
              id="encclear"
              label="Clear encounter"
              confirm="Tap again to clear"
              onConfirm={actions.clearEncounter}
            />
          </div>
        )}
      </div>
      <div className="glist foes">
        {E.map((e) => (
          <EnemyCard key={e.id} e={e} />
        ))}
      </div>
    </>
  );
}
