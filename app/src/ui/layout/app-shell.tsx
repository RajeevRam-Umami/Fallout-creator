// Header (mode buttons, icon toggle, steps/tabs), the stats bar, the build footer, toast and credits.
import { CharacterMenu } from './character-menu';
import { KEYWORD_ICONS } from '../../data/indicator-icons';
import { BUILD_STEPS, GM_TABS, PLAY_TABS } from '../../data/navigation';
import { actions } from '../../engine/actions';
import {
  buildStepProblems,
  characterLevel,
  currentOrigin,
  derivedStats,
  xpForLevel,
} from '../../engine/character';
import { currentHP, currentLuck } from '../../engine/inventory';
import { keywordKey } from '../../engine/labels';
import { character, flashedStatIndex, toastMessage, uiPrefs } from '../../engine/store';
import { Stepper } from '../shared/controls';
import { IndicatorIcon, ShortLabel, tabIcon } from '../shared/icons';

export function Header() {
  const gm = character.mode === 'gm',
    play = character.mode === 'play';
  const lvReady = currentOrigin() && character.xp >= xpForLevel(characterLevel() + 1) && !character.lu;
  let title: string, sub: string, mode;
  if (gm) {
    title = 'GM tools';
    sub = 'Every roll table in the core rulebook, grouped by use. Roll, or tap a row to pick it.';
    mode = (
      <button id="gmback" onClick={actions.closeGmTools}>
        {character.gmPrev === 'play' ? 'Back to ' + (character.name || 'character') : 'Back to building'}
      </button>
    );
  } else if (play) {
    title = character.name || 'Unnamed survivor';
    sub = `Level ${characterLevel()} ${currentOrigin() ? currentOrigin().n : ''}${character.concept ? ' · ' + character.concept : ''}`;
    mode = (
      <>
        <button id="gmopen" onClick={actions.openGmTools}>
          GM tools
        </button>
        <button id="editchar" onClick={actions.editCharacter}>
          Edit character
        </button>
      </>
    );
  } else {
    title = character.played
      ? 'Edit ' + (character.name || 'your character')
      : 'Build your wasteland survivor';
    sub = character.played
      ? 'Changing level 1 choices. Anything you gained by levelling up stays applied on top.'
      : 'A guided Fallout 2d20 character creator. Every choice explains what it does at the table, the numbers update as you go, and at the end you play your character here or take a fillable PDF sheet.';
    mode = (
      <>
        {character.played ? (
          <button id="toplay" onClick={actions.returnToPlay}>
            Back to playing
          </button>
        ) : null}
        <button id="gmopen" onClick={actions.openGmTools}>
          GM tools
        </button>
        <button id="loadhdr" onClick={actions.openLoadSave}>
          Load a saved character
        </button>
      </>
    );
  }
  const label = `Icons ${uiPrefs.icons ? 'on' : 'off'}`;
  return (
    <header>
      <div className="wrap">
        <div className="mode">
          {!gm && <CharacterMenu />}
          {mode}
          <button
            id="icontoggle"
            type="button"
            title="Show icons and colour-coded indicators"
            aria-pressed={uiPrefs.icons ? 'true' : 'false'}
            onClick={actions.toggleIcons}
          >
            <IndicatorIcon k="star" />
            {label}
          </button>
        </div>
        <h1 id="htitle">{title}</h1>
        <p id="hsub">{sub}</p>
        <p className="errleg" style={{ margin: '-6px 0 12px', fontSize: 14 }}>
          <span
            className="info"
            style={{ margin: '0 6px 0 0', background: 'var(--gold)', color: '#1b2a44' }}
            aria-hidden="true"
          >
            i
          </span>
          Marks rules that Modiphius’s official errata changed from the first printing. Tap it to see what
          changed.
        </p>
        <nav className="steps" id="steps" aria-label="Sections">
          {gm
            ? GM_TABS.map(([k, l]) => (
                <button
                  key={k}
                  data-gtab={k}
                  className={(character.gmTab || 'loot') === k ? 'on' : ''}
                  onClick={() => actions.openGmTab(k)}
                >
                  {tabIcon(k)}
                  {l}
                </button>
              ))
            : play
              ? PLAY_TABS.map(([k, l]) => (
                  <button
                    key={k}
                    data-tab={k}
                    className={(character.tab || 'weapons') === k ? 'on' : ''}
                    onClick={() => actions.openPlayTab(k)}
                  >
                    {tabIcon(k)}
                    {l}
                    {k === 'level' && (lvReady || character.lu) ? (
                      <span className="dot" aria-label="ready" />
                    ) : null}
                  </button>
                ))
              : BUILD_STEPS.map((s, i) => (
                  <button
                    key={s}
                    data-go={i}
                    className={
                      [i === character.step ? 'on' : '', i < character.step ? 'done' : '']
                        .filter(Boolean)
                        .join(' ') || undefined
                    }
                    onClick={() => actions.goToStep(i)}
                  >
                    {i + 1}. {s}
                  </button>
                ))}
        </nav>
      </div>
    </header>
  );
}

