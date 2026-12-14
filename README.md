# Fallout 2d20 Character Creator

Live: https://rajeevram-umami.github.io/Fallout-creator/

One self-contained page (`index.html`): build a character, play it (weapons, ammo, armour, inventory, level up), print an editable PDF, and run games with the GM tools (roll tables, encounter tracker, campaign sync).

## Tests

Automated browser tests cover every feature, so a big change can be checked in one command.

```bash
npm install
npx playwright install chromium   # first time only
npm test                          # run everything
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
| `tests/sync.spec.js` | Campaign codes, roster, sending items/caps/XP, loot targeting, wrong codes, character secrets, leaving/removing |
| `tests/features.spec.js` | Dice roller (tests, crits, complications, re-rolls, combat dice, AP), injuries and conditions, body types, AP pools, needs, stash, favourites, power armour |
| `tests/smoke.spec.js` | Every screen on phone and desktop with no JavaScript errors |

Notes:
- Any JavaScript error on the page fails the test.
- Dice are seeded, so rolls repeat run to run.
- Campaign sync is tested against an in-memory copy of the server (`tests/mock-supabase.js`), never the live database. `supabase/schema.sql` is the real server's schema; if you change one, change the other.
- `tests/helpers.js` has `vaultDweller()`, a ready-made level 1 character to start tests from.

## Credits

Icons from [game-icons.net](https://game-icons.net) by Lorc, Delapouite, sbed and Carl Olsen, licensed [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Fallout is © Bethesda; the 2d20 rules are © Modiphius. This is an unofficial fan tool.
