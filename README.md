# Fallout 2d20 Character Creator

Live: https://rajeevram-umami.github.io/Fallout-creator/

One self-contained page (`index.html`): build a character, play it (weapons, ammo, armour, inventory, level up), print an editable PDF, and run games with the GM tools (roll tables, encounter tracker, campaign sync).

## How it's built

React 18 + TypeScript, bundled by Vite into a single `index.html` (scripts and styles inlined), so GitHub Pages serves it as-is and the file still works when sent to someone.

```
app/
  index.html               page shell (fonts, meta, #root)
  vite.config.ts           single-file build, output to ../index.html
  src/
    main.tsx               entry: tidy the saved character, then render <App />
    styles.css             all styles
    data/                  game data only, no app state (rulebook tables)
      attributes, origins, perks, weapons, weapon-mods, apparel, items, gear-packs,
      roll-tables, bestiary, enemies, body, survival, errata, navigation,
      game-icons (artwork), indicator-icons (small icons and which labels get them)
    engine/                rules and state, no React
      store.ts             the character, saving, and the change notification React listens to
      actions.ts           every action the UI can take, grouped by screen
      character.ts         S.P.E.C.I.A.L., skills, perks, level, derived stats
      apparel.ts           wearing rules and DR by location;  power-armour.ts
      weapons.ts           to-hit, damage, mods, ammo
      inventory.ts         items, effects, HP, Luck, caps, carry weight;  survival.ts (needs)
      gear.ts              the starting gear pack;  level-up.ts
      roll-tables.ts       GM tables: rolling, giving results, describing loot
      encounter.ts         GM combat: enemies, DR by location, hits, loot
      dice.ts              d20s, combat dice and the dice roller
      campaign.ts          campaign sync (players and GM)
      save.ts, pdf.ts      save codes and files; the editable PDF sheet
      labels.ts            matching labels to icons and hit locations
    ui/                    React components
      app.tsx              picks the mode: Build, Play or GM
      use-engine.ts        re-render on engine changes
      layout/              header, stats bar, build footer, toast
      build/               the six build steps
      play/                one file per Play tab (weapons, apparel, status, inventory, level up, sheet)
      gm/                  GM mode: roll tables, encounter tracker, campaign tab
      shared/              icons, controls, body map, character summary, dice roller, join-campaign card
```

**How a change flows.** A component calls an action (`actions.fireWeapon(id)`). The action changes `character` (or GM/campaign state) and calls `commitChange()`, which tidies the character, saves it to the device (and the campaign), and calls `notify()`. Every component re-renders through `useEngine()` and reads the new numbers straight from the engine. Components never change engine state themselves; short-lived UI state (an open panel, a half-typed search) lives in the component.

**Naming.**
- Actions are verbs that say what they do: `equipApparel`, `adjustHP`, `rollEnemyLoot`, `playCampaignCharacter`.
- Engine reads are nouns or questions: `derivedStats()`, `skillRank(skill)`, `isRobot()`, `wornApparel()`.
- Game data constants are `UPPER_CASE` (`WEAPONS`, `ROLL_TABLES`); each table has a comment describing its row format.
- Files are `kebab-case`; components are `PascalCase` and named for what they show (`WeaponsTab`, `EnemyCard`).
- The saved character keeps its original short property names (`d`, `buy`, `eq`, `weq`, …) so existing saves keep loading. Each one is documented on the `Character` interface in `engine/store.ts`.

```bash
npm install
npm run dev        # live-reloading dev server
npm run build      # type-check, then write index.html
npm run format     # Prettier
```

Commit the rebuilt `index.html` with your changes: that file is what the site serves (CI checks it matches the source). TypeScript runs in strict mode, with null checks and implicit `any` relaxed for the rules engine, which came from the earlier plain-JavaScript version.

## Campaign server

`supabase/schema.sql` is the live database (Supabase project "fallout-campaigns"). The browser can only call its functions, never the tables. Players join with the player code; each device playing a character holds its own secret for it, and anyone with the player code can open a campaign character on another device (`open_character`), which issues that device a secret. GM codes stay on the GM's device. The GM can change the player code (`gm_change_code`): every character's secrets are reset, so players are signed out until they join with the new code, which carries on as the same character. `tests/mock-supabase.js` mirrors the same rules for the tests; change both together.

## Tests

Automated browser tests cover every feature, so a big change can be checked in one command.

```bash
npm install
npx playwright install chromium   # first time only
npm test                          # build, then run everything
npm run test:report               # open the last HTML report
npx playwright test level         # run one file
```

They also run on GitHub for every push (Actions → Tests).

| File | Covers |
| --- | --- |
| `tests/build.spec.js` | Origins, S.P.E.C.I.A.L. limits, presets, derived stats, tags, skills, perks, traits, gear packs, review checks |
| `tests/play.spec.js` | HP/rads/Luck, weapon TN and damage, equip, firing and ammo, mods, armour DR and slot rules, inventory, chems, caps, carry weight |
| `tests/level.spec.js` | XP, level-up steps, skipping, back/cancel/undo, rank cap |
| `tests/save-pdf.spec.js` | Save code, save file, old-save migration, the fillable PDF (fields are read back and checked) |
| `tests/gm.spec.js` | Every roll table, picking rows, giving results, errata notes, the encounter tracker (DR, immunity, location, loot, XP) |
| `tests/sync.spec.js` | Campaign codes, roster, sending items/caps/XP, loot targeting, wrong codes, character secrets, leaving/removing, picking up a character on another device, the GM changing the player code |
| `tests/features.spec.js` | Dice roller (tests, crits, complications, re-rolls, combat dice, AP), injuries and conditions, body types, AP pools, needs, stash, favourites, power armour |
| `tests/smoke.spec.js` | Every screen on phone and desktop with no JavaScript errors |

Notes:
- Any JavaScript error on the page fails the test.
- Dice are seeded, so rolls repeat run to run.
- Campaign sync is tested against an in-memory copy of the server (`tests/mock-supabase.js`), never the live database. `supabase/schema.sql` is the real server's schema; if you change one, change the other.
- `tests/helpers.js` has `vaultDweller()`, a ready-made level 1 character to start tests from.

## Credits

Icons from [game-icons.net](https://game-icons.net) by Lorc, Delapouite, sbed and Carl Olsen, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Fallout is © Bethesda; the 2d20 rules are © Modiphius. This is an unofficial fan tool.
