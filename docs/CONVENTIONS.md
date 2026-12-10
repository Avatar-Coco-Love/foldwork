# Foldwork — Conventions

Where things go and the rules that keep saves, replays and the solver
working. Read this at the start of every conversation (after
`docs/PROGRESS.md`). Add a line when a PR creates a new seam.

## Everywhere

- Dev URL params: `?screen=lesson&lesson=fold&part=1` (a Tutorial lesson; `?screen=lessons` the list), `?mode=long&screen=act&act=2` (`&screen=floor&act=3&floor=7`), `?screen=floor&loop=3&floor=2&twists=swarm,foil`, `?screen=offer&cleared=4`, `?spirit=frog`, `?screen=floor&floor=2&map=courier&size=7&seed=abc&palette=night-ink&demo=1&speed=slow&motion=on&charges=3&mites=2&relics=all&telemetry=console`.
- Rule change that alters replays → bump `LOGIC_VERSION` (`src/config.js`).
  A telemetry event's changed `data` shape → bump its `dv`.
- New random streams → `fork(runRng, 'label')`; never use `Math.random` in logic.
- Anything a floor needs to rebuild after Continue must come from the
  run seed, the template + variant, or the action log (`core/save.js`).
  New action types need a code in `core/replay.js`, or saves lose them.
- Tests: `npm test` runs the suite in one process per core (`tests/run.js
  --jobs auto`); `--times` lists the slowest tests. Keep tests independent
  of order: a shard runs every nth one.

## Rules engine (`core/`)

- Player actions → `ACTIONS` in `turn.js`; per-turn systems → `TURN_PHASES`.
  Notes one action passes between its phases go in `turn.js` `scratch`
  (reset by `act`), never as temporary fields on the state (`delete` on
  states slowed the solver: H1).
  Logic emits events; anything visible needs a case in `clipFor`
  (`render/playback.js`).
- Environment rules (plates, gates, locks) → `core/environment.js`, run
  from the `environment` turn phase; fold-time tile rules go in
  `resolveFold` next to the creature rules.
- Fold geometry → add an entry to `AXES` in `fold.js`; creature effects of a
  fold → `resolve` hook, not inside `applyFold`.
- Fold-time creature rules (pin, void drop) → `resolveFold` in `turn.js`;
  the per-cell rule is `coverEffect` (shared with the preview).
- New fold kinds a relic unlocks → `candidateActions` (`solver.js`) must
  try them, or the Hint search can say "stuck" wrongly; hold costly ones
  back in `findLine` (`hintLine.js`) as diagonals and pocket folds are.

- Ink (2.1) → tile flag `ink` (`tiles.js`). Enemies walk only on
  `enemyFooting` (footing, not ink: `reachField` leaves ink out) and read
  their distance with `fieldAt`, so one a fold left on ink can walk off.
  Soaking is `soak` in `resolveFold` (`soakCount` is the shared rule the
  preview's `soak` cue reads); damage goes through `inkHit` (`INK_DAMAGE`,
  not blockable, never the boss): relics that change ink hook in there.
- Tack (2.2) → tile flag `tack`. The only rule is in `foldMoves`
  (`fold.js`): `heldCount` caps each move's `count` and sets `m.held`,
  so everything downstream (preview, animation, solver, boss folds)
  follows. The preview's `CELL.HELD` is a folding-side cell whose whole
  stack is held. Map letter and editor key `h` (`t` is Test play).
- Ink and tack floors (F1) → floor `needs` may list `tack` (`NEEDS.tack`:
  tacks as plain floor can't win). There is no `ink` need (a soak always
  competes with a pin): an ink floor's TIP_LINES entry asserts the soak.
  Ink relic fields `blotting` / `wetInk` are read only in `inkHit`.

