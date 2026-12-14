// Play → Level up: XP, and a step-by-step level up (health, skill, perk, finish).
import { useState } from 'react';
import { ATTRIBUTES, SKILLS, SPECIAL_KEYS } from '../../data/attributes';
import { PERK_ERRATA } from '../../data/errata';
import { PERKS } from '../../data/perks';
import { actions } from '../../engine/actions';
import {
  attribute,
  attributeMax,
  characterLevel,
  derivedStats,
  isTagSkill,
  maxSkillRank,
  missingPerkRequirements,
  perkRank,
  skillRank,
  xpForLevel,
} from '../../engine/character';
import { describeLevelUp, isLevelUpPerkComplete, withoutLevelUpDraft } from '../../engine/level-up';
import { pdfFallbackUrl } from '../../engine/pdf';
import { character, sheetStatus } from '../../engine/store';
import { ErrataIcon, ErrataNote, NumberField } from '../shared/controls';
import { Pill } from '../shared/icons';

export function SheetStatus({ id }: { id: string }) {
  return (
    <span id={id} role="status">
      {pdfFallbackUrl ? (
        <>
          Downloads aren’t available on this shared link.{' '}
          <a href={pdfFallbackUrl} target="_blank" rel="noopener">
            Try opening the PDF
          </a>
          . If that doesn’t work, ask for the standalone HTML version of this creator, which can download the
          sheet.
        </>
      ) : (
        sheetStatus
      )}
    </span>
  );
}

function XpCards() {
  const level = characterLevel(),
    need = xpForLevel(level + 1),
    prev = xpForLevel(level),
    pct = Math.max(0, Math.min(100, ((character.xp - prev) / (need - prev)) * 100));
  const [add, setAdd] = useState('');
  return (
    <div className="row2">
      <div className="card">
        <span className="tn">Current level</span>
        <div className="lvbig">{level}</div>
        <div className="prog">
          <i style={{ width: pct + '%' }} />
        </div>
        <span className="tn">
          <b>{character.xp}</b> XP · level {level + 1} at <b>{need}</b> XP
        </span>
      </div>
      <div className="card">
        <label className="f" htmlFor="xpadd">
          Add XP from your last session
        </label>
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
          <input
            type="number"
            id="xpadd"
            min="0"
            inputMode="numeric"
            placeholder="e.g. 150"
            value={add}
            onChange={(e) => setAdd(e.target.value)}
          />
          <button
            className="btn"
            id="xpgo"
            onClick={() => {
              actions.addXP(parseInt(add, 10) || 0);
              setAdd('');
            }}
          >
            Add XP
          </button>
        </div>
        <label className="f" htmlFor="xpv" style={{ marginTop: 10 }}>
          Or set total XP
        </label>
        <NumberField id="xpv" min="0" value={character.xp} onCommit={actions.setXP} />
      </div>
    </div>
  );
}

