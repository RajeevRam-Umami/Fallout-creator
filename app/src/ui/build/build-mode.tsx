// Build mode: the six steps of character creation.
import { useState } from 'react';
import { ATTRIBUTES, SKILLS, SPECIAL_KEYS } from '../../data/attributes';
import { PERK_ERRATA } from '../../data/errata';
import { GEAR_PACKS, TAG_SKILL_ITEMS } from '../../data/gear-packs';
import { ORIGINS, TRAITS } from '../../data/origins';
import { PERKS } from '../../data/perks';
import { actions } from '../../engine/actions';
import {
  attributeMax,
  baseAttribute,
  buildStepProblems,
  creationAttribute,
  creationSkillRank,
  currentOrigin,
  freeTagSkill,
  hasSurvivorTrait,
  isCreationTag,
  isRobot,
  maxCreationPerks,
  maxTagSkills,
  missingPerkRequirements,
  skillPointsLeft,
  specialPointsLeft,
} from '../../engine/character';
import { needsTrinket, startingGear, withRolledAmount } from '../../engine/gear';
import { character } from '../../engine/store';
import { CharacterSummary } from '../shared/character-summary';
import { ErrataIcon, ErrataNote } from '../shared/controls';
import { JoinCampaignCard } from '../shared/join-campaign-card';

export function BuildMode() {
  const s = character.step;
  return (
    <>
      {s === 0 && <StepOrigin />}
      {s === 1 && <StepSpecial />}
      {s === 2 && <StepSkills />}
      {s === 3 && <StepPerks />}
      {s === 4 && <StepGear />}
      {s === 5 && <StepReview />}
    </>
  );
}

function StepOrigin() {
  return (
    <section className="step on" data-s="0">
      <BuildCampaignCard />
      <h2>1. Who are you, and where do you come from?</h2>
      <p className="lede">
        Your origin is the biggest choice you make. It sets a special trait, some limits, and which starting
        gear you can pick. Tap one to see the full effect — you can change it later.
      </p>
      <div className="row2">
        <div>
          <label className="f" htmlFor="nm">
            Character name
          </label>
          <input
            type="text"
            id="nm"
            placeholder="e.g. Nora Vance"
            autoComplete="off"
            value={character.name}
            onChange={(e) => actions.setName(e.target.value)}
          />
        </div>
        <div>
          <label className="f" htmlFor="cn">
            One-line concept (optional)
          </label>
          <input
            type="text"
            id="cn"
            placeholder="e.g. Ex-raider trying to go straight"
            autoComplete="off"
            value={character.concept}
            onChange={(e) => actions.setConcept(e.target.value)}
          />
        </div>
      </div>
      <div className="grid" id="origins">
        {ORIGINS.map((o) => (
          <button
            key={o.id}
            className={'card ' + (character.origin === o.id ? 'on' : '')}
            data-o={o.id}
            aria-pressed={character.origin === o.id}
            onClick={() => actions.chooseOrigin(o.id)}
          >
            <h3>
              {o.n}
              {o.id === 'vault' && <ErrataIcon k="vaultkid" />}
            </h3>
            <p className="short">{o.s}</p>
            <span className="pill gold">Trait: {o.trait}</span>
            {o.id === 'vault' && <ErrataNote k="vaultkid" />}
            <ul>
              {o.good.map((g, i) => (
                <li key={'g' + i} className="plus">
                  {g}
                </li>
              ))}
              {o.bad.map((g, i) => (
                <li key={'b' + i} className="minus">
                  {g}
                </li>
              ))}
            </ul>
          </button>
        ))}
      </div>
      <div id="survivor">
        {character.origin === 'surv' && (
          <>
            <h2 style={{ marginTop: 22, fontSize: 28 }}>
              Survivor traits{' '}
              <span className={'pill ' + (character.traits.length === 2 ? 'gold' : '')}>
                {character.traits.length}/2 chosen
              </span>
            </h2>
            <p className="lede">Pick two. Each has an upside (green) and a catch (red).</p>
            <div className="grid">
              {TRAITS.map((t) => (
                <button
                  key={t.id}
                  className={'card ' + (character.traits.includes(t.id) ? 'on' : '')}
                  data-t={t.id}
                  aria-pressed={character.traits.includes(t.id)}
                  onClick={() => actions.toggleTrait(t.id)}
                >
                  <h3>{t.n}</h3>
                  <ul>
                    <li className="plus">{t.g}</li>
                    {t.b !== '—' && <li className="minus">{t.b}</li>}
                  </ul>
                </button>
              ))}
            </div>
          </>
        )}
      </div>
      <details className="note">
        <summary>
          <b>New to 2d20? How a roll works (30 seconds)</b>
        </summary>
        <p>
          When you try something risky, the GM picks a <b>skill</b> and an <b>attribute</b> and sets a
          difficulty (usually 0–3). Add them together to get your <b>target number (TN)</b>. Roll 2d20: each
          die that lands <b>at or under the TN</b> is one success. Meet the difficulty and you succeed. If the
          skill is <b>tagged</b>, any die at or under the skill's rank counts as <b>two</b> successes. A 20
          causes a complication.
        </p>
        <p>Example: Sneak 2 + Agility 7 = TN 9. Roll 4 and 13 → one success.</p>
        <p>
          Damage uses <b>Combat Dice (CD)</b>, ordinary d6s read like this:
        </p>
        <div className="dice">
          <div>
            1<b>1</b>
          </div>
          <div>
            2<b>2</b>
          </div>
          <div>
            3<b>0</b>
          </div>
          <div>
            4<b>0</b>
          </div>
          <div>
            5<b>1+E</b>
          </div>
          <div>
            6<b>1+E</b>
          </div>
        </div>
        <p>
          “E” is an <b>Effect</b>, which triggers weapon extras like Piercing or Vicious.
        </p>
      </details>
    </section>
  );
}

