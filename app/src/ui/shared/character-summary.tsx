// Character summary shown on the Build review step and the Play sheet tab.
import { ATTRIBUTES, SKILLS, SPECIAL_KEYS } from '../../data/attributes';
import { TRAITS } from '../../data/origins';
import { PERKS } from '../../data/perks';
import { damageResistanceTable } from '../../engine/apparel';
import {
  attribute,
  characterLevel,
  currentOrigin,
  derivedStats,
  isTagSkill,
  perkRank,
  skillRank,
} from '../../engine/character';
import { needsTrinket, startingGear, withRolledAmount } from '../../engine/gear';
import { character } from '../../engine/store';
import { weaponSheetRows } from '../../engine/weapons';
import { LabelTd, LabelTh, Pill } from './icons';

export function CharacterSummary() {
  const stats = derivedStats(),
    o = currentOrigin(),
    { pack, tag } = startingGear(),
    wp = weaponSheetRows();
  const perks = [...new Set([...character.perks, ...character.lv.map((e) => e.perk).filter(Boolean)])];
  const gear = [...pack, ...tag]
    .map(withRolledAmount)
    .concat(character.trinket && needsTrinket() ? ['Trinket: ' + character.trinket] : []);
  const skills = SKILLS.filter(([s]) => skillRank(s) > 0);
  return (
    <>
      <div className="row2" style={{ marginTop: 18 }}>
        <div className="card">
          <h3>{character.name || 'Unnamed survivor'}</h3>
          <p className="short">
            Level {characterLevel()} {o ? o.n : 'No origin'}
            {character.concept ? ' — ' + character.concept : ''}
          </p>
          <table>
            <tbody>
              {SPECIAL_KEYS.map((k) => (
                <tr key={k}>
                  <LabelTd t={ATTRIBUTES[k][0]} />
                  <td>
                    <b>{attribute(k)}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Derived stats</h3>
          <table>
            <tbody>
              {(
                [
                  ['Max HP', stats.hp],
                  ['Defense', stats.def],
                  ['Initiative', stats.init],
                  ['Carry weight', stats.carry + ' lbs'],
                  ['Melee damage bonus', stats.melee ? '+' + stats.melee + ' CD' : 'None'],
                  ['Luck Points', stats.luck],
                  ['Poison DR', stats.poison],
                ] as [string, any][]
              ).map((r) => (
                <tr key={r[0]}>
                  <LabelTd t={r[0]} />
                  <td>
                    <b>{String(r[1])}</b>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Damage resistance</h3>
          <table>
            <tbody>
              <tr>
                <th>Location</th>
                <LabelTh t="Physical" />
                <LabelTh t="Energy" />
                <LabelTh t="Radiation" />
              </tr>
              {damageResistanceTable().map((r) => (
                <tr key={r.n}>
                  <LabelTd t={r.n} />
                  <td>{r.p}</td>
                  <td>{r.e}</td>
                  <td>{r.r}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Skills</h3>
          <table>
            <tbody>
              {skills.length ? (
                skills.map(([s, a]) => (
                  <tr key={s}>
                    <td>
                      {s}
                      {isTagSkill(s) && (
                        <>
                          {' '}
                          <Pill text="tag" className="gold" />
                        </>
                      )}
                    </td>
                    <td>rank {skillRank(s)}</td>
                    <td>
                      TN <b>{attribute(a) + skillRank(s)}</b>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td>No ranks yet</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
        <div className="card">
          <h3>Trait &amp; perks</h3>
          <p>
            <b>{o ? o.trait : ''}</b>
            {character.origin === 'surv'
              ? ': ' +
                character.traits
                  .map((t) => TRAITS.find((x) => x.id === t).n)
                  .filter((n) => n !== 'Extra perk')
                  .join(', ')
              : ''}
          </p>
          <ul>
            {perks.map((n) => (
              <li key={n}>
                <b>{n}</b>
                {perkRank(n) > 1 ? ' (rank ' + perkRank(n) + ')' : ''} — {PERKS.find((x) => x[0] === n)[3]}
              </li>
            ))}
          </ul>
        </div>
      </div>
      <div className="card" style={{ marginTop: 12 }}>
        <h3>Weapons</h3>
        <div className="scroll">
          <table>
            <tbody>
              <tr>
                <th>Weapon</th>
                <th>Skill</th>
                <th>TN</th>
                <th>Damage</th>
                <th>Effects</th>
                <th>Rate</th>
                <th>Range</th>
                <th>Qualities</th>
              </tr>
              {wp.map((w, i) => (
                <tr key={i}>
                  <td>{w[0]}</td>
                  <td>{w[1]}</td>
                  <td>{w[2]}</td>
                  <LabelTd t={String(w[4])} />
                  <LabelTd t={w[5] || '—'} />
                  <td>{w[7]}</td>
                  <td>{w[8]}</td>
                  <LabelTd t={String(w[9] ?? '')} />
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3 style={{ marginTop: 14 }}>Gear</h3>
        <p>{gear.join(' · ') || 'Choose a pack in step 5.'}</p>
      </div>
    </>
  );
}