function PerkStep({ level }: { level: number }) {
  const lu = character.lu,
    showAll = !!character.luall,
    q = (character.luq || '').toLowerCase();
  const list = PERKS.map((p) => ({
    p,
    m: missingPerkRequirements(p, level + 1, perkRank(p[0]) - (lu.perk === p[0] ? 1 : 0)),
  })).filter(({ p, m }) =>
    lu.perk ? lu.perk === p[0] : (showAll || !m.length) && (!q || (p[0] + p[3]).toLowerCase().includes(q)),
  );
  return (
    <>
      <p>
        {lu.perk
          ? 'Tap the perk again to pick a different one.'
          : 'Choose one perk. Perks you already have can be taken again for their next rank, once you reach the level shown.'}
      </p>
      <div className="tools" hidden={!!lu.perk}>
        <input
          type="text"
          id="luq"
          value={character.luq || ''}
          placeholder="Search perks…"
          style={{ maxWidth: 240 }}
          aria-label="Search perks"
          onChange={(e) => actions.filterLevelUpPerks(e.target.value, showAll)}
        />
        <label style={{ display: 'flex', gap: 6, alignItems: 'center', fontWeight: 600, fontSize: 14 }}>
          <input
            type="checkbox"
            id="luall"
            checked={showAll}
            onChange={(e) => actions.filterLevelUpPerks(character.luq || '', e.target.checked)}
            style={{ width: 22, height: 22 }}
          />{' '}
          Show locked
        </label>
      </div>
      <div className="grid">
        {list.length ? (
          list.map(({ p, m }) => {
            const own = perkRank(p[0]) - (lu.perk === p[0] ? 1 : 0),
              on = lu.perk === p[0];
            return (
              <button
                key={p[0]}
                className={'card perk ' + (on ? 'on' : '') + ' ' + (m.length && !on ? 'locked' : '')}
                data-lpk={p[0]}
                aria-disabled={m.length && !on ? 'true' : undefined}
                onClick={() => actions.chooseLevelUpPerk(p[0])}
              >
                <h3>
                  {p[0]}
                  {own ? (
                    <>
                      {' '}
                      <Pill className="gold" text={'rank ' + (own + 1)} />
                    </>
                  ) : null}
                  {PERK_ERRATA[p[0]] && <ErrataIcon k={PERK_ERRATA[p[0]]} id="l" />}
                </h3>
                <span>{p[3]}</span>
                {PERK_ERRATA[p[0]] && <ErrataNote k={PERK_ERRATA[p[0]]} id="l" />}
                {m.length > 0 && <span className="pill red">Missing: {m.join(', ')}</span>}
              </button>
            );
          })
        ) : (
          <p>No perks match.</p>
        )}
      </div>
      {lu.perk === 'Intense Training' && (
        <div className="note">
          <b>Intense Training:</b> pick an attribute to raise by 1.
          <div className="pickgrid">
            {SPECIAL_KEYS.map((k) => {
              const v = withoutLevelUpDraft(() => attribute(k));
              return (
                <button
                  key={k}
                  data-lit={k}
                  className={lu.it === k ? 'on' : undefined}
                  disabled={v >= attributeMax(k)}
                  onClick={() => actions.chooseIntenseTrainingAttribute(k)}
                >
                  <b>{ATTRIBUTES[k][0]}</b>
                  <small>
                    {v} → {v + 1}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {lu.perk === 'Skilled' && (
        <div className="note">
          <b>Skilled:</b> +1 to two skills, or tap one skill twice for +2. ({lu.sk2.length}/2){' '}
          <button className="tagbtn" data-lu="sk2clear" onClick={() => actions.levelUpStep('sk2clear')}>
            Clear
          </button>
          <div className="pickgrid">
            {SKILLS.map(([s]) => {
              const r = skillRank(s),
                n = lu.sk2.filter((x) => x === s).length;
              return (
                <button
                  key={s}
                  data-ls2={s}
                  className={n ? 'on' : undefined}
                  disabled={(r >= maxSkillRank() || lu.sk2.length >= 2) && !n}
                  onClick={() => actions.addSkilledPerkSkill(s)}
                >
                  <b>{s}</b>
                  <small>
                    rank {r}
                    {n ? ` (+${n})` : ''}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}
      {lu.perk === 'Tag!' && (
        <div className="note">
          <b>Tag!:</b> pick a new tag skill (+2 ranks, max {maxSkillRank()}).
          <div className="pickgrid">
            {SKILLS.filter(([s]) => withoutLevelUpDraft(() => !isTagSkill(s))).map(([s]) => {
              const r = withoutLevelUpDraft(() => skillRank(s));
              return (
                <button
                  key={s}
                  data-ltg={s}
                  className={lu.tagp === s ? 'on' : undefined}
                  onClick={() => actions.chooseTagPerkSkill(s)}
                >
                  <b>{s}</b>
                  <small>
                    rank {r} → {Math.min(maxSkillRank(), r + 2)}
                  </small>
                </button>
              );
            })}
          </div>
        </div>
      )}
      <div className="tools">
        <button
          className="btn gold"
          data-lu="next"
          disabled={!(lu.perk && isLevelUpPerkComplete(lu))}
          onClick={() => actions.levelUpStep('next')}
        >
          Confirm {lu.perk || 'perk'}
        </button>
        <SkipStepButton />
      </div>
    </>
  );
}
const SkipStepButton = () => (
  <button className="btn ghost" data-lu="skip" onClick={() => actions.levelUpStep('skip')}>
    Skip — I’ll update it myself
  </button>
);

export function LevelUpTab() {
  if (!character.origin)
    return (
      <div id="lvl">
        <p className="note">Create your character first (step 1).</p>
      </div>
    );
  const level = characterLevel(),
    need = xpForLevel(level + 1),
    lu = character.lu;
  if (!lu) {
    const ready = character.xp >= need;
    return (
      <div id="lvl">
        <XpCards />
        <div className="tools">
          <button className="btn gold" id="lvgo" disabled={!ready} onClick={actions.startLevelUp}>
            Level up to {level + 1}
          </button>
          <button className="btn ghost" id="lvms" onClick={actions.startLevelUp}>
            GM awarded a level (milestone)
          </button>
          {!ready && <span className="tn">{need - character.xp} XP to go</span>}
        </div>
        {character.lv.length > 0 && (
          <div className="card">
            <h3>Level history</h3>
            <ul>
              {character.lv.map((e, k) => (
                <li key={k}>
                  <b>Level {e.to}:</b> {describeLevelUp(e)}
                </li>
              ))}
            </ul>
            <button
              className="btn ghost"
              id="lvundo"
              style={{ marginTop: 8 }}
              onClick={actions.undoLastLevel}
            >
              Undo level {level}
            </button>
          </div>
        )}
        {character.justLevelled && (
          <div className="note">
            <b>Level {level} done.</b>{' '}
            <button className="btn gold" id="pdf2" style={{ marginLeft: 6 }} onClick={actions.downloadPdf}>
              Download updated PDF
            </button>{' '}
            <SheetStatus id="status2" />
          </div>
        )}
      </div>
    );
  }
  const names = ['Health', 'Skill', 'Perk', 'Finish'];
  return (
    <div id="lvl">
      <XpCards />
      <div className="card" style={{ borderColor: 'var(--gold)' }}>
        <h3>Levelling up to {level + 1}</h3>
        <div className="dots">
          {names.map((n, i) => (
            <span key={n} className={i === lu.i ? 'on' : i < lu.i ? 'ok' : undefined}>
              {i + 1}. {n}
            </span>
          ))}
        </div>
        {lu.i === 0 &&
          (() => {
            const hp = withoutLevelUpDraft(() => derivedStats().hp);
            return (
              <>
                <p>
                  Your maximum health goes up by 1:{' '}
                  <b>
                    {hp} → {hp + 1}
                  </b>
                  .
                </p>
                <div className="tools">
                  <button className="btn gold" data-lu="hp" onClick={() => actions.levelUpStep('hp')}>
                    Add +1 max HP
                  </button>
                  <SkipStepButton />
                </div>
              </>
            );
          })()}
        {lu.i === 1 && (
          <>
            <p>
              Pick one skill to raise by 1 rank (max {maxSkillRank()}). Your tag skills are marked ★ — they
              also widen your double-success range.
            </p>
            <div className="pickgrid">
              {SKILLS.map(([s, a]) => {
                const r0 = withoutLevelUpDraft(() => skillRank(s)),
                  tn = attribute(a) + r0;
                return (
                  <button
                    key={s}
                    data-lsk={s}
                    className={lu.skill === s ? 'on' : undefined}
                    disabled={r0 >= maxSkillRank()}
                    onClick={() => actions.chooseLevelUpSkill(s)}
                  >
                    {isTagSkill(s) ? '★ ' : ''}
                    <b>{s}</b>
                    <small>
                      rank {r0} → {Math.min(maxSkillRank(), r0 + 1)} · TN {tn} → {tn + 1}
                    </small>
                  </button>
                );
              })}
            </div>
            <div className="tools">
              <button
                className="btn gold"
                data-lu="next"
                disabled={!lu.skill}
                onClick={() => actions.levelUpStep('next')}
              >
                Confirm {lu.skill || 'skill'}
              </button>
              <SkipStepButton />
            </div>
          </>
        )}
        {lu.i === 2 && <PerkStep level={level} />}
        {lu.i === 3 && (
          <>
            <p>Here’s what changes. The stats bar at the top already shows your new numbers.</p>
            <ul>
              {describeLevelUp(lu)
                .split('; ')
                .map((x, k) => (
                  <li key={k}>{x}</li>
                ))}
            </ul>
            {lu.skipped.length > 0 && (
              <div className="note">
                <b>You skipped:</b> {lu.skipped.join(', ')}. Update {lu.skipped.length > 1 ? 'these' : 'this'}{' '}
                on your sheet by hand — and remember a re-export won’t include{' '}
                {lu.skipped.length > 1 ? 'them' : 'it'}.
              </div>
            )}
            <div className="tools">
              <button className="btn gold" data-lu="finish" onClick={() => actions.levelUpStep('finish')}>
                Finish level up
              </button>
            </div>
          </>
        )}
        <div className="tools" style={{ marginTop: 6 }}>
          {lu.i > 0 && (
            <button className="btn ghost" data-lu="back" onClick={() => actions.levelUpStep('back')}>
              Back
            </button>
          )}
          <button className="btn ghost" data-lu="cancel" onClick={() => actions.levelUpStep('cancel')}>
            Cancel level up
          </button>
        </div>
      </div>
    </div>
  );
}