- Fold verbs (D5, V1) → `VERB_DEFS` in `fold.js` (how a verb lands:
  `under` tuck, `flip`, `shift` pleat; `fold.verb`, `verbOf`, error
  'bad-verb'; verb layers get `hinge` null and a verb fold never lifts).
  `validateFold` refuses 'buried' (the player under a tuck or a flip) and
  'heavy'; `applyFold`'s landings carry `under` (a tuck: moved layers at
  the cell's bottom, baseHeight 0) or `flip`, and `resolveFold` pins
  their riders (`tuckLanding`, `pinCovered`). Turn rules `rules.verb`,
  `verbFolds`, `uses.verb` (in `stateKey`); refusals 'no-verb',
  'verb-spent'. The solver tries `verb` folds (`candidateActions`,
  `noVerb` holds them back in `findLine`). Fold codes add the verb letter
  (`VERB_CODES`, replay.js; never reuse one). Player-facing data,
  `VERB_OFF` (by layout) and `applyVerb` → `core/verbs.js`; `run.verb`
  reaches `rules.verb` in `floorSetupFor` (off where VERB_OFF says).
  A new verb: a `VERB_DEFS` entry, a `VERBS` entry, a code letter, a
  sound (`SOUNDS[verb]`), a preview mark (`VERB_MARKS`), and its row in
  the floor tests' verb proofs (they loop `VERB_IDS`; a layout it
  breaks goes in `VERB_OFF`, which a test holds to be really broken).
  Preview: `pv.verb`, `pv.base`, `pv.ghost`; animation `anim.shift`
  (pleat slide, `drawPleatAnim`) and `anim.under`. HUD: `onVerb` /
  `setVerb`, key V; the floor screen's `verbMode` and `armed(crease)`.
- Verbs in runs (V2) → shop kind `verb` (`SHOP_KINDS`, `optional`: no
  starter); the spirit screen's verb row (`verbRow`, last pick in
  `meta.verb` via `ctx.setVerb`); `run.verb` in save codes (version 9,
  `CODE_VERBS`, append only); hints `VERB_HINTS` (core/hints.js; the
  floor screen's `floorHints` puts the verb's first); summary row
  `verb`; telemetry `run.start` dv 3 `verb`.

## Creatures, enemies, bosses

- Creature kinds → `CREATURE_DEFS` (`core/creatures.js`) + a shape in
  `CREATURE_SHAPES` (`render/creatures.js`). Damage goes through `damageAt`,
  falls through `fall`, steps through `stepCreature`.