export function StatsBar() {
  const stats = derivedStats();
  const items: [string, any, string][] = [
    [
      'HP',
      character.hpCur != null || character.rads ? currentHP() + '/' + stats.hp : stats.hp,
      'Current / max HP (END + LCK)',
    ],
    ['Defense', stats.def, 'How hard you are to hit'],
    ['Initiative', stats.init, 'PER + AGI'],
    [
      'Carry',
      stats.enc.lvl ? Math.round(stats.enc.w) + '/' + stats.carry + ' lb' : stats.carry + ' lb',
      stats.enc.lvl ? stats.enc.txt : '150 + STR × 10',
    ],
    ['Melee bonus', stats.melee ? '+' + stats.melee + ' CD' : '—', 'From STR 7+'],
    ['Luck Points', stats.luck, 'Spend on re-rolls'],
  ];
  const stat = ([l, v, t]: [string, any, string]) => (
    <div key={l} className="stat" title={t}>
      <b>{String(v)}</b>
      <StatLabel text={l} />
    </div>
  );
  if (character.mode === 'play' && currentOrigin()) {
    const lc = currentLuck();
    const box = (i: number, label: string, kw: string, body: any) => (
      <div className={flashedStatIndex === i ? 'flash' : undefined}>
        <StatLabel text={label} kw={kw} />
        {body}
      </div>
    );
    return (
      <div className="bar">
        <div className="wrap" id="bar">
          <div className="status" style={{ gridColumn: '1/-1' }}>
            {box(
              0,
              `HP · max ${stats.hp}`,
              'hp',
              <Stepper
                value={currentHP()}
                outLabel={`HP ${currentHP()} of ${stats.hp}`}
                onDown={() => actions.adjustHP(-1)}
                onUp={() => actions.adjustHP(1)}
                downLabel="Lose 1 HP"
                upLabel="Heal 1 HP"
                data={{ down: { 'data-hp': '-1' }, up: { 'data-hp': '1' } }}
              />,
            )}
            {box(
              1,
              'Radiation',
              'radiation',
              <Stepper
                value={character.rads || 0}
                onDown={() => actions.adjustRadiation(-1)}
                onUp={() => actions.adjustRadiation(1)}
                downLabel="Remove 1 radiation"
                upLabel="Take 1 radiation"
                data={{ down: { 'data-rad': '-1' }, up: { 'data-rad': '1' } }}
              />,
            )}
            {box(
              2,
              `Luck · max ${stats.luck}`,
              'luck',
              <Stepper
                value={lc}
                outLabel={`Luck Points ${lc} of ${stats.luck}`}
                onDown={() => actions.adjustLuck(-1)}
                onUp={() => actions.adjustLuck(1)}
                downLabel="Spend 1 Luck Point"
                upLabel="Regain 1 Luck Point"
                data={{ down: { 'data-luck': '-1' }, up: { 'data-luck': '1' } }}
              />,
            )}
          </div>
          {items
            .slice(1)
            .filter((x) => x[0] !== 'Luck Points')
            .map(stat)}
        </div>
      </div>
    );
  }
  return (
    <div className="bar">
      <div className="wrap" id="bar">
        {items.map(stat)}
      </div>
    </div>
  );
}
/** stat label: icon + short form when icons are on */
function StatLabel({ text, kw }: { text: string; kw?: string }) {
  const k = kw || keywordKey(text);
  if (!k || !KEYWORD_ICONS[k]) return <span>{text}</span>;
  const [i, c] = KEYWORD_ICONS[k];
  return (
    <span className={'k-' + c}>
      <IndicatorIcon k={i} />
      {kw && text.includes('·') ? text : <ShortLabel text={text} />}
    </span>
  );
}

export function BuildFooter() {
  if (character.mode !== 'build') return null;
  return (
    <div className="foot">
      <div className="wrap">
        <button
          className="btn ghost"
          id="back"
          disabled={character.step === 0}
          onClick={actions.previousStep}
        >
          Back
        </button>
        <span className="msg" id="msg">
          {buildStepProblems(character.step)[0] || ''}
        </span>
        <button className="btn gold" id="next" onClick={actions.nextStep}>
          {character.step === 5 ? 'Start playing' : 'Next'}
        </button>
      </div>
    </div>
  );
}
export const Toast = () => (
  <div id="toast" role="status" aria-live="polite" className={toastMessage ? 'show' : undefined}>
    {toastMessage}
  </div>
);
export const Credits = () => (
  <p className="credits wrap">
    Icons from{' '}
    <a href="https://game-icons.net" target="_blank" rel="noopener">
      game-icons.net
    </a>{' '}
    by Lorc, Delapouite, sbed and Carl Olsen, licensed{' '}
    <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">
      CC BY 3.0
    </a>
    . Fallout is © Bethesda; the 2d20 rules are © Modiphius. This is an unofficial fan tool.
  </p>
);