function StepSpecial() {
  const L = specialPointsLeft();
  return (
    <section className="step on" data-s="1">
      <h2>2. S.P.E.C.I.A.L. attributes</h2>
      <p className="lede">
        Seven attributes describe your body and mind. Each starts at 5 and you get 5 points to raise them, up
        to 10. You can drop any one to 4 to get an extra point. Higher numbers make rolls easier, so put
        points where your character shines.
      </p>
      <div className="tools">
        <span className={'counter' + (L < 0 ? ' over' : '')} id="spc">
          Points left <b>{L}</b>
        </span>
        {[
          ['bal', 'Balanced'],
          ['foc', 'Focused'],
          ['spe', 'Specialised'],
          ['rst', 'Reset'],
        ].map(([k, l]) => (
          <button key={k} className="btn ghost" data-arr={k} onClick={() => actions.applySpecialPreset(k)}>
            {l}
          </button>
        ))}
      </div>
      <p className="tn" style={{ marginTop: -6 }}>
        The preset buttons fill your highest values into the attributes that suit your origin’s tagged skills
        best; adjust after.
      </p>
      <div id="gifted">
        {hasSurvivorTrait('gift') && (
          <div className="note">
            <b>Gifted:</b> pick two attributes to get a free +1.{' '}
            {SPECIAL_KEYS.map((k) => (
              <button
                key={k}
                className="tagbtn"
                style={
                  character.gifted.includes(k) ? { background: 'var(--gold)', color: '#1b2a44' } : undefined
                }
                data-g={k}
                onClick={() => actions.toggleGiftedAttribute(k)}
              >
                {k}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className="grid" id="special">
        {character.lv.length > 0 && (
          <p className="note" style={{ gridColumn: '1/-1' }}>
            These are your level 1 values. Attribute gains from levelling up are in step 7.
          </p>
        )}
        {SPECIAL_KEYS.map((k) => {
          const v = creationAttribute(k),
            b = baseAttribute(k),
            mx = attributeMax(k),
            sk = SKILLS.filter((s) => s[1] === k).map((s) => s[0]);
          return (
            <div key={k} className="card attr">
              <div>
                <h3>
                  {ATTRIBUTES[k][0]} <span className="pill">{k}</span>
                  {mx !== 10 && <span className="pill red">max {mx}</span>}
                </h3>
                <p>{ATTRIBUTES[k][1]}</p>
              </div>
              <div className="stepper">
                <button
                  data-a={k}
                  data-v="-1"
                  disabled={v <= b - 1}
                  aria-label={'Lower ' + ATTRIBUTES[k][0]}
                  onClick={() => actions.adjustAttribute(k, -1)}
                >
                  −
                </button>
                <output>{v}</output>
                <button
                  data-a={k}
                  data-v="1"
                  disabled={v >= mx || L <= 0}
                  aria-label={'Raise ' + ATTRIBUTES[k][0]}
                  onClick={() => actions.adjustAttribute(k, 1)}
                >
                  +
                </button>
              </div>
              <p className="uses">
                {sk.length ? 'Skills: ' + sk.join(', ') + '. ' : ''}
                {ATTRIBUTES[k][2]}
              </p>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StepSkills() {
  const tl = maxTagSkills(),
    tc = character.tags.length,
    L = skillPointsLeft();
  const n: React.ReactNode[] = [];
  if (character.origin === 'ghoul')
    n.push(
      <>
        <b>Ghoul:</b> Survival is tagged for free and doesn’t use one of your tags.
      </>,
    );
  if (character.origin === 'bos')
    n.push(
      <>
        <b>Brotherhood:</b> you get 4 tags, and at least one must be Energy Weapons, Science or Repair.
      </>,
    );
  if (character.origin === 'vault')
    n.push(
      <>
        <b>Vault Dweller:</b> you get a 4th tag of your choice.
      </>,
    );
  if (hasSurvivorTrait('edu'))
    n.push(
      <>
        <b>Educated:</b> +1 tag.
      </>,
    );
  if (isRobot())
    n.push(
      <>
        <b>Mister Handy:</b> without a pincer arm you can’t use Lockpick, Repair or Throwing. Melee and
        Unarmed are rarely useful unless you take a buzz-saw or pincer.
      </>,
    );
  n.push(
    <>
      Not sure? Pick the skills your character would use every day: one way to fight, one way to talk or
      sneak, one practical skill.
    </>,
  );
  return (
    <section className="step on" data-s="2">
      <h2>3. Tag skills and buy ranks</h2>
      <p className="lede">
        Tag skills are your specialities: they start at rank 2 and score <b>double successes</b> more often.
        Then spend skill points (9 + your Intelligence) to buy ranks, 1 point each. No skill can go above rank
        3 at character creation. Each card shows your target number: attribute + rank.
      </p>
      <div className="tools">
        <span className="counter" id="tgc">
          Tags{' '}
          <b>
            {tc}/{tl}
          </b>
        </span>
        <span className={'counter' + (L < 0 ? ' over' : '')} id="skc">
          Skill points left <b>{L}</b>
        </span>
      </div>
      <div id="tagnote">
        <div className="note">
          {n.map((x, i) => (
            <span key={i}>
              {i > 0 && <br />}
              {x}
            </span>
          ))}
        </div>
      </div>
      <div className="grid" id="skills">
        {character.lv.length > 0 && (
          <p className="note" style={{ gridColumn: '1/-1' }}>
            These are your level 1 ranks. Ranks gained by levelling up are in step 7.
          </p>
        )}
        {SKILLS.map(([s, a, t]) => {
          const tg = isCreationTag(s),
            r = creationSkillRank(s),
            free = s === freeTagSkill(),
            b = character.buy[s] || 0;
          return (
            <div key={s} className={'skill ' + (tg ? 'tag' : '')}>
              <div>
                <h3>
                  {s} <span className="pill">{a}</span>
                </h3>
                <span className="tn">
                  Target number <b>{creationAttribute(a) + r}</b> ({a} {creationAttribute(a)} + rank {r})
                  {tg ? ` · double success on ${r} or less` : ''}
                </span>
              </div>
              <div className="stepper">
                <button
                  data-k={s}
                  data-v="-1"
                  disabled={b <= 0}
                  aria-label={'Lower ' + s}
                  onClick={() => actions.adjustSkill(s, -1)}
                >
                  −
                </button>
                <output>{r}</output>
                <button
                  data-k={s}
                  data-v="1"
                  disabled={r >= 3 || L <= 0}
                  aria-label={'Raise ' + s}
                  onClick={() => actions.adjustSkill(s, 1)}
                >
                  +
                </button>
              </div>
              <p className="d">{t}</p>
              <div>
                <button
                  className="tagbtn"
                  data-tag={s}
                  disabled={free}
                  aria-pressed={tg}
                  onClick={() => actions.toggleTagSkill(s)}
                >
                  {free ? 'Tagged (free)' : tg ? 'Tagged ✓' : 'Tag this skill'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function StepPerks() {
  const [q, setQ] = useState(''),
    [showAll, setAll] = useState(false);
  const ql = q.toLowerCase();
  const list = PERKS.map((p) => {
    let m = missingPerkRequirements(p, 1, 0);
    if (p[5] && character.perks.includes(p[5]))
      m = m.filter((x) => x !== 'not with ' + p[5]).concat(['not with ' + p[5]]);
    return { p, m };
  }).filter(
    ({ p, m }) =>
      (showAll || !m.length || character.perks.includes(p[0])) &&
      (!ql || (p[0] + p[3]).toLowerCase().includes(ql)),
  );
  return (
    <section className="step on" data-s="3">
      <h2>4. Pick your first perk</h2>
      <p className="lede">
        Perks are special edges — a re-roll here, extra damage there. You start with one. Only perks you
        qualify for right now are shown; flip the switch to see the rest and what they need.
      </p>
      <div className="tools">
        <span className="counter" id="pkc">
          Perks{' '}
          <b>
            {character.perks.length}/{maxCreationPerks()}
          </b>
        </span>
        <input
          type="text"
          id="pkq"
          placeholder="Search perks…"
          style={{ maxWidth: 260 }}
          aria-label="Search perks"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}>
          <input
            type="checkbox"
            id="pkall"
            style={{ width: 22, height: 22 }}
            checked={showAll}
            onChange={(e) => setAll(e.target.checked)}
          />{' '}
          Show locked perks
        </label>
      </div>
      <div className="grid" id="perks">
        {list.length ? (
          list.map(({ p, m }) => {
            const on = character.perks.includes(p[0]),
              locked = m.length > 0 && !on;
            const req =
              Object.entries(p[2])
                .map(([k, v]) => (k === 'L' ? 'Level ' + v : k + ' ' + v))
                .join(', ') || 'None';
            return (
              <button
                key={p[0]}
                className={'card perk ' + (on ? 'on' : '') + ' ' + (locked ? 'locked' : '')}
                data-p={p[0]}
                aria-disabled={locked ? 'true' : undefined}
                aria-pressed={on}
                onClick={() => {
                  if (!locked) actions.toggleCreationPerk(p[0]);
                }}
              >
                <h3>
                  {p[0]}
                  {PERK_ERRATA[p[0]] && <ErrataIcon k={PERK_ERRATA[p[0]]} id="c" />}
                </h3>
                <span>{p[3]}</span>
                {PERK_ERRATA[p[0]] && <ErrataNote k={PERK_ERRATA[p[0]]} id="c" />}
                <span className="req">
                  Needs: {req}
                  {p[1] > 1 ? ` · up to ${p[1]} ranks over time` : ''}
                </span>
                {m.length > 0 && <span className="pill red">Missing: {m.join(', ')}</span>}
              </button>
            );
          })
        ) : (
          <p>No perks match.</p>
        )}
      </div>
    </section>
  );
}

function GearChoice({ k, opts, label }: { k: string; opts: string[]; label?: string }) {
  return (
    <select
      data-pick={k}
      aria-label={label || 'Choose'}
      value={character.picks[k]}
      onChange={(e) => actions.chooseGearOption(k, e.target.value)}
    >
      {opts.map((o) => (
        <option key={o}>{o}</option>
      ))}
    </select>
  );
}

function StepGear() {
  const origin = currentOrigin();
  if (!origin)
    return (
      <section className="step on" data-s="4">
        <GearIntro />
        <div className="grid" id="packs">
          <p>Choose an origin first.</p>
        </div>
        <div id="packitems" />
      </section>
    );
  const list = GEAR_PACKS[origin.pack];
  const { pack, P } = startingGear();
  const noP = isRobot() && !pack.includes('Arm: Pincer');
  return (
    <section className="step on" data-s="4">
      <GearIntro />
      <div className="grid" id="packs">
        {list.map((p) => (
          <button
            key={p.n}
            className={'card ' + (character.pack === p.n ? 'on' : '')}
            data-pk={p.n}
            aria-pressed={character.pack === p.n}
            onClick={() => actions.chooseGearPack(p.n)}
          >
            <h3>
              {p.n}
              {origin.pack === 'sm' && <ErrataIcon k="nohead" id={'pk' + p.n} />}
              {p.n === 'Skirmisher' && <ErrataIcon k="skirm" id="pk" />}
            </h3>
            <p className="short">{p.s}</p>
            {origin.pack === 'sm' && <ErrataNote k="nohead" id={'pk' + p.n} />}
            {p.n === 'Skirmisher' && <ErrataNote k="skirm" id="pk" />}
            <ul>
              {p.i.map((x, i) => (
                <li key={i}>{typeof x === 'string' ? x : x.p.join(' or ')}</li>
              ))}
            </ul>
          </button>
        ))}
      </div>
      <div id="packitems">
        {P && (
          <>
            <div className="row2" style={{ marginTop: 18 }}>
              <div className="card">
                <h3>Your {P.n} kit</h3>
                <ul className="items">
                  {P.i.map((it, i) =>
                    typeof it === 'string' ? (
                      <li key={i}>{withRolledAmount(it)}</li>
                    ) : (
                      <li key={i}>
                        {it.l || 'Choose'}: <GearChoice k={P.n + ':' + i} opts={it.p} label={it.l} />
                      </li>
                    ),
                  )}
                </ul>
              </div>
              <div className="card">
                <h3>From your tag skills</h3>
                <ul className="items">
                  {[...character.tags, freeTagSkill()].filter(Boolean).map((s) => {
                    const t = TAG_SKILL_ITEMS[s];
                    return (
                      <li key={s}>
                        <b>{s}:</b>{' '}
                        {typeof t === 'string' ? (
                          withRolledAmount(t)
                        ) : (
                          <GearChoice k={'tag:' + s} opts={t.p} label={s + ' item'} />
                        )}
                      </li>
                    );
                  })}
                  {![...character.tags, freeTagSkill()].filter(Boolean).length && (
                    <li>Tag some skills in step 3 to get extra kit.</li>
                  )}
                </ul>
              </div>
            </div>
            {noP && (
              <div className="note">
                <b>No pincer arm:</b> you can’t make unarmed attacks, handle objects, or use Lockpick, Repair
                or Throwing.
              </div>
            )}
            {isRobot() && (
              <div className="note">
                Each weapon arm comes with 20 shots of ammo. Arm weapon stats: 10mm auto pistol (core book
                p.95), flamer (p.106), laser emitter (p.101); the buzz-saw hits for 3 CD Piercing 1, the
                pincer for 2 CD.
              </div>
            )}
            <div className="tools">
              <button className="btn" id="roll" onClick={actions.rollGear}>
                Roll the dice
              </button>
              <span className="tn">
                Settles every “+ CD” amount{needsTrinket() ? ' and rolls a trinket' : ''}.
              </span>
            </div>
            {needsTrinket() && (
              <>
                <label className="f" htmlFor="trk">
                  Personal trinket — once per quest, a quiet moment with it restores 1 Luck Point
                </label>
                <div style={{ display: 'flex', gap: 8 }}>
                  <input
                    type="text"
                    id="trk"
                    value={character.trinket}
                    placeholder="Describe it, or roll"
                    onChange={(e) => actions.setTrinket(e.target.value)}
                  />
                  <button className="btn ghost" id="trroll" onClick={actions.rollTrinket}>
                    Roll d20
                  </button>
                </div>
              </>
            )}
          </>
        )}
      </div>
    </section>
  );
}
const GearIntro = () => (
  <>
    <h2>5. Starting gear</h2>
    <p className="lede">
      Pick one equipment pack for your origin. Where a pack offers a choice, pick from the menu. Your tag
      skills also give you extra kit. Amounts written like “6 + 3 CD” mean 6 plus a roll of three Combat Dice
      — hit <b>Roll the dice</b> to settle them. Your starting weapons and armour are equipped for you; you
      can change them, fit mods and add more in Play mode.
    </p>
  </>
);

function StepReview() {
  return (
    <section className="step on" data-s="5">
      <h2>6. Review</h2>
      <p className="lede">
        Here is your survivor. Fix anything flagged in red, then start playing. In Play mode you track HP and
        ammo, fire weapons, manage armour and inventory, level up, and download the PDF sheet.
      </p>
      <div id="warnB">
        <BuildWarnings />
      </div>
      <div className="tools">
        <button className="btn gold" id="startplay" onClick={actions.startPlaying}>
          Start playing
        </button>
      </div>
      <label className="f" htmlFor="notes2">
        Background and appearance notes (go on the sheet)
      </label>
      <textarea
        id="notes2"
        placeholder="Where did they grow up? What do they want? What do they look like?"
        value={character.notes}
        onChange={(e) => actions.setNotes(e.target.value)}
      />
      <div id="reviewB">
        <CharacterSummary />
      </div>
    </section>
  );
}
export function BuildWarnings() {
  const p = buildStepProblems(5);
  return p.length ? (
    <div className="note">
      <b>Still to do</b>
      <ul className="warn">
        {p.map((x) => (
          <li key={x}>{x}</li>
        ))}
      </ul>
    </div>
  ) : (
    <div className="note">
      <b>All rules checks pass.</b> Your character is ready.
    </div>
  );
}
const BuildCampaignCard = () => (
  <div className="camphost" data-where="build">
    <JoinCampaignCard compact />
  </div>
);