- Enemy behaviors → `ENEMY_AI` in `core/enemies.js` (plans only, never
  mutates); name the key in the def's `ai`. Plan ctx: `{ field, player,
  fold }` (`fold`: this turn's crease, or null). Def flags: `pace` (slow,
  counts `rest`), `heavy` (can't be pinned), `range` (ranged lanes via
  `sightLanes`, drawn by `drawSightLanes`), `fixed` (never stranded),
  `slide` (fold-aware glide via `slidePath`; previewed by `slidePreview`).
  Turn phases get `(state, emit, { action })`. Def flag `warn` (a
  guard opens its `jaws` a turn before it bites; plan `jaws`).
  New per-creature counters must be primitives and go in `stateKey`
  (`creatureKey` in solver.js). Def flags `carry` (held item, dropped on
  death or fall) and `spawn` (`sprout` countdown, ai `spore`).
- Flyers (2.6, M1: the Paper Moth) → def flag `fly` (`isFlyer`). They path
  on their own field (`reachField(board, target, true)`: `flyFooting`,
  voids and ink included; a run of empty cells is crossed in one move by
  `flyStep`, never onto the player), which `runEnemies` keeps in
  `ctx.flyField` and `enemiesInReach` builds when one is on the board
  (strands). Ink skips them in `inkHit`; `stepCreature` only drops one
  into an empty cell; a void landing on one is `coverEffect` 'rise'
  (event `rise`, preview `EFFECT.RISE`), or 'pin' under a void that
  carries a creature. Newer creatures' hints → `CREATURE_HINTS`
  (`core/hints.js`; `boardHints(board, enemies)`).
- Bosses → def flag `boss` + `core/boss.js`; a boss's own fold goes
  through `bossFold` (turn.js), so pins, drops and swats share the rules.
  Any hit on a boss goes through `bossHit` (phase, fresh sheet, flight,
  death); def `boss.startle: false` parries bumps.
- Cutting bosses (B1, the Grand Mantis) → def `boss.cut`; logic in
  core/boss.js (`planMantis`, plans `rest` / `mark` with `line` / `cut`)
  and turn.js (`mantisCut`, `cutterLanding` from `resolveFold`, which now
  takes the player's `fold`; `coverEffect(board, from, to, fold)` gives
  'cut' / 'slice' / 'pin' for it). Its fields `mark` (a score key, no
  side), `smooth`, `cuts`, `wake` are in the solver's `creatureKey`.
  Anything that lists foldable lines reads `liveScores(state)` (turn.js:
  rules.scores plus its cuts; the state's `cutter` flag skips the scan
  elsewhere); a search builds its list with `searchScores` (solver.js:
  every straight line too). Drawing: `buildSlashMarks` (preview.js) and
  the renderer's `drawSlashMarks` pass; the cut stroke is actor `slash`.

## Floors, tiles and proofs

- New tile types → `TILE`/`TILE_DEFS` in `tiles.js` + a painter in
  `TILE_PAINTERS` (`renderer.js`; painters get the layer). Items →
  `ITEM_DEFS` + `ITEM_PAINTERS`. Glyphs on tile faces use the `glyph` token.
- Hand-made layouts → `parseMap` rows (`core/maps.js`); new symbols go in
  `MAP_LEGEND`.
- Floors → a template in `FLOOR_TEMPLATES` (`core/floors.js`). `npm test`
  proves every variant; keep `vary` cells and anchors few. List what it
  teaches in `needs` (add a check to `NEEDS` for a new tool). Use thick
  (3-high) stacks to stop folds from bypassing the lesson.
- Floor `needs` ids: `fold`, `key`, `plate`, `pin` (pin/strand/drop is
  the only clean way), `tack` (F1). Designing a template: sketch it, then run
  `checkFloor` and a 1 HP `solve` on each variant before adding it.
- `needs` are proven with diagonal creases (9g; `needHolds` →
  `cannotWin`), first on the enemy-free relaxed floors (`relaxedFloors`:
  with fewer keys than locks, one per choice of locks the keys open),
  then the full floor. A new NEEDS check
  about enemies sets `relax: false`; a new way for enemies to help the
  player (or a new key/gate kind) must be opened up in `relaxedFloor`,
  or the proofs stop being sound. Thick card is what stops diagonals:
  a thick exit row, lock or pillar can't move or be landed on.
- Fair openings: floors with enemies near the start go in
  `FAIR_OPENINGS` (`tests/floors.test.js`): no hit in the first 3 turns
  of any move/wait line. Every new template (9h on) goes in it, and in
  `TIP_LINES`: its tip's own line, replayed at 1 HP, with the events the
  tip promises.
- A template too big to solve carries a stored `line` (replay codes);
  `checkFloor` replays it. Keep it to one variant.
- Tutorial hints → `HINTS` (`core/hints.js`) + the template's `hints`.
- Seen layouts → `meta.layouts` (`core/layouts.js`: `seeLayout`,
  `layoutsFound`); the floor screen tags a fresh one through
  `ctx.seeLayout` and `hud.setTag`. Every `FLOOR_TEMPLATES` entry counts
  toward "Layouts found". A pre-9g meta counts `LAYOUTS_9G` as found
  (frozen; never add to it).

## Spirits and relics

- Spirits → `SPIRIT_DEFS` in `core/spirits.js` (hooks `gain`, `setup`,
  `rules`; `covers` hides redundant relics from offers). A new spirit is
  appended to `CODE_SPIRITS` (`saveCode.js`, 3 bits: room for 7) and its
  rule fields go in `SPIRIT_RULES` (`tests/floors.test.js`), which
  re-proves every floor's `needs` with them on and replays the boss
  arenas' stored lines with them.
- Relics → `RELIC_DEFS` in `core/relics.js` (hooks `gain`, `setup`,
  `rules`, `cleared`, `offer`) with a `rarity` from `RARITY_WEIGHTS`. A
  new in-play effect adds a `DEFAULT_RULES` field read by `turn.js`;
  limited-use effects count down in `FloorState.uses` (add it to the
  solver's `stateKey`). Run-wide state → `core/run.js`; floors get it
  through `floorSetupFor` and hand it back in `finishFloor`.

## Endless (1.x)

- Endless (1.1) → `core/endless.js`: a loop is a pure function of seed
  and loop number (`loopPlan`, streams `loop-<L>`, `loop-<L>-floor-<k>`,
  `loop-<L>-offers-<k>`); never change loop 1's streams. Floors of a run
  come from `loopFloor(floor, seed, loopOf(run))`. Anything an endless
  run adds goes in `run.endless` (optional: older saves are loop 1) and
  the save code's endless fields. The loop screen (`loopScreen`) is where
  loop-start choices go.
- Twists (endless) → `TWIST_DEFS` in `core/twists.js` (hooks `gain`,
  `rules`, `offer` ({ count, rest }, after relics), `cleanHeal`;
  `excludes` for spirits). A twist must never make a floor unwinnable
  unless it is `checked` (E4: Swarm, Foil; `core/twistCheck.js` applies
  them per floor from `core/twistTable.js`, built by
  `node tools/twist-table.js [ids]`: re-run it whenever a template
  changes; a new checked twist needs a column there). New ids are appended to `CODE_TWISTS`
  (`saveCode.js`, 4 bits: room for 16). Floors get them via
  `floorSetupFor` (`twistsOf(run)`, also a loadout's `twists`).
  `twistsOf` includes a graded run's burdens (D7); what only loop-screen
  twists do (`twistFloors`, "Twists held") uses `endlessTwists(run)`.

## Grades (D7)

- `core/grades.js` (pure): `GRADE_TWISTS` (twist ids, easiest first;
  append only), `gradeTwists(grade, spirit)` (minus a twist's
  `excludes`), `gradeOf(run)`, `canGrade({ daily, long })` (Short Runs
  only), `parseGrades(data, stats)`, `gradeOpen(meta)`, `raiseGrade(meta,
  run, BOSS_FLOOR)` (main.js endRun, after `recordRun`), `pickGrade`.
  `run.grade` (absent: 0) comes in through `createRun({ grade })`; a
  grade's burdens are twists everywhere through `twistsOf`, so a new
  rule for them goes in `TWIST_DEFS`, never in grades.js. Save code
  version 10 holds it (4 bits); challenge links add `grade=<g>`
  (ui/share.js `challengeUrl(seed, base, grade)`, `challengeGrade`).
  Scraps: the `grade` line (burdens x floors cleared, `TWIST_SCRAPS`).
- Grade picker (D7b) → `ui/gradePicker.js`: pure `gradeLines(grade)`
  (glyph, name, rung, `skips` for a twist's `excludes`), `stepGrade`,
  `gradeKeyStep`, `gradeLabel`; `gradePicker({ grade, open })` builds the
  spirit screen's row (shown for `canGrade` runs once `gradeOpen` is 1+;
  a challenge's grade is fixed). The run starts with `ctx.setGrade`
  (main.js, `pickGrade`) then `startRun({ grade })` (default 0; no dev
  param). HUD: `createHud({ grade })` adds " · G3"; the tray labels a
  grade's burdens "(grade N)" by `GRADE_TWISTS` rung. Win screen:
  `ctx.lastScraps.gradeOpened` → summary row `grade-opened`; graded runs
  get a `grade` row. Telemetry `run.start` / `run.end` `grade` (dv 4).
  Layout audit screen `spirit-grade` (a screen's `meta` is stored before
  load; `--screen` filters).

## Acts (Long Fold, D3)

- Acts (A1) → `core/acts.js`: an act is a pure function of seed and act
  number (`actPlan`, streams `act-<k>`, `act-<k>-floor-<j>`,
  `act-<k>-offers-<j>`; the between-acts offer is its act's floor 7).
  Anything a Long Fold run adds goes in `run.act` (`{ act, gate? }`;
  absent: a Short Run, older saves too) and the save code's act fields
  (version 8). Floors count within the act (`ACT_LENGTH` 7, the boss
  last); `cleared` is the run total (`clearedBefore`). The act screen
  (`actScreen`, screens.js) comes after the between-acts offer. Code that
  shows or counts floors for a whole run reads `runFloors(run)`.
- Long Fold as a mode (3.0.0) → title row `long-fold` (shown while
  `longFoldOpen(meta)`, core/stats.js), the spirit screen's `long`
  param → `ctx.startRun({ long })` (`?mode=long` still forces it). A
  Long Fold summary's New run / Retry pass `long` on. Stats `long: {
  runs, won, best }` and RunRecord `act`. Telemetry reads
  `runMode(run)` (core/acts.js) for `run.start` / `run.end` `mode`.
  How to Play's mode lines are `HOWTO_MODES` (ui/screens.js).
- Template materials (A2) → a `FLOOR_TEMPLATES` entry's `material` /
  `scores` (scores as the rows are drawn; `floorMaterial(template,
  variant)` maps them by the transform: `transformScores`,
  core/materials.js). `buildFloor` adds the material's `rules`, so every
  proof (checkFloor, NEEDS, FAIR_OPENINGS, TIP_LINES, twist and par
  tables) plays by it; paper floors keep no `rules`. `floorSetupFor`
  keeps setup rules over relics. `templatesFor(tier, templates,
  material)` defaults to paper (Short Run, endless, act 1); an act draws
  its material via `actOptions` and falls back to paper per tier (plan
  `paper` lists those floors). A foil or card template is its own entry
  with its own id (a foil copy of a paper layout too); per-tier tests
  that call `templatesFor(n)` see paper only, so material ones are proven
  by the per-template loops.
- Foil act (A3) → a material copy of a paper layout is `foilCopy(id,
  over)` (core/floors.js; id `<id>-foil`, `layout: id`): listed in
  `FOIL_COPIES` (proven on foil by the twist table, a fair opening and a
  tip line) or, for an arena, with its own `line` / `tip` / hints.
  `layout` makes Layouts found count it as its paper layout (`layoutOf`,
  core/layouts.js) and keeps it out of the Puzzle of the Day
  (`potdTemplates`). tests/floors.test.js gives copies their paper
  layout's NO_DAMAGE / FAIR_OPENINGS / TIP_LINES entries (`COPIES`);
  boss-arena tests loop over `ARENAS` (every material). Foil binds the
  Crane: the enemy ctx's `noLifts` (turn.js `runEnemies`) reaches
  `chooseCrease`, and `bossFold` fizzles a lift; crease marks drop ↺
  tags under `rules.noLifts` (`buildCreaseMarks(board, folds, rules)`).
- Foil-only layouts (A3b) → foil templates with no `layout` (after
  the copies in `FOIL_TEMPLATES`): the shortest paper line must lift a
  flap (test 'foil-only templates'); they join Layouts found and the
  Puzzle of the Day like any template (par table re-run).
- Card act (A4) → card copies are `CARD_COPIES` (core/floors.js: paper id
  → `scores`, built by `materialCopy(id, 'card', { scores })`), the same
  seams as foil copies (`layout`, `COPIES` in tests/floors.test.js; a copy
  of a layout older than TIP_LINES lists its tip line there by hand).
  Scores come from `node tools/score-template.js <id> "<tip line>"`
  (`pickScores`: the tip line's creases, what every variant's 1 HP line
  needs, decoys that shorten nothing); re-run it when a copied layout
  changes. Act 3 draws tiers F5-F8.
- Act bosses (B1) → `ACT_DEFS[k].boss` (a creature kind; the act screen
  names a boss other than the Crane); the arenas are the act material's
  floor 9 templates (act 3: `f9-mantis`, `f9-thicket`, map letter `N`).
  Arena tests in tests/floors.test.js are boss-generic (`ARENA_BOSS` per
  material, `quickBossWin` by `bossIds` and the def's `hit`). Stats count
  `crane` (acts 1-2) and `mantis` (act 3).

## Codes, levels and puzzles (2.0)

- Typed codes (save codes `FW-`, level codes `FL-`) → `core/codeBits.js`
  (fields to code, forgiving read, CRC-10). A field layout change bumps
  that code's version; older versions keep reading.
- Typed codes keep the CRC-10 last in every version: `endsWithCrc`
  (`core/codeBits.js`) is how a newer level code is told from a typo.
- Levels (2.0) → `core/level.js`: plain data, `lintLevel` (reasons in
  words), `levelSetup` (createFloorState options: spirit HP and rules, no
  relics), `checkLine` (replays the stored line: won, par), `encodeLevel`
  / `decodeLevel` (strict). New tiles or creatures a level can hold are
  appended to `LEVEL_TILES` (4 bits, 13 used) / `LEVEL_CREATURES` (4
  bits from code version 2, 9 used). `encodeLevel` writes the oldest
  version that holds the level (`CREATURE_BITS`, `codeVersionFor`: 3 for
  a foil or card level), so a paper level without a newer creature keeps its code and its `puzzleKey`; a
  later field change adds a version the same way.
- Verbs in levels (D6, VL1) → level `verb` (`LEVEL_VERBS`, append only;
  read inside level.js by `verbOfLevel`), lent by `levelSetup` as `rules.verb`. Level code
  version 4 (`VERB_VERSION`): verb 2 bits after the material, and 1 bit
  per stored fold (the level's verb or not); written only for a level
  with a verb. The editor's `setVerb` (core/editor.js), shown in the
  Spirit sheet; the floor screen's stand-in run carries `verb` for the
  tray.
- Level editor (L2) → `core/editor.js` (pure: `EDITOR_TOOLS` with keys,
  `paint` (the latest paint wins), `resizeLevel`, `setCharges` /
  `setSpirit` / `setTitle`, editor state with `commit` (a `stroke` id
  joins one undo step) and `undo` / `redo`, `previewBoard` for drafts);
  screen `ui/editor.js` (session in `ctx.editor`); saved levels
  `ui/levelStore.js` (`foldwork.levels`, 50, code or draft). A new tool
  is a row in `EDITOR_TOOLS` (+ an icon in `TOOL_ICONS`).
- Test play → `router.go('floor', { floor: 1, level })`: the floor screen
  runs outside any run (stand-in run, quiet telemetry, no save) and ends
  back on the editor. Anything new the floor screen does for runs must
  stay off when `outsideRun` is set (test play, shared levels, puzzles and
  lessons; `testLevel` alone means "a level is playing").
- Prove & share (L3) → `core/prove.js` (pure): `proveLevel` (solve with
  `PROVE_CAPS`, the level's own HP and rules; a line is only kept if it
  survives encode/decode and `checkLine` wins), `levelStatus(level,
  current)` (ready / prove 'older' or 'unproven' / bad / newer; tests fake
  an older level with `logic: LOGIC_VERSION - 1` or a higher `current`),
  `reproveOutcome`, `PROVE_WORDS` (every player-facing failure text),
  `proveMessage` (the worker's handler). Off the main thread through
  `ui/proveSearch.js` + `ui/proveWorker.js` (Cancel terminates the
  worker). `solve` reports progress through `onProgress` (every
  `PROGRESS_STEP` states).
- Level links → `ui/share.js` (`LEVEL_PARAM`, `levelUrl`,
  `readLevelLink`: strict, with the words), opened by main.js through
  `ui/levelLink.js` `openLevelLink` (ready: the floor screen with
  `{ level, shared: true }`; else the 'level' screen proves it or says
  why). `ctx.clearLevelLink()` drops the param once the player leaves;
  `editLevel(ctx, level)` (`ui/editor.js`) opens any level as a new saved
  one. `copyText` / `codeField` live in `ui/share.js`.
- Puzzle mode (L4) → `core/puzzles.js` (pure: `STAR` goals, `starsFor`,
  `puzzleKey` (code hash without line or LOGIC_VERSION), `recordPuzzle`
  into `meta.puzzles`, `campaignLevels(list)`, `isOpen`,
  `campaignProgress`). Campaign levels are codes in `CAMPAIGN`
  (`core/puzzleCampaign.js`, built by `node tools/puzzle-campaign.js`);
  `tests/puzzleCampaign.test.js` proves each (line wins, fair opening,
  needs a fold). Screen `ui/puzzles.js`; a puzzle plays on the floor
  screen with `{ level, puzzle: id }` (`campaign` there; `puzzleMode`
  covers shared links too) and records through `ctx.recordPuzzle`.
- Puzzle of the Day (L5) → `core/potd.js` (`puzzleOfTheDay(date)`: pool
  from `PAR_TABLE`, stream `potd-<date>`; `variantLevel` turns a template
  variant into a level). `core/parTable.js` is generated by
  `node tools/par-table.js` (a few minutes on 4 cores): re-run it after
  any template, spirit or rule change (`tests/potd.test.js` says so).
  UI: `ui/puzzles.js` (`todaysPuzzle`, `playPotd`, `puzzleEntry` gives the
  floor screen `{ name, par, level }` for 'potd' or a campaign id).
- Puzzle of the Day streak (P1) → `core/potdStreak.js` (pure, kept off
  the par table so `core/meta.js` can read it): `meta.potd = { last,
  run, best, days }`, `recordPotdDay` (main.js `ctx.recordPotdDay`, from
  the floor screen's win when the puzzle opened on its own day),
  `potdStreak(meta, today)`, `pastDays`. A Puzzles row's id is
  `potdRowId(date)` ('potd' today, 'potd-<date>' before); `puzzleEntry`
  hands it back as `from` for the focus on return.
- Campaign chapters (C3) → a `CHAPTER_NAMES` entry and six levels in
  `tools/puzzle-campaign.js` (`on` rows put a tile under a creature or
  key). Replacing a level is fine: `isOpen` keeps a cleared level open.
  The newest chapter may hold fewer than six while it fills (chapter 4,
  Paper Moths, did in 2.6; full in 2.7); new levels are appended to it.
  Material levels (chapter 5, X2): rows take `material` and `scores`;
  the tool prints the board's paper proof, and the test wants it refused
  by the material (or no paper win).
  Verb levels (chapter 6, VL2): rows take `verb`; the tool prints the
  board's proof without it, and the test wants that 'unsolvable' (no
  win without the verb; chapters 1-5 have none).
- Materials (2.9, X1) → `MATERIAL_DEFS` (`core/materials.js`): an
  entry's `rules` merge into the floor's rules (`materialRules`); card
  (`scored`) adds `rules.scores`, the only creases that fold (score keys,
  `scoreKey`: axis + index). Every place that lists creases reads it:
  `foldCheck` ('not-scored'; a scored diagonal needs no
  `rules.diagonal`), `candidateActions` (`scores`), the fold gesture
  (`foldOptions().scores` snaps drags and steps keys), the renderer's
  `scene.scores` (dashed score marks). Levels carry `material` and
  `scores` (absent: paper, none; level code version 3, `LEVEL_MATERIALS`
  2 bits, append only); a new material is a def, a `LEVEL_MATERIALS`
  entry, and a `MATERIAL_HINTS` hint. Templates carry one too (A2, see
  "Acts").
- Tile hints → `TILE_HINTS` (`core/hints.js`): a level (any source) shows
  the hint for each listed tile on its board (`boardHints`). A new tile
  with a How to Play card goes there too.

## Rendering and UI

- New draw layers → add a pass to `PASSES` in `renderer.js`.
- Creature art follows the guide in `render/creatures.js` (bounds,
  centring, foot line, `size` class); `tests/creatures.test.js` checks it,
  poses included (Shape `poses`, picked by `partsFor`).
- Fold preview visuals → `CELL` states in `render/preview.js` + `drawFoldPreview`.
- Animations: model + timing in `render/fx.js`, painting in a renderer pass
  reading `r.fx`; durations always go through `ctx.motion()` (speed + reduced
  motion), and logic state is final before playback starts.
- New screens → `ui/screens.js` (or a module of their own when large:
  the floor screen is `ui/floorScreen.js`, shared panels like
  `settingsPanel` are exported from `screens.js`), register in `main.js`
  and list the file in `sw.js` `SHELL` (`tests/offline.test.js` checks).
- Settings: a choice field goes in `DEFAULT_SETTINGS` + `CHOICES` (`ui/settings.js`), its row in `SETTINGS_GROUPS`; side effects in `applySettings` (main.js). Title rows → `TITLE_ROWS` (`ui/screens.js`).
- HUD sizes live only in `HUD_METRICS` (layout.js); CSS reads them as variables.
- How far the board's drawing reaches past its cells (frame, a 4-sheet
  stack's top face, the frame's shadow) is `BOARD_EXTENT` (layout.js,
  H4); `computeLayout` keeps it on screen. Drawing that reaches further
  (a taller stack, a bigger frame) updates it (`tests/layout.test.js`).
- A HUD label too long for a phone: `createHud({ label, shortLabel })`;
  CSS shows `shortLabel` on narrow portrait (≤420px) and short landscape
  (lessons pass their title alone). Tall landscape wraps the label.

## Fold Book (D6)

- `core/book.js` (pure): `BOOK_PAGES` (creatures, tiles, materials,
  fold verbs), `floorBookIds(state)`, `meetBook`, `metIds` (recorded
  `meta.book.met` plus the `derivedMet` backfill). Screen `ui/book.js`,
  route `book`, title row `book`; entries drawn with the renderer's
  `drawSwatch` (and `drawCreature`). The floor screen meets ids through
  `ctx.meetBook`; Show me opens a lesson with `lessonBack`
  `{ to: 'book', page }`.
- A new creature, tile, material or fold verb gets a `BOOK_PAGES` entry
  (`tests/book.test.js` holds each entry's `from` to the templates).
- Tallies (FB2): FloorState `foldKillsBy` (`{ [kind]: n }`, counted
  wherever `foldKills` is, so undo takes it back) joins
  `meta.book.folded` through `ctx.tallyBook` (core/book.js `tallyBook`)
  at the end of a run floor only; `bookPage` gives a creature its
  `tally` (`{ label: 'Folded away' | 'Beaten', n }`, bosses from stats).

## Tutorial (D4)

- Lessons (TU1) → `LESSONS` in `core/lessons.js` (pure data: `{ id, title,
  hints, after?, parts }`; a part is map rows (`parseMap` with `under` /
  `on`), `charges`, `material` / `scores`, `verb` (V3: a fold verb the
  part lends, as `rules.verb`), `goal` (a `LESSON_GOALS` id:
  exit, unhurt, dodge, hit), `needs` ('fold', 'lift', 'wait', 'tack',
  'verb'; tests prove them),
  `steps` ({ say, code, preview, cancel, refused, lane }) and `try`).
  A try ends early when `goalMissed(part, state, events, start)` (the
  floor ended without the goal, or an `unhurt` part lost HP); the floor
  screen's `lessonMissed` and the player's `settled` both read it.
  `LESSON_PLAN` lists all eleven (the list shows unbuilt ones as Coming
  soon); a new lesson goes in both, in plan order. `tests/lessons.test.js`
  replays every demo line, solves every goal (`solve`'s `goal` option)
  and round-trips every demo fold.
- The how lines are generated, never written per lesson: `howText(kind,
  source, { keys })` (core/lessons.js, `stepKind(step)`). A new step kind
  needs a case there, in the player's `playStep` / `stillFrame`, and a
  `howText` test.
- Ghost scripts (ui/foldGesture.js): `dragFor(board, crease, opts)` (the
  inverse of `creaseFromDrag`; `lane` picks the row or column) and
  `keysFor(board, crease, opts)` (fewest presses from `defaultCrease`);
  `demoTiming(motion)` holds every demo duration.
- The floor screen's lesson mode is `params.lesson` + `part` (from 1) and
  `from`; `ui/lessonPlayer.js` drives it through hooks (`state`, `start`,
  `reset`, `dispatch` (true if taken), `preview`, `ghost`,
  `inputEnabled`, `pressButton`, `armVerb`, `canvas`) and the floor screen calls its
  `settled(events)` after each playback. The player's own HUD / board
  actions go through `play()` (a demo in progress pauses instead).
  Caption bar: `hud.setDock(node)` (the hint card's slot, reserved in
  portrait; short landscape, max-height 500px, puts the controls in one
  row so 640x360 fits every step unscrolled); a demo's tap on a HUD
  button: `hud.pressButton(id, ms)` ('undo', 'wait', 'verb').
- A HUD with seven actions (Pocket and a verb, H5) gets
  `hud-actions-crowded`: in portrait it wraps, and its extra height joins
  the reserve (`report`) and `--hud-actions-extra`. An eighth action
  needs the same check (tools/layout-audit.js `floor-verb`).
- A verb fold in a demo (V3): its code carries the verb letter; the
  ghost taps the verb button (pointer) or its key list starts with 'v'
  (`withVerbKey`; `howText` reads "Press V for Tuck, then F…"), and
  `hooks.armVerb(true)` arms the floor's verb mode as the button would.
  Lessons show no hint cards for their verb (the captions say it).
- Render pass `drawGhost` reads `scene.ghost` (`{ x, y, down, from,
  arrow, keys, alpha }` in cell units; `alpha` fades the hand in as it
  enters on the board): hand, press ring, trail, arrow, key caps;
  glyph and tileFace tokens only.
- Progress → `ui/lessonStore.js` (`foldwork.lessons`: `{ v, done,
  offered }`, guarded; kept through Reset progress). Screen
  `ui/lessons.js` (route `lessons`, title row `tutorial`, `playLesson`).
  Telemetry `lesson.end` (real telemetry, while the floor's is quiet).
- Show me (TU3) → a hint card's or How to Play's button for any hint a
  lesson lists (`lessonFor`); `howToPanel(onBack, { showMe })` takes the
  opener (none: no buttons). A lesson's route params carry `back` (ui/lessons.js
  `lessonBack`: `{ to: 'run' }`, `{ to: 'floor', params, kind }`, `{ to:
  'howto' }`), kept through Next part / Next lesson; its done panel and
  pause menu offer the way back. A new hint with a lesson: add its id to
  that lesson's `hints` (one lesson per hint; tests hold it). Passing a
  lesson's last part marks its `hints` seen.
- Lesson titles stay ≤ 24 characters (the phone HUD shows the title
  alone; a test holds it). The player's demo clock sleeps while paused
  (waiters, `release()`), never ticking frames.
- First-launch offer → `shouldOffer(meta, save, store, entry)` (ui/lessons.js,
  pure; `entry` `{ link, hintsSeen }`, `ctx.entryLink`); the title shows
  the card above its rows, either answer saves `offered` and sends
  `lesson.offer`. Anything a new kind of progress adds that means "has
  played" belongs in `shouldOffer`.
- A demo step the rules refuse: `refused: '<reason>'` (the demo test
  checks the reason); the player dispatches it, the floor's refusal note
  shows, and the ghost's hand springs back. Proven need `tack`: the demo
  misses with the part's tacks as plain floor.

## Telemetry and feedback

- Telemetry → `ctx.telemetry.track(type, data)`; never change the backend.
  Collection is gated by `TELEMETRY.collect` in `src/config.js`. Types
  the player sends on purpose go in `ALWAYS_SEND` (`telemetry.js`): kept
  and sent with "Share play data" off, with no install id. Anything newly
  sent → say so on the Privacy page (`PRIVACY_SECTIONS`, `ui/privacy.js`).
- Feedback → `ctx.sendFeedback({ kind, text, from, context })` (main.js);
  data in `telemetry/feedback.js`, form in `ui/feedback.js`.
