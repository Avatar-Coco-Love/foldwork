# Foldwork — Progress Log Archive

Every PR's log entry except the last 3 (those are in `docs/PROGRESS.md`),
newest first. Search it for a PR or a module; don't read it whole. The
full phase checklist (to PR 75) is the last section.

### PR 115: H6 Health check after D6 (3.11.1)
- Fixes: the Fold Book's four page tabs sit in one row from 560 px wide
  (two rows took a third of a 640x360 landscape phone); hints.js
  `'foil'` gets its own line; level.js code-versions comment reflowed;
  `verbOfLevel` no longer exported (used only inside level.js); book.js
  header notes Stairs and Wall carry their own line.
- Audit of PRs 110-114: no unused imports; doc paths and CONVENTIONS
  symbols all real. Screenshots (320x568 Large text, 640x360): the
  editor's Spirit sheet with its Fold verb group and the bar's "None,
  Pleat" fit. Layout audit with `book` and `book-tiles`: 1408/1408
  clean. Full suite 1580 tests, ~3.1 min on 4 cores. Decisions:
  OPEN-QUESTIONS "Health check (H6)". Changelog 3.11.1.

### PR 114: FB2 Fold Book tallies (3.11.0)
- turn.js FloorState `foldKillsBy` (`{ [kind]: n }`, counted wherever
  `foldKills` is: drops, fold effects, Crease Trap spikes; undo-safe).
- core/book.js `tallyBook`, `meta.book.folded`; `bookPage` gives each
  creature a `tally` ("Folded away", or "Beaten" for bosses from stats).
- The floor screen's endFloor adds run floors' kills (`ctx.tallyBook`);
  ui/book.js shows "Folded away: N" (`.book-tally`). Tests: book.test.js.
  Kills only, not pins (OPEN-QUESTIONS "Fold Book tallies (FB2)").
  Changelog 3.11.0.

### PR 113: FB1 The Fold Book (3.10.0)
- `core/book.js` (pure): `BOOK_PAGES` (creatures, tiles, materials,
  fold verbs; text from the game's own hints, `from` held to the
  templates by a test), `floorBookIds(state)`, `meetBook`, `metIds`
  (recorded `meta.book.met` plus `derivedMet`: Layouts found, boss
  stats, Long Fold acts, owned verbs), `bookCount`, `bookPage`.
- Screen `ui/book.js` (route `book`, title row "Fold Book", note "N of
  M met"): page tabs, each entry drawn with the game's painters
  (`drawSwatch`, renderer.js; `drawCreature`), unmet ones a dashed "?"
  with where to look; Show me opens the entry's lesson, which returns
  to the page (`lessonBack` `{ to: 'book', page }`). The floor screen
  meets each floor's ids (`ctx.meetBook`) and tags a first meeting
  ("✦ Fold Book: Ink"; lessons stay quiet). Tests: book.test.js.
  Changelog 3.10.0.

### PR 112: VL2 Campaign chapter 6 "Fold verbs" (3.9.0)
- Six verb levels c6-1..c6-6 (two each: tuck, flip, pleat) in
  `tools/puzzle-campaign.js` (rows take `verb`; the tool prints each
  verb level's proof without its verb) and `CAMPAIGN`; `CHAPTER_NAMES[6]`.
- Tests: chapter 6 full, verbs in order, each line wins and each level
  is 'unsolvable' without its verb; chapters 1-5 have no verb. The
  fair-opening and needs-a-fold loops cover it. Show me: the verb's hint
  card already links the verbs lesson. Changelog 3.9.0.

### PR 111: VL1 Verbs in levels (3.8.0)
- Level field `verb` (`LEVEL_VERBS`: tuck, flip, pleat), lent as
  `rules.verb` by `levelSetup`; lint 'Unknown fold verb.'. Level code
  version 4: verb 2 bits, 1 bit per stored fold; written only for a
  level with a verb, so every older code, puzzleKey and par stays.
- Editor: `setVerb`, a Fold verb group in the Spirit sheet (the bar
  reads "None, Tuck"); test play, shared links and Prove & share all
  play it (the solver already tries verb folds). The tray lists a
  level's verb. Tests: level.test.js (prove with and without the verb,
  code round trips), editor.test.js. Changelog 3.8.0.

### PR 110: D6 Design round: verbs in puzzles, the Fold Book (3.7.1)
- docs/08-roadmap.md "Verbs in puzzles and the Fold Book (D6)": levels
  carry a fold verb (`verb`, level code version 4, written only for a
  level with one), the editor's verb choice; campaign chapter 6 "Fold
  verbs" (six levels, each proven to need its verb); the Fold Book (a
  title row, four pages drawn in code, entries open when met, backfill
  from Layouts found, boss stats and owned verbs; FB2 tallies). Build
  order VL1, VL2, FB1, FB2, H6. Decisions: OPEN-QUESTIONS "Verbs in
  puzzles and the Fold Book (D6)". Changelog 3.7.1.

### PR 109: Two more foil-only layouts (3.7.0)
- `f4-fence` (the bridge's wall boxes you in: fold the bottom row up
  over the wall below you) and `f6-postbox` (the key is walled off: fold
  its row down onto the lock), found with A3b's search method; both
  pass the foil-only test (paper's shortest line lifts a flap), fair
  openings, tip lines; twist and par tables re-run. Decisions:
  OPEN-QUESTIONS "More foil-only layouts". Changelog 3.7.0.

### PR 108: H5 Health check after the verbs (3.6.1)
- Fixes: seven HUD actions (Pocket and a verb) wrap to two rows in
  portrait, the board and hint card making room (`hud-actions-crowded`,
  `--hud-actions-extra`); the verbs lesson's Pleat part is a 5x4 board
  (holes box you in; a plain fold turns one over beside you), since the
  4x5 one fell under 32 px cells at 320x568 Large text.
- Audit: unused imports (fold.js, preview.js) removed; doc paths and
  CONVENTIONS symbols all real; docs 03 and 04 gain the verbs. Layout
  audit gains `floor-verb` and `floor-lesson-verb`: 1320/1320 clean.
  Full suite 1525 tests, ~2.8 min on 4 cores. Decisions: OPEN-QUESTIONS
  "Health check (H5)". Changelog 3.6.1.

### PR 107: V3 The verbs lesson (3.6.0)
- Lesson 11 "Fold verbs" (`core/lessons.js`), three parts, each lending
  its verb (part `verb` → `rules.verb`): Tuck a Paper Wasp under the
  stairs, Flip buried stairs to the top, Pleat the stairs over a gap;
  two preview the plain fold going wrong first. New need `verb` (no goal
  line without the part's verb), proven in `tests/lessons.test.js`.
  Show me links from the verb hints; "try a run" moved to it.
- Lesson player: a verb fold's ghost taps the verb button, or its keys
  start with V (`withVerbKey`); hook `armVerb`; `hud.pressButton('verb')`;
  how lines "Tap Tuck, then drag…" / "Press V for Tuck, then F…".
  Lessons show no verb hint card. Changelog 3.6.0.

### PR 106: V2 Verbs in runs (3.5.0)
- Shop kind `verb` ("Fold verbs", after Spirits; `optional`: no
  starter) with Tuck 40, Flip 50, Pleat 60; its card shows the perk.
  The spirit screen's Fold verb row (Plain plus each owned verb; every
  verb on a daily run) remembers the pick in `meta.verb`
  (`ctx.setVerb`); `startRun({ verb })`. Save codes version 9
  (`CODE_VERBS`, 2 bits). Hints `verb-tuck` / `verb-flip` /
  `verb-pleat` on a verb run's floors (`VERB_HINTS`) and in How to Play.
  Run summary row. Telemetry: `run.start` dv 3 adds `verb`,
  `spirit.pick` `verb`; Privacy line. Changelog 3.5.0.

### PR 105: V1 Verbs engine (3.4.0)
- Tuck, Flip and Pleat in `core/fold.js` (`VERB_DEFS`, `fold.verb`):
  a tuck slides the side under (riders pinned, nothing covered), a flip
  lands stacks upside down, a pleat shifts the side one lane; verb paper
  forgets its crease. Turn rules `rules.verb` / `uses.verb` (once a
  floor), refusals 'buried', 'no-verb', 'verb-spent'; solver and hints
  (`noVerb` first pass); fold codes `t`/`f`/`l`. `core/verbs.js`:
  names, perks, `VERB_OFF` (tuck: f3-vault, f4-relay, f4-gatehouse,
  f6-drop), `applyVerb`; `run.verb` → `floorSetupFor`.
- Floor tests re-prove every template's needs with each verb (off list
  held to be really broken), arenas' lines with each verb. Preview marks
  (⤓ ⇅ ⇶, ghost and base per landing), pleat slide animation, three
  sounds, HUD verb button (V), "Tuck off here" tag, tray entry, fold
  history text, loadout `verb`. Dev param `?verb=`. Changelog 3.4.0.

### PR 104: D5 Design round: fold verbs (3.3.2)
- Docs only: docs/08-roadmap.md "Fold verbs (D5)" (three verbs: Tuck,
  Flip, Pleat; one per run, once per floor, bought with scraps; build
  order V1-V3) and OPEN-QUESTIONS "Fold verbs (D5)". Decided on numbers
  from an engine prototype: re-proving every template's needs with each
  verb on, Flip and Pleat break none, Tuck breaks the key/plate lessons
  of 4 layouts (and their foil copies), so a verb gets an off list per
  layout (`VERB_OFF`). Changelog 3.3.2.

### PR 103: H4 Health check after 3.x (3.3.1)
- Fixes: a lesson's HUD label fits phones (`shortLabel`: the title alone
  on narrow portrait and short landscape; tall landscape wraps it); big
  boards keep their frame and a tall top-row stack on screen
  (`BOARD_EXTENT` in `computeLayout`); 568x320 captions fit unscrolled
  (all 102 demo steps); short portrait (320x568) lesson bars compact;
  the docked HUD row is 4 columns only in short landscape; the act/loop
  gate scrolls on short screens; a paused demo stops ticking frames. CLAUDE.md version scheme `3.x`.
- Audit: no dead code or unused imports; CONVENTIONS paths and symbols
  all real; telemetry types documented; lesson store and Long Fold stats
  safe with junk and older saves. Docs 02/03/04/05 caught up (materials,
  Long Fold, the Tutorial row, `foldwork.lessons`). Layout audit gains
  Long Fold and Tutorial screens: 1232/1232 clean. Playwright smoke (title, lesson, Short
  Run, Long Fold, puzzles, editor) at 390x844 and 1440x900: no console
  errors. Full suite 1278 tests in ~2.6 min on 4 cores.
  Decisions: OPEN-QUESTIONS "Health check (H4)". Changelog 3.3.1.

### PR 102: TU3 Last lessons, Show me, first-launch offer (3.3.0)
- Lessons 7-10 in `LESSONS` (all ten built): ink (a: the stairs cover
  ink; b: a Mite on a tack, `on`, the new `tack` need), materials (a:
  foil, with a `refused` lift step whose drag springs back; b: card,
  score `h3`), crane (a: dodge, `w w` swatted; b: two folds drop a void
  on it), mantis (card with no scores: dodge the cut, fold over it).
- Show me on hint cards (`hud.showHint` actions, `aria`) and How to Play
  (`howToPanel(onBack, { showMe })`) for every hint a lesson lists; the
  lesson's route `back` (ui/lessons.js `lessonBack`: run, floor params,
  How to Play) is offered on its done panel and pause menu. Passing a
  lesson marks its hints seen. First-launch offer on the title
  (`shouldOffer`, `ctx.entryLink`), `lesson.offer` (docs/07, Privacy).
  docs/01 and docs/04 lines. Decisions: OPEN-QUESTIONS "Lessons 7-10 and
  Show me (TU3)". Changelog 3.3.0.

### PR 101: TU2 More lessons (3.2.0)
- Lessons 4-6 in `LESSONS`: keys (a: key and lock; b: plate and gate
  with thick top rows, riding the plate up), mites (a: wait, then bump,
  goal unhurt; b: pin by riding a fold onto it) and drop (a void folded
  onto a Card Brute); D4's boards and demo lines, captions, `needs`
  (the new `wait` need: the demo without its wait gets bitten), hint
  lists as D4's mapping. The demo's Wait lights the HUD button (keys:
  a Space cap).
- `goalMissed(part, state, events, start)`: an unhurt part ends the
  try as soon as HP drops ("Not quite ... Ouch"). The ghost hand fades
  in on the board (`ghost.alpha`) instead of sliding over the caption
  bar. Short phone landscape (max-height 500px): the lesson controls
  in one row and tighter type, so 640x360 and 844x390 fit every step
  without a scroll. Decisions: OPEN-QUESTIONS "Lessons 4-6 (TU2)".
  Changelog 3.2.0.

### PR 100: TU1 Tutorial engine (3.1.0)
- A Tutorial (title row after Puzzle of the Day; screen `lessons`):
  lessons 1-3 (walking, your first fold, ride and lift) play on the floor
  screen's lesson mode. Watch: the demo line runs through the real
  dispatch with a ghost hand (drag, tap, press ring, trail) or key caps,
  captions and generated how lines for both inputs; Pause, Step, Replay,
  Your turn; reduced motion gives still frames stepped by Next. Try: any
  line reaching the goal passes; Torn just retries.
- `core/lessons.js` (LESSONS, LESSON_PLAN, LESSON_GOALS, goalMet,
  lessonSetup, howText), `parseMap` `on`, `solve` `goal`, `dragFor` /
  `keysFor` / `demoTiming`, `drawGhost`, `hud.setDock` / `pressButton`,
  `ui/lessonStore.js`, `lesson.end` (docs/07, Privacy). The floor
  screen's `outsideRun` covers test play, puzzles and lessons. Decisions:
  OPEN-QUESTIONS "Tutorial engine (TU1)". Changelog 3.1.0.

### PR 99: 3.0.0 Long Fold
- Long Fold is a real mode: title row `long-fold` after New Run (shown
  once `longFoldOpen(meta)`: a counted Crane win or any won run, so
  older players have it; `?unlocks=all` too); New Run's note says
  "Short Run" once it shows. The spirit screen takes `long` (its note
  says what the mode is), `ctx.startRun({ long })`; a Long Fold
  summary's New run / Retry stay Long Fold, no challenge link (a
  challenge is a Short Run). The first Crane win's summary says "Now
  open" (`lastScraps.longFold`). `?mode=long` still forces it.
- Stats `long: { runs, won, best }` (best act reached) and a Long Fold
  section; RunRecord `act`, recent runs "Torn on act 2, floor 3".
  How to Play "Ways to play" (`HOWTO_MODES`). Telemetry: `runMode(run)`
  (core/acts.js); `run.start` dv 2 `mode`, `run.end` dv 3 `mode` and
  `act: { act, bosses }`; docs/07 and Privacy updated. Decisions:
  OPEN-QUESTIONS "Long Fold (3.0.0)". Changelog 3.0.0.

### PR 98: D4 Design round: the tutorial (2.16.1)
- docs/08-roadmap.md "Tutorial (D4)": a Tutorial of ten short lessons
  (fifteen parts), each watch-then-try on a small map-rows board: the
  demo line plays through the real rules with a ghost hand (drag, tap,
  key caps) and captions, then the player passes by reaching the part's
  goal (exit, unhurt, dodge, hit) any way. Boards, demo lines, captions,
  goals and `needs` for every part, each replayed in D4.
- Seams: `core/lessons.js`, the floor screen's lesson mode +
  `ui/lessonPlayer.js`, `drawGhost`, `dragFor` / `keysFor`, `solve`'s
  `goal`, `foldwork.lessons`, `lesson.end` / `lesson.offer`; TU1-TU3
  checklists. Decisions: OPEN-QUESTIONS "Tutorial (D4)". Changelog
  2.16.1.

### PR 97: A3b Foil-only layouts (2.16.0)
- Two foil templates made for foil (no `layout`): `f4-perch` (make room:
  fold the middle rows down onto your side, then the top rows, and the
  thick exit lands at your feet) and `f5-hem` (fold the bottom row up
  onto the next before bridging, so the bridge leaves the key clear). As
  paper each one's shortest line lifts a flap; a new test holds every
  foil-only template to that. Found with a scratch mutation/random search
  over layouts (paper line lifts, foil line differs, no fold-free win).
- Fair openings and tip lines; twist table rows; par table re-run (they
  join the Puzzle of the Day pool). Decisions: OPEN-QUESTIONS "Foil-only
  layouts (A3b)". Changelog 2.16.0.

### PR 96: B1 The Grand Mantis (2.15.0)
- Act 3's boss: `CREATURE_DEFS.mantis` (`boss.cut`), `planMantis` and
  helpers in core/boss.js (`mantisLine`, `mantisMark`, `threatens`,
  `slashCells`, `boardCuts`); turn.js `mantisCut`, `cutterLanding` (a
  fold along its cut: `tear` + `bossHit`, shared with `bossDrop`; else
  slice or pin), parry, cuts heal on a fresh sheet. `liveScores(state)`
  (rules.scores + its cuts) for foldCheck, the gesture and keys;
  `searchScores` for the solver; `creatureKey` keeps its fields.
- Arenas `f9-mantis` (hall) and `f9-thicket` (walls), card, stored BFS
  lines; arena tests boss-generic (`quickBossWin` by bossIds and `hit`),
  `mantis.test.js`. Act 3's plan has no paper floor; act screen names it.
- Drawing (shape + `raised` pose, sawtooth mark with teeth, slit cuts,
  smooth waves, slash stroke), preview cues and status, sounds `whet`
  `slit` `parry` `smooth`, six hints, stats `mantis`. Twist table re-run
  for the arenas. Decisions: OPEN-QUESTIONS "Grand Mantis (B1)".

### PR 95: B0 Design round: the act 3 boss (2.14.1)
- docs/08-roadmap.md "Act 3 boss (B0)": the Grand Mantis, a card mantis
  that never folds. It marks the line between you and it and cuts it
  next beat (1 damage to anything touching it); a cut is a scored line,
  and only a fold along its own cut that lands on it hurts it (2 HP).
  6 HP, 3 phases (smooths a threatening cut; then cuts every turn),
  fresh sheet, a parry on bumps, wake of 2. Two card arenas, proven by
  the arena tests made boss-generic. B1's checklist.
- Decisions: OPEN-QUESTIONS "Act 3 boss (B0)". Changelog 2.14.1.

### PR 94: A4 Card act (2.14.0)
- Act 3 is card: 18 card copies (`<id>-card`, `CARD_COPIES` paper id →
  scores, `materialCopy` in core/floors.js) of the F5-F8 layouts with a
  fair opening and a tip line (act 3 draws F5-F8: `actTier`), each proven
  under card (needs, no-damage, fair opening, tip line). f5-sink and
  f7-garden are in (card allows lifts on scored lines).
- `tools/score-template.js` (`pickScores`): the tip line's creases, any a
  variant's 1 HP line needs, and up to two decoys that shorten no
  variant's line. Tests `scoreTemplate.test.js`.
- Act 3's boss stays a paper Crane arena (the Crane ignores scores) until
  B1; the act screen says so. Twist table re-run for the card ids.
  Decisions: OPEN-QUESTIONS "Card act (A4)". Changelog 2.14.0.

### PR 93: A3 Foil act (2.13.0)
- Act 2 is foil: 21 foil copies (`<id>-foil`, `layout` = the paper id)
  of the F3-F8 layouts the twist table proves on foil, each proven again
  under foil (needs, no-damage, fair opening, tip line); six older
  layouts with unfair openings and the three that need a lift are left
  out. Every act-2 tier has foil floors, so act 2 never falls back.
- The Crane obeys foil (`noLifts` in the enemy ctx: it never marks a
  lift; a marked crease that became one fizzles; no ↺ tags). Foil arenas
  `f9-crane-foil` and `f9-roost-foil` (lift-free stored lines, found by
  breadth-first search; held to the arena tests).
- A copy counts as its layout (Layouts found) and stays out of the
  Puzzle of the Day (par table unchanged); twist table re-run for the
  foil ids. Decisions: OPEN-QUESTIONS "Foil act (A3)". Changelog 2.13.0.

### PR 92: A2 Template materials (2.12.0)
- `FLOOR_TEMPLATES` entries take `material` / `scores`; `buildFloor`
  adds the material's rules (paper floors none), so checkFloor, NEEDS,
  fair openings, tip lines and the twist and par tables play by it
  (tables unchanged: no material template ships yet). Flips map scores
  (`transformScore(s)`, core/materials.js; geometry-checked).
- Pools: Short Run, endless and act 1 draw paper only (`templatesFor`
  defaults to paper); an act draws its material's templates per tier
  (`actOptions`), else paper (`actPlan().paper`); `actFloor` info
  `material` is what the floor is made of. `floorSetupFor` keeps a
  setup's own rules over relics. Act screen text follows the plan.
- Tests `templateMaterials.test.js` (test-only card and foil templates,
  a flipped card variant, act fallback). Decisions: OPEN-QUESTIONS
  "Template materials (A2)". Changelog 2.12.0.

### PR 91: A1 Acts engine (2.11.0)
- `core/acts.js` (pure): `actPlan(seed, act)` (act k floor j draws tier
  min(8, j + 2(k-1)), stream `act-<k>`, no template twice in the run
  while its tier has another; the boss a Crane arena, fresh too),
  `actFloor`, `nextAct`, `beginAct`, `atActGate`, `runFloors`.
- `run.act = { act, gate? }` (absent: Short Run); floors count within
  the act (7, boss last); rest after act floors 3 and 6; a boss win
  heals +2 and offers a relic, then the act screen (`actScreen`). Save
  code version 8 (act bit). Scraps, summary and stats count act bosses
  and 21 floors. All behind `?mode=long`; acts 2-3 play paper for now.
- Tests `acts.test.js`. Decisions: OPEN-QUESTIONS "Acts engine (A1)".
  Changelog 2.11.0.

### PR 90: D3 Design round: acts (2.10.1)
- docs/08-roadmap.md "Acts (D3)": a Long Fold mode beside Short Run;
  three acts (Paper, Foil, Card) of 6 floors and a boss (21 floors,
  35-45 min); floors by tier per act; foil reuses the foil-proven
  templates, card templates are tool-scored; the Crane for acts 1-2, a
  new boss for act 3; 3.0.0 ships Long Fold. Build order A1-A4, B0-B1.
- Decisions: OPEN-QUESTIONS "Acts (D3)" (the "Act length" question is
  settled). Changelog 2.10.1.

### PR 89: X2 Campaign chapter 5 "Card and Foil" (2.10.0)
- Six levels, level code version 3: DOTTED LINE (card: only your bank is
  scored), ON THE BIAS (a scored diagonal, no diagonal unlock), NO
  TAKE-BACKS (LIFT THE FLAP on foil: roll instead of lifting), FAR ROW
  (card: the scored bank's far row pins a Mite), NO WAY BACK (KEY KEEPER
  on foil: drop the Lockjaw for its key), SCORED TWICE (straight and
  diagonal scores, key and lock). 30 campaign levels.
- `tools/puzzle-campaign.js` rows take `material` and `scores` and print
  each material level's paper proof; a test checks the paper line is
  refused (or paper can't win). Decisions: OPEN-QUESTIONS "Chapter 5
  details". Changelog 2.10.0.

### PR 88: X1 Materials engine (2.9.0)
- `core/materials.js`: Paper, Foil (`noLifts`), Card (`rules.scores`:
  only scored lines fold, `foldCheck` 'not-scored'; a scored diagonal
  needs no diagonal unlock). Solver and Hint try only scored lines.
- Levels: `material`, `scores`; level code version 3 (paper levels keep
  their older codes); lint "score at least one" on card. Editor: Board
  sheet (size, material, score toggles); `setMaterial`, `toggleScore`.
- Play: dashed score marks (`scene.scores`), drags snap and keys step to
  scored lines, Foil and Card hint cards and How to Play lines.
- Tests `materials.test.js` (+ fold gesture). Decisions: OPEN-QUESTIONS
  "Materials engine (X1)". Changelog 2.9.0.

### PR 87: H3 Health check (2.8.1)
- Tests: full suite 903 in 67 s on 4 cores (no speed work); fast 651 in
  8 s. Solver: a start-of-floor Hint on every template variant is under
  0.9 s (worst f7-pocket, 12012 of 40000 states). Layout audit: 1012/1012 clean on all 15 devices (run a device or a few at a time: one full run crashed the headless browser).
- Code: dead `tableCovers` (twistCheck.js) and two unused imports gone;
  the campaign test reads `CHAPTER_SIZE`; a stale Lucky Scrap comment.
- Docs: 03/04/05 and OPEN-QUESTIONS caught up with 2.x (a docs-vs-code
  audit's 24 findings); CLAUDE.md's version scheme and build-plan line.
  Decisions: OPEN-QUESTIONS "H3 health check". Changelog 2.8.1.

### PR 86: F2 Second Moth template (2.8.0)
- Template `f8-roll` (floor 8, 42 templates): two Moths come down the
  thin outside columns to a thick exit block across a one-row void; a
  wall in your bank would land on thick card, so take the key and roll
  the bank over twice, the second fold pinning both. `needs: ['fold',
  'key']`; in NO_DAMAGE, FAIR_OPENINGS and TIP_LINES (pickup, 2 pins,
  unlock, no damage or rise). Same idea as chapter 4's finale.
- Twist table (f8-roll) and par table re-run (only additions).
  Decisions: OPEN-QUESTIONS "F2 details". Changelog 2.8.0.

### PR 85: C4 Campaign chapter 4 (2.7.0)
- Chapter 4 "Paper Moths" is full: FALL AND RISE (one holed fold drops
  the Mite, lifts the Moth), DRY WINGS (soak the Mite, pin the Moth over
  the ink), PLAIN PAPER (time plain paper, not a hole, over the Moth),
  LEFT BEHIND (a tacked thick corner lets their bank fold past it; the
  tacked Mite stays), OVER AND OVER (2 folds: roll your bank over twice).
  Found by hand plus a scratch generator (solver-checked); every par line
  shows its idea's events. Earlier codes unchanged.
- Tests: 24 campaign levels; chapter 4 full with ink, a tack and a key.
  Decisions: OPEN-QUESTIONS "Chapter 4 details". Changelog 2.7.0.

### PR 84: D2 Design round after 2.x (2.6.1)
- Docs only. docs/08-roadmap.md "After 2.x (D2)": finish 2.x (C4
  chapter 4's five other levels, F2 a floor-8 Moth template), H3, then
  Stage 3 starts with materials as level data, puzzle-first: Paper,
  Foil (no lifts; free undo stays), Card (scored lines only). Washi
  dropped (no rule), Silk parked for Stage 4. Chunks X1 (engine, level
  code v3, editor) and X2 (chapter 5); acts get their own round (D3).
  Decisions: OPEN-QUESTIONS "After 2.x direction (D2)". Changelog 2.6.1.

### PR 83: M1 Paper Moth (2.6.0)
- Creature `moth` (def flag `fly`, `isFlyer`): own reach field
  (`flyFooting`, `flyStep` glides over empty cells, `fieldFor`); `inkHit`
  skips flyers; a void folded onto one `rise`s it (`coverEffect`,
  `riseOver`, preview `EFFECT.RISE` ↑). Art in `CREATURE_SHAPES`; hint
  `moth-fly` via `CREATURE_HINTS`. Map letter and editor key `M`.
- Level codes version 2 (4-bit creatures, `codeVersionFor`: moth-free
  levels keep their v1 code and stars). Template `f7-moat` (41
  templates); campaign chapter 4 "Paper Moths" with c4-1 IN MID-AIR.
  Twist and par tables re-run. Tests `moth.test.js` (13); full suite
  881 passed.
  Decisions: OPEN-QUESTIONS "Moth details". Changelog 2.6.0.

### PR 82: P1 Puzzle of the Day streak (2.5.0)
- `core/potdStreak.js` (pure; `core/meta.js` reads it without the par
  table): `meta.potd = { last, run, best, days }`, `recordPotdDay`,
  `potdStreak`, `pastDays`. main.js `ctx.recordPotdDay`; the floor
  screen counts a win when the puzzle opened on its own UTC day.
- Title row note adds the streak; Puzzles shows streak and best under
  Today, and "Puzzle of the Day: last 7 days" after the chapters (each
  playable for stars; row ids `potdRowId`). Stats & History: a Puzzle of
  the Day section. Win panel: the streak, and "Your best yet!".
- Tests `potdStreak.test.js` (5). Decisions: OPEN-QUESTIONS "Puzzle of
  the Day streak". Changelog 2.5.0.

### PR 81: F1 Ink and tack floors, ink relics (2.4.0)
- Templates `f5-blot` (fold a Wasp and a Mite onto the ink below them),
  `f6-tacked` (a tacked strip lets the crossing fold go around the
  thick lock and exit), `f7-inkwell` (ride into the one gap in an ink
  row; Mites riding along soak), `f8-raft` (the tacked strip, plus a
  plate you ride over to a thick gate). 40 templates. Each lists `ink` /
  `tack` in `hints`; all in NO_DAMAGE, FAIR_OPENINGS and TIP_LINES.
- `NEEDS.tack` (tacks as plain floor: can't win); f6/f8 prove it with
  diagonals and as each spirit. No `ink` need: a soak kill always
  competes with a pin, so the ink floors' tip lines assert the soak.
- Relics Blotting Paper (common, `rules.blotting`) and Wet Ink
  (uncommon, `rules.wetInk`), both in `inkHit` (`turn.js`); shop relics;
  appended to `CODE_RELICS` (26). Twist table (4 ids) and par table
  re-run. Found by hand plus a scratch mutation search (solver-checked).
  Full suite 853 passed.
  Decisions: OPEN-QUESTIONS "F1 details". Changelog 2.4.0.

### PR 80: C3 Campaign chapter 3 (2.3.0)
- Chapter 3 "Ink and tacks" (`CHAPTER_NAMES`): FIRST BLOT, SOAKED, COVER
  UP, TACKED DOWN, TACKED KEY, HOLD FAST; 2-3 is now SLIDE RULE (a
  Creaseling). Chapters 1-2's other codes are unchanged.
- `isOpen` keeps a cleared level open (the old 2-3's players keep 2-4
  on). Levels show tile hints on first sight (`boardHints`, `TILE_HINTS`).
- Campaign builder: `i`, `h` and `on` rows. Fair openings ignore ink
  steps. Tests: chapter 3 has ink/tacks; unlock and hint tests; full
  suite 826 passed.
  Decisions: OPEN-QUESTIONS "Chapter 3 details". Changelog 2.3.0.

### PR 79: T2 Tack (2.2.0)
- Tile `tack` (`tiles.js`, map letter and editor key `h`: `t` is Test
  play; `LEVEL_TILES` 13th code). The rule is one cap in `foldMoves`
  (`fold.js`): `heldCount` (the top tack and all under it) stays on its
  cell; moves carry `held`. Preview, fold animation, solver and boss
  folds all follow from it.
- Preview `CELL.HELD` (a folding-side cell held whole): solid outline and
  a tack badge. Painter: a brass fastener head on paper (shape, not
  tone). How to Play lists it (HINTS `tack`). No templates yet (F1).
- Tests `tack.test.js` (10); full suite 806 passed. Decisions: OPEN-QUESTIONS "Tack details".
  Changelog 2.2.0.

### PR 78: T1 Ink (2.1.0)
- Tile `ink` (`tiles.js`, map letter `i`, `LEVEL_TILES` 12th code,
  editor tool `i`). Stepping onto it, or soaking onto it, costs
  `INK_DAMAGE` through `inkHit` (`turn.js`; not blockable, never the
  boss). `resolveFold` soaks a landing's plain floor layers from the
  bottom (`soak` event); `soakCount` is the shared rule.
- Enemies: `enemyFooting` / `fieldAt` (`enemies.js`): paths go around
  ink, slides stop before it, Blooms never sprout on it; one left on ink
  can walk off. The strand check and Bloom countdown use `fieldAt`.
- Drawn as a blot with a droplet cut out (shape, not tone); the fold
  preview's `soak` cue is a droplet badge. How to Play lists it (HINTS
  `ink`). No templates yet (F1).
- Fix: the pause menu's How to Play threw after PR 76's split
  (`howToPanel` wasn't imported); the layout audit now opens it.
- Editor: the 19th tool made a 4th palette row, which shrank the board
  to 24px cells on a 320x568 phone with large text; portrait screens
  under 600px tall now get three rows that scroll sideways (CSS).
- Tests `ink.test.js` (12); layout audit 1012/1012 (with the fix; new
  `pause-howto` screen). Decisions: OPEN-QUESTIONS "Ink details".
  Changelog 2.1.0.

### PR 77: D1 design round for 2.x (2.0.2)
- Spec in docs/08-roadmap.md "2.x content (D1)": **Ink** (1 damage on
  stepping or soaking onto it; plain floor folded onto it soaks the ink
  up, other tiles cover it; enemies never walk onto it), **Tack** (holds
  its sheet and everything under it in every fold; replaces the mirror
  tile idea), **Paper Moth** (flies over voids and ink), relics
  **Blotting Paper** and **Wet Ink** (help only, so no proof can break),
  campaign chapter 3 and a Creaseling 2-3, Puzzle of the Day streak and
  last 7 days. Order T1, T2, C3, F1, P1, M1 (2.1.0-2.6.0).
- Decisions: OPEN-QUESTIONS "2.x content design". Docs only; changelog
  2.0.2.

### PR 76: H2 health check after 2.0 (2.0.1)
- The floor screen moved out of `ui/screens.js` (2101 → 946 lines) into
  `ui/floorScreen.js` (with `floorSetup`, the dev floors and `runPanel`);
  `screens.js` exports the panels it shares (`settingsPanel`,
  `saveCodePanel`, `challengePanel`, `cleanText`). `sw.js` SHELL lists
  the new file. Unused imports dropped from both.
- Docs: `PROGRESS.md` checklist collapsed to one line per done phase (the
  full one is the last section of `PROGRESS-LOG.md`); `CONVENTIONS.md`
  grouped under headings (no rule dropped); roadmap marks Stage 2 shipped.
- Checks: layout audit 968/968 clean (every 2.0 screen included); an
  accessibility probe of Puzzles, editor, puzzle and Puzzle of the Day
  floors found every control named (editor tool canvases are
  `aria-hidden` beside their labels). Full suite 784 passed in 74 s on 4
  cores (slowest: `f4-relay` proof 12 s): no speed work needed.
  Changelog 2.0.1.

### PR 75: L5 Puzzle of the Day (2.0.0)
- `core/potd.js` (pure): the pool is every floor 1-8 template variant a
  level can hold × every spirit with a par in `core/parTable.js`
  (generated by `tools/par-table.js`, `PAR_CAPS` 100000 / 40); the day's
  pick comes from the `potd-<date>` stream (UTC).
- Title row "Puzzle of the Day" after Daily Seed (date, spirit, stars);
  a "Today" section on the Puzzles screen; plays in Puzzle mode
  (`params.puzzle: 'potd'`, `date`) with the spirit's HP and rules, stars
  as the campaign's.
- Tests `potd.test.js`: the table covers exactly the pool, picks are
  stable and vary, a sample of days re-proves to the table's pars.
  Decisions: OPEN-QUESTIONS "Puzzle of the Day details". Changelog
  2.0.0: Foldwork 2.0 complete.

### PR 74: L4 Puzzle mode (1.7.0)
- `core/puzzles.js` (pure): stars as three goals (`STAR`: cleared, folds
  ≤ par, turns ≤ par) kept as a mask with the best folds and turns in
  `meta.puzzles` (keyed by `puzzleKey`: the code hashed without line or
  LOGIC_VERSION, so re-proving keeps stars), `campaignLevels`, `isOpen`
  (each level opens the next), `campaignProgress`.
- Campaign: 12 levels in `core/puzzleCampaign.js` (chapter 1 folding and
  keys, chapter 2 enemies), built and proven by
  `tools/puzzle-campaign.js`; `tests/puzzleCampaign.test.js` checks each
  line wins, a fair opening (chapter 2) and that no fold-free win exists.
- Title row "Puzzles" (`ui/puzzles.js`): chapters, stars in marks and
  words, locked rows say what opens them. A puzzle plays on the floor
  screen (`params.puzzle`): par in the HUD note and pause menu; the win
  panel lists each goal ✓/✗ with Next, Play again, Puzzles. Shared
  `?level=` links earn stars the same way.
- Tests `puzzles.test.js` (5) + campaign (32); layout audit covers the
  list and a puzzle floor; a 1-1 win checked in Chromium at 360x740.
  Full suite 781 passed. Decisions: OPEN-QUESTIONS "Puzzle mode details".
  Changelog 1.7.0.

### PR 73: L3 prove and share (1.6.0)
- `core/prove.js` (pure): `proveLevel` (editor caps 40000 / 40, the
  level's own HP and rules; a line is kept only if it survives its code
  and `checkLine` wins), `levelStatus` (ready, re-stamped older line,
  needs a proof, bad, newer), the failure words, `proveMessage` (the
  worker's handler). `ui/proveWorker.js` + `ui/proveSearch.js`: module
  worker with progress and Cancel. `solve` gained `onProgress`.
- Editor: Prove & share (`P`; disabled in words while the level doesn't
  lint), par, Share link / Copy code, "Open a code" in the menu, saved
  proven levels re-checked on open.
- `?level=CODE` links (`share.js` `readLevelLink`, `ui/levelLink.js`):
  play on the floor screen's `params.shared` variant (par on win, Open in
  editor); bad, newer and older-unwinnable codes say so in words.
- Fix from L1: stray text no longer reads as "made by a newer version"
  (`codeBits.js` `endsWithCrc`).
- Tests `prove.test.js` (12); layout audit 836/836; checked in Chromium
  at 360x740 and 1280x720. Full suite 744 passed. Decisions:
  OPEN-QUESTIONS "Prove and share details". Changelog 1.6.0.

### PR 72: L2 level editor screen (1.5.0)
- Title row "Level editor": `ui/editor.js` draws the level with the game
  renderer (drafts too, via `core/editor.js` `previewBoard` and
  `level.js` `levelBoard`), 18 tools (44px, glyph and label, pressed
  state marked), paint by tap, drag (one undo step per stroke) and
  keyboard (cursor, map letters, Space/Enter, Z/Y, T), undo/redo (50),
  Size, Charges, Spirit and title, lint in words (⚠/✓).
- Painting never refuses: the latest paint wins (a creature on a wall
  makes it floor; a wall under a creature clears it); one player; tap
  again cycles plate/gate links or removes. Edits clear the proof.
- `ui/levelStore.js`: autosave to `foldwork.levels` (cap 50; codes, or
  the level object for drafts that don't lint). Test play is the floor
  screen with `params.level`: no run touched, quiet telemetry, ends
  back in the editor with its undo history.
- Tests `editor.test.js` (16); layout audit covers the editor screens;
  checked in Chromium at 360x740, 740x360 and 1280x720. Full suite 734
  passed. Decisions: OPEN-QUESTIONS "Level editor details".
- Changelog 1.5.0.

### PR 71: L1 level model and codes (1.4.3)
- `core/level.js`: the level as plain data (`emptyLevel`, cells of
  height, tile, key, creature), `lintLevel` (problems in words; adds
  player-not-on-exit and key-on-footing), `levelSetup` (spirit HP, setup
  and rules, no relics), `checkLine` (replays the stored line: won and
  par), `encodeLevel` / `decodeLevel` (`FL-` codes, strict: ranges, CRC,
  LOGIC_VERSION, lint), `levelFromBuilt`, `cleanTitle`.
- `core/codeBits.js`: the save codes' alphabet, forgiving read and CRC
  shared by both codes (save codes unchanged).
- Tests (`level.test.js`): 29 template base variants as levels set up the
  same floor and round-trip (3 with non-floor lower layers aren't
  levels), a solver-proven line survives its code, lint cases, every
  mistyped character and neighbour swap refused, the cap's code is 261
  characters. Decisions: OPEN-QUESTIONS "Level model details".
- Changelog 1.4.3.

### PR 70: D0 design round for 2.0 (1.4.2)
- docs/08-roadmap.md "2.0 design (D0)": the level model (4-7 square-ish,
  height 1-3 per cell, tiles, key, creatures without the Crane, charges,
  spirit, a fixed-charset title, the proof line), `FL-` level codes
  (save-code alphabet and CRC, about 60 characters typical), re-prove on
  a newer LOGIC_VERSION, the editor screen (palette, paint by mouse,
  touch and keyboard, undo, 50 saved levels), solver-gated sharing in
  the hint worker, Puzzle mode (stars from the proof's pars, a
  12-level campaign, Puzzle of the Day from the proven template
  variants with a par table).
- Split into L1-L5 below. Decisions: OPEN-QUESTIONS "Level editor
  design". Docs only; changelog 1.4.2.

### PR 69: H1 solver speed (1.4.1)
- Solver about 20-30% faster (same results; the twist table rebuilt
  identical, 55 s → 32 s): `act` keeps per-action notes in a module
  `scratch` instead of `delete`-ing fields off states; a fold is
  validated once and applied in place on act's clone (`applyFold`
  `check`, `inPlace`); `foldMapping` cached per board size and crease;
  `reachField` on flat indices with a reused queue; one `seen` lookup
  per child; hinge ids coded in `stateKey`.
- Proofs: `relaxedFloors` (fewer keys than locks: one relaxed floor per
  choice of locks the keys open) and `cannotWin` (relaxed first, then
  the full floor; `needHolds` uses it). The f3-locks key test went from
  11.3 s to 0.4 s. Full suite 708 passed.
- Changelog 1.4.1.

### PR 68: E4 checked twists (1.4.0)
- Swarm (one more Scrap Mite) and Foil (no lifting flaps back; new rule
  `noLifts`, refused in `foldCheck` as `no-lift`, so the solver and Hint
  search respect it) join `TWIST_DEFS` (flag `checked`) and
  `CODE_TWISTS`; Foil `excludes: ['crab']`.
- `core/twistCheck.js` applies them per floor from `core/twistTable.js`,
  built by `tools/twist-table.js` (every variant solved at 1 HP with
  each twist and both; Swarm on for 113/114, Foil 102/114). Off floors
  say so in the HUD tag and the tray. Loadouts carry `checked`;
  `replay-check` applies it. `freeAnchors` in floors.js.
- Tests: `twistCheck.test.js` (fast: table coverage, on/off rules, Foil
  refusal, Crab never offered Foil), `twistProofs.test.js` (slow:
  re-proves every "on" entry). Dev `?twists=swarm,foil` with `loop=`;
  checked in Chromium at 360x740. Decisions: OPEN-QUESTIONS "Checked
  twists".
- Changelog 1.4.0.

### PR 67: E3 endless records (1.3.0)
- `core/stats.js` `recordEndless` (main.js `endRun` on an endless end):
  no run, win or loss; floors, fold kills and Cranes since the win join
  the totals; `stats.endless { runs, deepest }` and each spirit's
  `deepest { loop, floor }`; the end is listed in Recent runs (record
  outcome `endless`, `RECORD_OUTCOMES`). `deeper(a, b)` compares loop
  then floor.
- Stats & History: "Endless runs" in Totals, an Endless section
  (deepest, spirit, twists, date), the per-spirit deepest. Checked in
  Chromium at 320x568.
- Telemetry: `run.end` dv 2 with `endless { loop, floor, twists }`;
  Privacy page line. Decisions: OPEN-QUESTIONS "Endless records".
- Changelog 1.3.0.

### PR 66: E2 endless twists (1.2.0)
- `core/twists.js`: `TWIST_DEFS` (Brittle Paper, No Rest, Glass Heart,
  Lean Offers, Sharp Teeth, Quiet Spirits) with hooks `gain`, `rules`,
  `offer`, `cleanHeal`; `twistChoices` (3 from `twists-<L>`, none held),
  `addTwist`. New rule fields `enemyDamage` (bumps, shots, swat on the
  player) and `noHints` (UI). `rollOffer`'s hook value gained `rest`.
- The loop screen shows twist cards (number keys too); taking one begins
  the loop (`beginLoop(run, twist)` refuses anything else while twists
  are left). Twists in the HUD tray / Relics page and the endless
  summary; +2 scraps per floor per twist (`endless.twistFloors`).
- Saves keep them; save codes v7; floor loadouts carry `twists`;
  telemetry `twist.pick`, Privacy page line.
- Tests: `tests/twists.test.js` (each twist, choices, begin rule, Crane
  stored lines at 1 HP with Sharp Teeth). Loop screen checked in
  Chromium at 320x568, 360x740 and 740x360. Decisions: OPEN-QUESTIONS
  "Endless twists build".
- Changelog 1.2.0.

### PR 65: E1 endless loops (1.1.0)
- `core/endless.js`: `loopPlan(seed, L)` picks every floor of loop L
  from the run seed's `loop-<L>` stream (floor k from floors
  k..min(8, k+L-1), no repeats, floor 9 a Crane arena other than the last
  loop's); `loopFloor` builds it (`generateFloor` gained `template` and
  `stream` options; `info.floor` is now the run's floor). Loop 1 is
  untouched (tested: same floors, same offer streams).
- Run flow: Keep folding on a won run's summary (not daily) reopens it
  as loop 2 on the new loop screen (`loop`; Begin loop, End here from
  loop 3, Menu). An endless Crane win wraps to the next loop screen.
  HUD and pause read "Loop 2 · Floor 3"; the title's Continue line too.
- Ending: a loss or End here banks the scraps since the win (+25 per
  Crane beaten again) and shows the endless summary (Deepest loop and
  floor). No stats yet (E3). Saves keep `run.endless`; save codes v6.
- Dev URLs `?screen=summary&won=1`, `?screen=loop&loop=3`,
  `?screen=floor&loop=3&floor=k`. Checked in Chromium at 320x568 and
  740x360: no horizontal scroll, the HUD label fits with 5 HP and 3
  charges. Decisions: OPEN-QUESTIONS "Endless build details".
- Changelog 1.1.0.

### PR 64: post-1.0 direction round; E0 endless design
- Plan after 1.0 (OPEN-QUESTIONS "Post-1.0 direction", Claude's choice
  as creative lead): 1.1 endless (E1-E4), solver speed (H1), then 2.0
  level editor and Puzzle mode (D0 on), then 2.x tiles, relics and
  enemies; materials and fold verbs later; leaderboards and a second
  boss parked. docs/08-roadmap.md "After 1.0: the plan".
- E0 (OPEN-QUESTIONS "Endless design"): Keep folding after a Crane win
  (not daily runs); loop L floor k draws from floors k..min(8, k+L-1);
  six safe twists (HP economy, offers, hints, enemy hits; never charges
  or layouts) plus two solver-checked ones later; End here at each loop.
  Spec: docs/08-roadmap.md "Endless mode (1.1)".
- Also settled: 2.0 headline, editor levels stay out of the roguelike
  pool, no backend (Stage 5 parked), level codes re-proven on load
  under a newer `LOGIC_VERSION`, levels in `localStorage`. Open now:
  materials and fold verbs only.
- No game code changes. Changelog 1.0.1 (a docs PR bumps p).

### PR 63: 9k the 1.0 checklist; Foldwork 1.0.0
- Checklist written (docs/08-roadmap.md "1.0 checklist"; OPEN-QUESTIONS
  "1.0 checklist", Claude's choice as creative lead): a launch bar a
  container can check, and the user-only rows (device sign-off, Apps
  Script, playtests and 9c, Crane notes) as waiting items.
- Checked: full `npm test` (642), `tools/offline-check.js`, the game with
  `localStorage` throwing, no outside requests with telemetry off, mouse
  / touch / keyboard folds, reduced motion, `tools/perf-audit.js` (no
  errors), and `tools/layout-audit.js` on all 15 devices.
- Fixed: the pause menu on a 320x568 phone clipped its title and Save &
  Quit; `.hud-outcome` now scrolls (`safe center`) at every size.
  `tools/layout-audit.js` prints a line per device (it looked stuck).
- Decided (creative lead): telemetry stays on by default at launch, with
  the switch and Privacy page; after 1.0 versions are `1.<m>.<p>`
  (changelog header).
- Changelog 1.0.0, `sw.js` `VERSION` 1.0.0.

### PR 62: S2 the Heron
- The planned Heron (Pocket Fold from the start) failed the spirit proof
  rule: 9 of 32 lessons broke outright and 11 more capped; own-lane,
  other-lane and once-per-floor forms still broke 4-13 (OPEN-QUESTIONS
  "Heron rework", Claude's choice as creative lead). Reworked: **any
  enemy your fold pins takes 1 damage** (`pinDamage: 1`, as Sharp Edge,
  which it covers), 3 HP, 80 scraps, glyph ∥. No new rule or
  `LOGIC_VERSION` bump.
- `heron` appended to `CODE_SPIRITS`; `SPIRIT_RULES` has `{ pinDamage: 1 }`
  (all 32 lessons hold, ~1 s). New test: the boss arenas' stored lines
  still win with each new spirit's rules on. It caught a PR 61 gap: as
  the Crab, `f9-crane`'s line has a lift that no longer gives the Crane
  its turn; lift + Wait does, so the check adds a Wait after instant
  lifts (the Crab can always play it that way).
- Spirit select with 5 cards checked in Chromium at 360x740, 320x568 and
  740x360 (deviceScaleFactor 1): two columns on a phone (the Heron alone
  on the third row, reached by scrolling), five across in landscape, no
  horizontal scroll, locked costs readable.
- Changelog 0.9.19.

### PR 61: S0 spirits design round; S1 the Crab
- S0 (OPEN-QUESTIONS "New spirits", Claude's choice as creative lead):
  four concepts (Crab, Heron, Rabbit, Koi); chosen Crab (S1) and Heron
  (S2: Pocket Fold from the start, 2 HP, 80 scraps). Rabbit and Koi
  stay ideas (they change no fold, and Koi is Scout's Eye).
- Crab (3 HP, 60 scraps, glyph ◠): new rule `quickLifts` (`turn.js`): a
  fold that lifts flaps back (`foldMoves(...).lift`) takes no turn (an
  `echo` event with `lift: true`; an Echo Fold use is kept) but still
  costs its charge. A first draft made lifts free of charge: that broke
  or capped 13 of 32 lessons and took ~11 min to prove, so it was
  dropped. Save codes: `crab` appended to `CODE_SPIRITS`. No
  `LOGIC_VERSION` bump: the rule is off for every other spirit.
- Proofs: `SPIRIT_RULES` in `tests/floors.test.js` re-proves every
  template's `needs` with the spirit's own rules (diagonals only if it
  has them; relic combos aren't proven, as with Echo Fold). All 32 hold
  as the Crab, in ~3 s.
- Changelog 0.9.18.

### PR 60: Creative lead; release order
- The user is stepping back and gave Claude creative freedom over
  Foldwork's direction (CLAUDE.md "Creative lead"): decisions once left
  to the user (spirit picks, release order, roadmap) are now Claude's,
  logged in OPEN-QUESTIONS-RESOLVED. Replies to the user stay short and
  plain.
- Release order (OPEN-QUESTIONS "Release order"): spirits, then 1.0,
  then endless as 1.x, with a direction round after 1.0.
- Docs only. Changelog 0.9.17.

### PR 59: Hint search with relics; Relics list in the pause menu
- Solver (`solver.js`, from the PR 58 audit): `stateKey` now holds live
  Crease Traps (cells, turns left, ids hit) and `uses.guard`, `echo` and
  `rewinds`, so the Hint search no longer merges states those make
  different. `candidateActions` tries Pocket Fold's one-lane folds when
  `rules.pocket` is on; `findLine` holds them back with diagonals (new
  `noPocket` option), and the step text says to turn on Pocket mode.
  Tests: the key sees each field; a board only a pocket fold can win.
  Floor proofs run without relics, so they are unchanged.
- Pause menu: a **Relics** row (when you have a spirit or relics) opens a
  sheet with each one's glyph, name and text, spirit first. The HUD chips
  only show text on hover, so this is the touch and keyboard way to read
  them (hard rule 4). Checked in a phone-sized browser: 25 rows, Back and
  Esc return to the pause menu, no page errors.
- Changelog 0.9.16.

### PR 58: Health check after 9h; Crane arenas hold against diagonals
- Great Crane vs diagonal folds (OPEN-QUESTIONS): the Frog's 3-turn kill
  on `f9-crane` was real. Rules unchanged; all four arenas reshaped (fewer
  voids, off the lines through the Crane) so no clean win comes in 5 turns
  with diagonals (`f9-rift`: 4) or 6 without. New stored lines and tips;
  all four, `f9-crane` included, now have fair openings. Guard test:
  `quickBossWin`, an exact search pruned by "one drop (2 HP) a turn".
- Test runner: `npm test` shards across one process per core
  (`--jobs auto`; full suite ~1 min here, was ~2.6), `--times` lists the
  slowest tests. CI on Node 22 (20 is end-of-life).
- Audit (read-only): hard rules clean, offline shell complete. Fixed: docs
  drift (CONVENTIONS versioning line, tech-architecture module list and
  storage keys, roadmap count), unused `MIN/MAX_BOARD_SIZE`, an unused
  test import. Left for the next PR: the solver's `stateKey` misses Crease
  Trap timers and `uses.guard`/`echo`/`rewinds`, and `candidateActions`
  never tries Pocket Fold, so the Hint button can say "stuck" wrongly
  with those relics; owned relics can't be read on touch or keyboard mid-
  floor (HUD chips are hover-only `title`s).
- Changelog 0.9.15.

### PR 57: Phase 9h4, F8 layouts and three Great Crane arenas
- Two F8 templates (`core/floors.js`), existing pieces only, where an
  enemy holds the plate for you (both older F8s have you hold it):
  `f8-twofold` (one fold from the plate's side drops the key-holding
  Lockjaw and slides the Creaseling onto the plate in its pen) and
  `f8-paperweight` (the Card Brute walks over the plate: bridge late, by
  the gate, and slip in while it stands there). F8 now has 4.
- Three Crane arenas (`f9-rift`, `f9-screen`, `f9-roost`), floor/void/wall
  only, 7 charges, one variant each with a stored `line` (found by a beam
  search; an exact search finds no clean win in 6 turns). Unlike
  `f9-crane` each has a fair opening. Floor 9 picks among the four.
- Tests: the old `f9-crane` test is now one per floor-9 template, plus a
  shape test (one Crane, no exit, a line); all five new ids in
  `NO_DAMAGE`, `FAIR_OPENINGS` and `TIP_LINES` (Crane lines use
  `never: ['swat']`: `damage` fires for the Crane's own hits), plus
  checks of what the tips promise. Stats reads "Layouts found n / 36".
- Found, not changed: with diagonal creases the Frog beats `f9-crane` in
  3 turns (OPEN-QUESTIONS "Great Crane vs diagonal folds").
- Changelog 0.9.14.

### PR 56: Phase 9h3, template depth on F3, F4 and F5
- Five templates (`core/floors.js`), existing pieces only (OPEN-QUESTIONS
  "Template depth, F3 to F5"): `f3-locks` (two locks, a key for each, a
  Brute on the landing bank), `f4-pen` (fold from the gate's column: the
  Creaseling slides onto the plate in its pen and holds the gate),
  `f4-lift` (the key's fold covers the plate; lift the flap back),
  `f5-sink` (fold the edge column so its void drops the Wasp in the gap,
  lift the flap, bridge; `needs: pin`) and `f5-crossfire` (the deep ride
  pins two Wasps at once; `needs: pin`). F3 now has 4, F4 and F5 4 each.
- Proofs: every variant, `needs` with diagonals, a 1 HP line, fair
  openings; all five in `NO_DAMAGE`, `FAIR_OPENINGS` and `TIP_LINES`,
  plus tests that either F3 key alone can't win, the Creaseling ends on
  the plate, the flap covers and then clears the plate, and the quick
  bridge on `f5-crossfire` gets you stung.
- New hint `lift-flap`. Diagonal bypasses were closed with the fewest
  extra sheets a search over stack heights found. Stats reads "Layouts
  found n / 31".
- Changelog 0.9.13.

### PR 55: Phase 9h2, template depth on F1 and F2
- Five gentle templates (`core/floors.js`), existing pieces only, each
  the floor's lesson from a fresh angle (OPEN-QUESTIONS "Template depth,
  F1 and F2"): `f1-river` (the void runs top to bottom: fold sideways and
  ride across), `f1-ferry` (a two-row void: fold the exit down to you),
  `f1-squash` (ride your rows up onto the Mite's row and pin it; the exit
  is thick so it can't be ferried), `f2-raft` (stand on the plate and
  ride it over the void to the gate), `f2-marks` (two plates, two gates,
  told apart by their marks). F1 and F2 now have 4 each; all use Mites
  (the Wasp stays in `f2-wasp`).
- Proofs: every variant, `needs` with diagonals, a 1 HP line, fair
  openings; all five in `NO_DAMAGE`, `FAIR_OPENINGS` and `TIP_LINES`
  (each tip's line at 1 HP with no hit), plus a test that you, the exit
  and the plate really ride the folds the tips describe.
- Hints: every F1 layout starts with `fold-drag`, so a new player's first
  floor teaches the drag whichever layout comes up; the F2 tips all
  mention riding (hintLine test). Stats reads "Layouts found n / 26".
- Changelog 0.9.12.

### PR 54: Phase 9h1, template depth on F6 and F7
- Five templates (`core/floors.js`), existing pieces only, each teaching
  something its floor's others don't (OPEN-QUESTIONS "Template depth, F6
  and F7"): `f6-keyhole` (fold the lock onto a walled-in Lockjaw; thick
  left columns clip, two 2-high walls stop a diagonal from clearing the
  wall that guards the exit), `f6-gauntlet` (pin the Lockjaw in a wall's
  only gap and walk over it; `needs: pin`), `f7-garden` (fold the
  Bloom's garden over, a Mite steps on the plate, lift the flap back:
  stranded, it holds the gate), `f7-sink` (drop the Bloom through a
  void, then cross), `f7-orchard` (two Blooms sprout on turn 3: the
  crossing fold pins both if made by then). F6 and F7 now have 4 each.
- Proofs: every variant, `needs` with diagonals, a 1 HP line, fair
  openings (all five added to `FAIR_OPENINGS`). New `TIP_LINES` test:
  each tip's line wins at 1 HP and shows the events it promises (unlock,
  pin, gate and strand, fall with no spawn, both pins before a spawn);
  `f7-orchard` also checks that folding late carries the Mites over.
- Layouts found: Stats reads "n / 21" with no other change (checked;
  test uses a new template). Pre-9g metas now count the frozen 9g list
  (`LAYOUTS_9G`, core/layouts.js) as found, not every current layout, so
  the five new ones still get the tag.
- Changelog 0.9.11.

### PR 53: Phase 9g, Frog-proof and fair floors
- Diagonal proofs: `checkFloor` proves each `needs` with diagonal creases
  allowed (`needHolds`, `withDiagonals`; `{ diagonal: false }` for the
  old check). The full diagonal search ran past the caps on 7 templates,
  so each check first tries `relaxedFloor` (no enemies; gates open while
  a plate is left, locks open while a key is left): a superset of the
  player's options, so "can't win there" proves "can't win". `pin` opts
  out (`relax: false`). The full `npm test` got faster: about 1.5 min
  here (was about 2.4).
- With diagonals, 5 templates lost a lesson; retrofitted with thick card
  and walls (no tile or rule changes): `f3-vault` and `f3-brute` thick
  exit row (two diagonals swung the exit onto the lock's row);
  `f3-ferry` thick lock and exit row; `f5-sweep` far row thick but the
  exit column (a corner diagonal ferried you past both enemies);
  `f5-press` the same plus thick pillars ending row 3 (it was 3 turns
  with the Frog). `f4-gatehouse` already held: its 11-turn Frog line
  still opens the lock, then holds the plate (the diagonal only fetches
  the key in one fold), so it is re-proven, not changed (OPEN-QUESTIONS
  "Frog-proof floors").
- Fair openings: the losses couldn't be fetched (no `FOLDWORK_READ_KEY`
  in this session), so they were rebuilt from the layouts with the turn
  engine. `f3-vault`: following the tip (key first, "u l"), both Mites
  reach you, and the 2-HP Frog dies on turn 3, as logged; the Mites now
  wait across the void. `f4-relay`: the Creaseling anchor on your side
  could hit by turn 2; it moved across the void. `f6-twin`: nothing hits
  early, but the Mite met you at the first key right after the drop
  fold; the Lockjaws stand one tile further in, so the keys land beside
  you and the shortest line is clean. Test: no hit in the first 3 turns
  of any move/wait line, every variant (`FAIR_OPENINGS`).
- "New layout": `core/layouts.js` (`seeLayout`, `layoutsFound`),
  `meta.layouts` (template ids seen; a pre-9g meta with banked runs counts
  every current layout as found). The floor HUD shows "✦ New layout" on
  the message line (`hud.setTag`) until the first action; `ctx.seeLayout`
  (main.js) saves it, dev runs don't. Stats & History totals: "Layouts
  found n / 16". Checked in headless Chromium (phone): tag on a new run's
  floor 1, gone after Wait, saved in the meta.
- Tests: diagonal needs (the pre-9g vault fails), `relaxedFloor`, fair
  openings, layouts and the Stats row (tests/layouts.test.js).
- Changelog 0.9.10.

### PR 52: Phase 9j, Send Feedback / Report a Bug, Privacy page
- User's choices (all the recommended ones; OPEN-QUESTIONS "Send
  Feedback / Report a Bug"): Settings › About row and a pause menu entry;
  kind (Bug / Idea / Something else) + one message (1,000 chars); no
  contact field; install id only with "Share play data" on; "Thanks!"
  (offline: sends later) and Back; Privacy as an in-game screen; Sheet
  `feedback` tab and the `READ_KEY` read in one paste.
- `telemetry/telemetry.js`: `ALWAYS_SEND` (`feedback`) and option
  `alwaysTypes`: a disabled client still records, keeps (reload, turning
  sharing off) and sends those, with `install: null`. `browser.js` passes
  `[]` under `?telemetry=off`; adds `feedbackDevice()` (viewport,
  orientation, pointer, standalone) and `online()`.
- `telemetry/feedback.js` (pure): kinds, `cleanMessage` (trim, emails
  removed, cap), `feedbackContext(floorTag, turn)`, `feedbackData`.
  `main.js` `ctx.sendFeedback` queues and flushes.
- `ui/feedback.js` (form, screen `feedback`; the draft survives Back and
  Privacy), `ui/privacy.js` (`PRIVACY_SECTIONS`, screen `privacy`);
  in a run both are sheets, tagged with the floor (`openFeedback` in the
  floor screen). Settings Data row `privacy`.
- `tools/telemetry-sheets/Code.gs`: feedback copied to a `feedback` tab
  (objects as JSON, formula-looking text kept as text, in both sheets);
  `doGet` with `?key=` (Script property `READ_KEY`) returns events in
  pages. `tools/fetch-events.js` pages through it to NDJSON.
- Tests: `tests/feedback.test.js` (data, sending with sharing off,
  offline, privacy text names each field, Code.gs in a `vm` sandbox with
  fake Sheets: tab, escaping, keyed read, paging). Checked in headless
  Chromium against the local collector: title Settings and pause menu
  forms, draft kept through Privacy, emails removed, an offline note sent
  once back online with its floor context.
- Changelog 0.9.9.

### PR 50: Less device data in `session.start` (2026-10-16 data review)
- User's choice (OPEN-QUESTIONS "Offline: does feedback follow 'Share
  play data'?", same entry): `deviceInfo()` (`telemetry/browser.js`) no
  longer sends `ua` or `tzOffset`; no analysis used them. `session.start`
  is now `dv: 2`; `dv: 1` rows in the Sheet still carry both.
- docs/07 data dictionary updated; `tools/queue-size.js` sample matches
  (sizes unchanged in practice, about 30 KB a full run).
- Test: `deviceInfo()` with stubbed browser globals has neither field.
- Changelog 0.9.8.

### PR 48: Workflow housekeeping (smaller start-up reading, fast tests, CI)
- Audit: tests green (470), changelog one entry per PR 1-47 with
  versions in order, `sw.js` VERSION matches, checklist matches the log.
  One stale note: OPEN-QUESTIONS still listed telemetry as off (on since
  PR 42); it moved to the resolved file as settled, not deleted.
- Context: this file keeps Next up, the checklist and the last 3 log
  entries (93 KB to about 11 KB). Older entries moved, newest first, to
  `docs/PROGRESS-LOG.md`; "Conventions worth remembering" (was buried
  between PR 19 and PR 20) is now `docs/CONVENTIONS.md`, read at every
  start. Resolved questions moved to `docs/OPEN-QUESTIONS-RESOLVED.md`
  (43 KB to about 3 KB of open ones); OPEN-QUESTIONS "Name" citations
  in code now mean either file. Content moved unchanged (checked line
  by line; only rewritten headers differ). CLAUDE.md: archive, never
  delete.
- Tests: `npm run test:fast` (`tests/run.js --fast`) skips
  `floors.test.js` (122 s of the 143 s run), about 17 s; full `npm test`
  before every PR.
- CI: `.github/workflows/test.yml` runs `npm test` on PRs and main.
- CLAUDE.md session workflow updated to match.
- Changelog 0.9.7.

### PR 47: Phase 9i, offline play
- `sw.js` (root, classic script): caches the app shell on install
  (`cache: 'reload'`) in `foldwork-<VERSION>`, serves same-origin GETs
  cache first (navigations to the game with any params get the cached
  page; `share.png`, `tools/`, `docs/` and other origins pass through),
  deletes older `foldwork-*` caches on activate, `skipWaiting` only on the
  page's 'activate' message. `VERSION` must equal `APP_VERSION` (test;
  changelog header says so).
- `src/ui/serviceWorker.js`: registration (browser layer only). Off on
  localhost (and removes a leftover worker) unless `?sw=1`; `?nosw=1`
  off anywhere. `registration.update()` when the page is visible again;
  a waiting release is taken at launch only while the title is the first
  screen (one reload), else when every window has closed.
- Hand-written `SHELL` list. `tools/shell-files.js` walks index.html and
  module imports from `src/main.js` (static, re-exports, `import()`,
  `new URL(..., import.meta.url)` for the hint worker) and prints it;
  `tests/offline.test.js` checks the list both ways, the version, and runs
  the worker's install/activate/fetch handlers in a `vm` sandbox.
- `telemetry/telemetry.js`: `online()` option (nothing sent, beacon
  included, while offline); backoff after failed sends (`flushMs` doubling
  to `maxBackoffMs`, 10 min) that every flush respects, reset by
  `reconnected()` (the `online` event); `trimQueue` with data-driven
  `TRIM_TIERS` (tier 0 noise first, `floor.end`/`run.end` last, `feedback`
  `NEVER_TRIM`), caps by count and bytes, applied on track and on load;
  full storage trims to half and saves again. `browser.js` flushes on
  visible and on focus.
- Queue sizing: `tools/queue-size.js` (scripted runs through core/): a
  full run is about 65 events / 30 KB; caps `maxQueue` 2,000 and
  `maxBytes` 1 MB (about a week and a half of 3 runs a day). OPEN-QUESTIONS
  Resolved records the choice.
- Verified in headless Chromium with `tools/offline-check.js`: shell
  cached (71 files), offline with the dev server stopped the title starts
  and floor 1 plays (moves and a fold, floor.end queued), nothing sent
  while offline, back online all 13 queued events reach the local
  collector with no duplicates; plain localhost has no worker.
- Not done: collector-side dedupe beyond the Sheets script's 6 h (the
  roadmap's beacon note); a real-device offline check (Next up).
- Changelog 0.9.6.

### PR 46: Roadmap beyond Phase 9; offline play as a requirement
- `docs/08-roadmap.md`: Stage 0 (finish Phase 9 and ship 1.0: diagonal
  decision, template depth, offline play, feedback, 1.0 checklist), 1.x
  backlog, 2.0 level editor and puzzle mode (solver-gated, levels as
  URLs), materials and acts, origami fold verbs, replay-verified
  leaderboards, and what has to change (backend, `LOGIC_VERSION` policy,
  storage).
- Offline play (user's requirement): the game opens and plays with no
  connection, and play data and feedback recorded meanwhile are sent
  once back online. Today the queue already persists and flushes on
  `online`; gaps logged in the roadmap: no service worker (an installed
  app can't start offline), page-hide `sendBeacon` can drop events
  offline, `maxQueue` 500 drops the oldest.
- Phase 9 chunks 9g–9k added. OPEN-QUESTIONS "Roadmap" lists the
  decisions it needs. Build plan and overview point to the roadmap.

### PR 45: Phase 9d, Great Crane lift tags and fresh sheet; relic row
- Playtest: letting the Crane fold piled the arena to the stack limit, so
  most player folds overflowed. User's choice (OPEN-QUESTIONS "Great Crane
  stacking"): teach lifting its flaps, and lay the arena flat on each new
  phase. Stack limit and charges unchanged.
- `core/boss.js` `bossFlaps`; `render/preview.js` `buildCreaseMarks` adds
  its flaps with a `LIFT_TAG` (↺) after the player's numbered marks.
- `core/turn.js`: `state.sheet` (boss floors with def `boss.sheet`), a
  phase-entry void drop defers to `freshSheet` at the end of
  `resolveFold` (board reset, creatures re-placed, traps cleared, then
  flee and spawn); `sheet` event (unfold sound).
- Hints `crane-lift` (first Crane fold; `who` now reads a boss fold's
  `by`, and a player fold counts as the player's) and `crane-sheet`; floor
  9 tip rewritten. New stored line `u u fh3a d fh3b fv1b fv1b`.
- HUD (playtest): in portrait the relic chips sit on the status bar's
  second line instead of being squeezed off the right edge beside 8
  charges; the fold text takes that line while it shows. Layout audit
  clean on the floor screens (176/176).

### PR 44: Phase 9f, performance and cross-device pass
- Cross-device: `tools/layout-audit.js` clean (572/572 checks, 15 device
  sizes, both hands and text sizes); nothing to fix.
- `tools/perf-audit.js` (new): scripted turns (fold-mode crease sweeps,
  folds, moves, undo) on four boards at phone and big-tablet sizes, CPU
  ×4, reporting the game's draw time and frame gaps. Headless Chromium has
  no GPU (software raster), so its numbers are for A/B against main on
  one machine, not absolute; `--gpu` uses the SwiftShader GPU path,
  `--budget ms` gates.
- Findings: the game's JavaScript per draw was small (about 5ms median at
  CPU ×4 on floor 8); raster was most of each frame, and paper grain fills
  about half of it in software. Native `ctx.roundRect` and pre-drawn grain
  tiles were tried and measured no better, so neither shipped.
- `render/renderer.js`: static board cache (docs/05 "offscreen canvases
  for static layers"). The board sheet and tiles are painted into an
  offscreen canvas and copied in, repainted only when the board, layout,
  palette, actor-clip creature, compass or canvas size change (boards are
  never mutated in place). Drag previews, fold animations, creature clips
  and shakes reuse it: draw median at CPU ×4 on the GPU path fell from
  about 6ms to 2-3ms on floors 8 and the 8x8 demo. Freed on menus.
- Painters leaked `lineJoin`/`lineCap` into the passes over the board; with
  tiles in the cache, draw() now sets both to round each frame (the look
  those passes had). Pixel compare against main: board frames within 3/255,
  previews and folds differ only in isolated anti-aliased pixels.
- `render/grain.js`: one pattern per context (WeakMap), since the screen and
  the cache both paint grain.
- `render/frameStats.js` (pure, tested): allocation-free ring of frame gaps
  and draw times. `?fps=1` shows `ui/fpsMeter.js` in the top-right corner
  (fps, slowest frame, slow-frame count, draw median/worst); `?audit=1`
  exposes `window.foldworkFrames` for the perf audit.
- Not done here: a real phone/tablet run (needs the user's devices).
- Changelog 0.9.3.

### PR 43: Phase 9e, home-screen manifest
- `render/appIcon.js`: the favicon's design (sheet, folded corner, dashed
  crease) drawn on a canvas at any size; maskable variant fills the square
  and shrinks the sheet into the 80% safe circle.
- `ui/appManifest.js`: at startup, draws 192/512 icons and a 512 maskable
  one to PNG data URLs, builds the manifest (standalone, Paper colours,
  absolute start_url/scope/id = the page's folder, since a data-URL
  manifest can't resolve relative addresses) and adds it as a data-URL
  `<link rel="manifest">`, plus a 180px `apple-touch-icon`. Never throws.
  No image or manifest files are shipped (hard rule 1).
- `index.html`: Apple title/status-bar and application-name meta tags.
- Checked in headless Chromium (DevTools `Page.getAppManifest`,
  `getInstallabilityErrors`): manifest parses with no errors and the page
  is installable. Not yet checked on a real phone (9f): iOS Add to Home
  Screen icon and Android install.
- No service worker (offline caching stays on the post-launch backlog).
- Changelog 0.9.2.

### PR 42: Phase 9b, telemetry live
- The user deployed `tools/telemetry-sheets/Code.gs` as an Apps Script web
  app on their Sheet (access: Anyone). `src/config.js`: `collect: true`
  and that `/exec` URL as `endpoint`.
- Consent for playtests (user's choice): on by default with the switch.
  Settings > Data > Share play data gains a note on what is sent.
  OPEN-QUESTIONS: resolved for playtests; launch consent stays open.
- Checked live: the `/exec` URL answers anonymously; a test POST is
  stored, the same id resent is skipped, a bad body gets 400; the game in
  headless Chromium sends its batches (302 to googleusercontent, "stored
  1") and empties its queue. Test rows in the Sheet: one
  `collector.test`, and events from install `i_cf25740592bf4bd1be04`;
  delete them or ignore them.
- Changelog 0.9.1. Phase 9 split into 9c–9f.

### PR 41: Phase 9a, hint search with diagonal creases
- Playtest: floor 8 (f8-crossing) with the Frog, no folds made, Mite
  bumped and key taken; Hint said no winning line turned up. One existed
  (3 straight folds, 11 turns). Diagonal creases multiply the folds to
  try, so both hint searches hit the 40,000-state cap first ('unknown',
  shown in words that read as "unwinnable").
- `core/solver.js`: `noDiagonal` option (straight creases only even where
  the floor allows diagonals).
- `core/hintLine.js` `findLine`: with diagonals on, each pass (clean,
  then any) tries straight creases first, then all. Floors are proven
  with straight creases, so the first pass usually finds a line at once.
- The give-up text now says the search ran out and a line may still exist.
- Changelog 0.9.0.
- Tests: hintLine (the playtest position finds a clean line). 440 pass.

### PR 40: Phase 8g, restore default settings
- Decisions (user's request): a way back to the defaults, for sound or
  for everything. Sharing play data is left alone (a privacy choice is
  the player's; it is hidden while collection is off anyway).
- `ui/settings.js`: `defaultsFor(groupId?)`, the defaults for one
  group's choice rows or all of them, as a settings patch. Rows: Audio
  > Restore audio defaults (one tap); Data > Restore default settings
  (a second tap confirms: "Tap again to restore every setting").
- Settings panel: every choice row re-shows its value after a restore,
  the button says what happened, and the status line announces it.
- Changelog 0.8.7.
- Tests: menus (restore audio leaves other groups; restore all equals
  the defaults except play data, which also proves every setting has a
  row). 439 pass.

### PR 39: Phase 8f, version, What's New, audible music
- Decisions (user's choices; OPEN-QUESTIONS "Version and What's new").
- `core/changelog.js` (pure): `CHANGELOG`, one player-facing entry per
  merged PR, newest first, backfilled to PR 1. `APP_VERSION` (config.js)
  is the newest entry's version, now 0.8.6 (it had sat at 0.4.0 since
  4a). `compareVersions`, `newSince`, `startingSeen`, `dateText`.
- `ui/whatsNew.js`: the What's New page (a "New" tag on unseen entries),
  as a screen (`whatsnew`) and a sheet; the seen version under
  `foldwork.seenVersion`. Settings > About's version is now a button to
  it (title and pause menu). Title row What's New while an update is
  unseen; a returning player without a saved version sees this one as
  new, a new player sees nothing.
- Ambient loop: measured offline (OfflineAudioContext, default volumes):
  it played, but at about -37 dBFS through a 300 Hz high-pass (a phone
  speaker), pads at 130-330 Hz. Roots up an octave (C4, A3), plucks one
  octave over the pads (`pluckOctave`, same pitch as before), pad and
  pluck gains doubled:
  about -26 dBFS on that band, peak 0.22, still under the effects.
- `tools/layout-audit.js` visits What's New too: 572/572 clean.
- Tests: `changelog.test.js` (4: version = newest entry, entries ordered
  and well formed, compare/new/starting version, storage); the ambient
  test now requires notes at 200 Hz or more. 438 pass.

### PR 38: Phase 8e, alignment audit and accessibility checklist
- Decisions: the user plays mostly on a Galaxy S26 Ultra (Chrome, about
  412x780 CSS px with the address bar), so the audit starts there, but
  every size must work: phones from 320 px, foldables, tablets, desktop.
- `tools/layout-audit.js` (Playwright, not a game dependency): opens 12
  screens (title, settings, how to play, stats, unlocks, spirit select,
  relic offer, floors 1/5/9 with every relic, pause, settings from pause)
  at 15 device sizes, both text sizes and left-handed landscape (528
  checks), and reports page scroll, buttons under 44 px or off screen,
  content spilling out of its box, the HUD over the board and cells under
  32 px. `?audit=1` exposes the board layout to it. Screenshots with
  `--shots dir`. 528/528 clean.
- Found and fixed:
  - Portrait: the hint card covered the board's bottom row (on the boss
    floor almost two rows) while space sat empty above the board. The HUD
    now measures the card (ResizeObserver) and the renderer lays out with
    `reserve.bottom` (`renderer.setReserve`), so the board moves up; a
    long hint scrolls (max 30vh).
  - Landscape: relic chips ran off the 168 px panel and the hint card was
    squashed to one line. The panel widens into spare width
    (`sideWidth`, 168 to 300 px; `--hud-side` set on resize), chips wrap,
    actions form a grid at the panel's foot and never leave the screen;
    the status and hint scroll above them on short screens.
  - Narrow phones at Large text: action labels clipped; padding now
    gives way first, and at 340 px and under the labels and meters are a
    step smaller.
  - Contrast: white on the accent failed AA in Paper (3.2), Night Ink
    (2.2) and Blueprint (1.4). New palette tokens `accentUi` (primary
    buttons, focus rings, Confirm) and `onAccent` (their text); the board
    keeps `accent`. Danger darkened in Paper, Kraft and Blueprint, Kraft's
    soft ink too, so all text is 4.5:1.
- docs/04: layout rules for the hint card and side panel, and the
  accessibility checklist.
- Tests: `contrast.test.js` (every palette), layout reserve and side
  width. 434 pass.

### PR 37: Phase 8d, visual polish
- Decisions (user's choices; OPEN-QUESTIONS "Visual polish"): faint
  grain, soft shadows. Screen shake as decided in 8c.
- Paper grain (`render/grain.js`): `grainTexels` (pure) makes a 96 px
  tileable texture from a fixed seed: blurred noise plus a few fibres,
  black or white texels at a low alpha (mean about 3%). `grainPattern`
  makes it a CanvasPattern once per context. The renderer fills it over
  every tile face (not voids) and the board sheet; it rides a folding
  sheet. Palettes gain a `grain` token (High Contrast 0.5, Kraft 1.2).
- Soft shadows (`renderer.js` `softShadow`: three nested rounded rects,
  no `shadowBlur`, so it stays cheap per frame): the board's drop
  shadow; `drawTiles` now draws every bottom sheet, then each raised
  stack's shadow on the paper beside it (longer when taller), then the
  raised layers, each with a thin contact shadow on the sheet below.
- Fold polish: the flying sheet's shadow is soft and widens and fades as
  it rises; the crease inks in as the sheet turns over it.
- Screen shake: `fx.playImpact(strength)` / `impactOffset` (a short
  two-axis wobble, 3 px, 260 ms, no randomness) runs beside the clip and
  the invalid shake; the renderer adds it to the board offset.
  `playback.js` `shakeFor`: the player hurt (1), a boss swat (1.4), any
  fall into the void (0.8), only when `motion.shake`. Settings > Display
  gains Screen shake (On/Off); `resolveMotion` returns `shake`, off under
  reduced motion.
- Tests: grain (deterministic, faint, seamless), impact offset and the
  fx player, `shakeFor` and playback, the settings row. 416 pass.
  Checked in Chromium (390x844, Paper, Night Ink, High Contrast): grain
  and shadows read, a fold animates with its soft shadow and crease; no
  console errors.

### PR 36: Phase 8c, playtest round 2 fixes
- Decisions (user's choices; OPEN-QUESTIONS "Playtest round 2"): a fold
  back along the same crease lifts the flap; it costs a charge and a turn
  like any fold. Visual polish moves to 8d, the audit to 8e.
- Lifting a flap (`core/fold.js`, docs/02): every layer a fold moves
  records the crease (`layer.hinge`, `hingeKey`). A fold along the same
  line from the other side, when its folding side holds any such layers,
  moves only those (from the lowest flap layer up, so whatever was folded
  onto the flap rides along); the paper under it, and a player pinned
  there, stays; cells with no flap stay. `foldMoves` gives each move its
  `count`; `validateFold` reports `lift`. The preview fades only the
  flap (`moving`, `lift`), the fold animation lifts sheets off the layers
  that stay (`keep`), the boss AI counts moved layers, and the solver key
  includes the hinge.
- Wasp sight (`sightLanes`): a creature on a taller stack is in sight;
  only taller stacks in between block. Hint text and docs/03 updated.
- Floors re-proved: f2-wasp drops the anchor beside the way up (two
  charges can't pass it clean now); f8-crossing gets a thick block beside
  the Wasp (the clean line climbs behind it; tip rewritten); the Crane
  arena's stored line is now `u u fh5b d fh6b fh6a fh6b` (the old one
  relied on refolding a whole column off). LOGIC_VERSION 5, so a floor
  saved mid-play under the old rules starts over.
- HUD: the portrait status bar kept a fixed 56 px and centred its
  content, so with many relics the meters wrapped to two rows and the
  top row went off the screen. The meters now stay on one row (relic
  chips scroll sideways), and overflow goes down (`safe center`). The
  page is also pinned at the top (a scroll, a closed keyboard or a
  focus could shift it under the address bar).
- Tests: lift (fold, fx, preview, the pinned player freed in place),
  Wasp sight from below; 408 pass. Checked in Chromium (390x844 and
  narrower): fold and fold back restores the board; the HUD stays in its
  bar with every relic; no console errors.

### PR 35: Phase 8b, the ambient loop
- Decisions (user's choices; OPEN-QUESTIONS "Ambient loop"): the loop
  plays from the first tap on, on every screen; the boss floor gets a
  darker variant; menus over a floor duck it.
- `audio/ambient.js` (pure): moods as data (`calm`: C major pentatonic,
  a 1.6 s beat; `boss`: the Japanese in scale on A, lower, a 1.25 s
  beat; A minor pentatonic would have been the calm notes again).
  `createAmbient(mood, seed)` streams phrases from the seeded RNG: a
  stacked-scale pad chord that rings into the next phrase, and plucks on
  beats and half beats wandering mostly by step. Same seed, same music.
- `audio/music.js` (Web Audio): pads (sine + detuned triangle, slow
  swell) and triangle plucks → soft lowpass → duck → music bus. A
  500 ms timer schedules whole phrases 1.2 s ahead on the audio clock;
  at Music or Master Off it makes no nodes. Fades in over 3 s; at most
  24 voices. Starts on the first gesture (main.js `wakeAudio`).
- Floor screen: mood from the floor (`boss` when it has a boss), seeded
  by run seed and floor; the pause menu ducks to 45% until Resume,
  Restart's "Keep playing", the Rewind Charm or leaving the floor;
  leaving goes back to calm. `audio.music()` now also says `audible`.
- Tests: `tests/audio.test.js` (10): ambient determinism, scale and
  overlap, the boss notes differ, and the scheduler with a fake
  AudioContext (waits for unlock, schedules ahead, silent at Off).
  Checked in Chromium (390x844): nothing before a gesture; title and
  boss floor play on their scales; pause ducks and Resume restores; no
  console errors.

### PR 34: Phase 8a, sound effects and Settings > Audio
- Decisions (user's choices; OPEN-QUESTIONS "Phase 8 plan and audio"):
  Phase 8 split into 8a–8d; the full docs/04 sound list plus a button
  tap; volume rows step Off/25/50/75/100%; audio on by default.
- `audio/sounds.js` (pure): every sound as data (tone and filtered-noise
  voices with glides and envelopes), `soundForEvent` (turn event → sound;
  moves and waits are silent), `VOLUME_STEPS`, `mixLevels` (squared
  steps; mute zeroes the master).
- `audio/sfx.js` (Web Audio): voices → effects bus / music bus → master.
  Created on the first pointer or key press (main.js), suspended while
  the page is hidden, a shared seeded noise buffer, at most 24 voices,
  the same sound at most once per 30 ms, volume changes glide (no
  clicks). No audio device: the game plays silent.
- Playback: `buildClips` gives each clip the sounds to start with it
  (its own and those of picture-less events just before, so a key
  pickup sounds as the step onto it ends) and collects the rest in
  `endSfx` (victory, defeat), which plays when the turn ends. Under
  reduced motion every sound plays at the end; skipped clips are silent.
- UI: Settings > Audio (Master volume, Music, Effects, Mute; title and
  pause menu). Buttons tap after their own handler (`data-sfx` picks
  another sound, `none` for none), so a volume row taps at its new
  level. Relic and rest cards play the relic sound (keys 1–3 too).
  The Music row has nothing to play until 8b.
- Tests: `tests/audio.test.js` (7). Checked in Chromium (390x844): no
  context before a gesture, running after; the Audio rows cycle and
  save; a fold plays; no console errors.

### PR 33: Phase 7e, Stats & History and Reset progress
- Decisions (user's choices; OPEN-QUESTIONS "Stats & History and Reset
  progress"): totals, best run, by spirit, last 20 runs; daily history
  with streaks; Reset clears the meta and the saved run, not settings.
- `core/stats.js` (pure): `meta.stats` (no version bump: parseMeta fills
  it in, unknown fields kept), `recordRun` (won, lost and given-up runs),
  `dailyStreaks`, `statsView` (the screen's sections, all words) and
  `metaSummary` (telemetry).
- `main.js`: `endRun` records every non-dev run's end; `resetProgress()`
  (fresh meta, save cleared, palette falls back to the default when
  unowned).
- UI: `ui/stats.js` screen (rows like the run summary, lists for runs
  and days; Back/Esc to the title); title row "Stats & History" with
  "n runs · n won". Settings > Data > Reset progress, title only (the
  panel drops a row whose action it wasn't given), with a confirm that
  names what goes ("Keep my progress" is focused; Esc keeps it).
- Telemetry: `unlock.buy`, `progress.reset`, and a `meta` summary on
  `session.start` (docs/07). Daily runs already carry `daily` and
  `practice` on `run.start`/`run.end` (7d).
- Tests: `tests/stats.test.js` (7); an old unlocks test used `stats` as
  its "unknown field" example and now uses another name. Checked in
  Chromium (390x844, 844x390): empty screen, filled screen, title note,
  reset confirm, Esc, erase; no console errors, no sideways scroll.

### PR 32: Phase 7d, daily seed
- Decisions (user's choices; OPEN-QUESTIONS "Daily seed"): the UTC date
  is the day and the seed, shown "Daily · Oct 14"; the first daily run of
  a day is scored, later ones are practice (no scraps); every spirit and
  relic is open.
- `core/daily.js` (pure): dates, labels, time to the next daily,
  `claimDaily` (scored or practice; records the day as `playing`),
  `finishDaily` (the day's result), `parseDaily`, and the title row's
  text (`dailyTitle`).
- `createRun({ daily })`: seed = date, every relic; `run.daily` and
  `run.practice` (only on daily runs). Meta gains `daily` (no version
  bump: parseMeta fills it in).
- Save code version 5: a daily bit, then day number (16 bits) and
  practice; version 4 codes still read (locked by a test).
- Title: Daily Seed row after New Run (continues today's scored run if
  it is the saved one; asks before replacing another saved run). Spirit
  select explains scored vs practice. Summary: Daily row, "None:
  practice run" scraps, Retry this seed = practice daily, no Challenge
  link on daily runs. Continue Run's note names the daily.
- Telemetry: `run.start` / `run.end` carry `daily` (date or null) and
  `practice`.
- Tests: `tests/daily.test.js` (12), including the same floors and
  offers whatever the device's unlocks. Checked in Chromium at phone
  size: title → spirit → floor, abandon → practice; no console errors.

### PR 31: Phase 7c, the last 9 relics (24 in all)
- Rarities 12/8/4 (user's choices; OPEN-QUESTIONS "Relic rarities").
  Sharp Edge and Compass are starters (12 starters); the other 7 are
  shop relics. All 9 ids appended to `CODE_RELICS`.
- New turn rules (`DEFAULT_RULES`): `pinDamage` (Sharp Edge),
  `tapeTurns` (Sticky Tape), `trapTurns` (Crease Trap), `echoFolds`
  (Echo Fold), `pocket` (Pocket Fold), and render-only `scout` and
  `compass`. FloorState gains `traps`, `prev` (Rewind Charm's one step
  back), `uses.echo` and `uses.rewinds`; creatures can carry `stuck`.
- Sticky Tape as designed could never trigger (folds move whole stacks,
  so nothing is ever uncovered); user's call: undo of a fold that pinned
  enemies leaves them stuck 2 turns and keeps the charge spent.
- Pocket Fold: `fold.pocket` lane (`core/fold.js`), action code
  `f<axis><index><side>p<lane>`, a HUD toggle and key P; drags fold the
  start cell's lane, keyboard fold mode moves the lane.
- Rewind Charm: action `takeback` (code `k`), run-wide `run.rewinds`
  (save code version 4 adds it; older codes read 0). A loss it can take
  back is saved as in play and offered again on Continue; the pause
  menu has a row while it is usable. Taking back drops the free undo
  (so no use comes back through it).
- Crease Trap edges (`creaseEdge`) are drawn as spikes; trap kills count
  as fold kills. Scout's Eye draws each enemy's next action in the fold
  preview (`scoutPreview`); none for an Echo Fold, which takes no turn.
  Compass draws a buried exit on top. Lucky Scrap adds its own summary
  line (+50%, rounded down).
- Tests: `tests/relics7c.test.js`; two unlock tests updated for the new
  starters and the 40-scrap commons.

### PR 30: Phase 7b unlocks shop
- Decisions (user's, OPEN-QUESTIONS "Unlocks shop"): 12 starter relics
  (the 8 built commons, Soft Landing, Folded Shield; Sharp Edge and
  Compass when built), the other 12 in the shop; Paper, Night Ink and
  High Contrast stay free, two new 50-scrap palettes (Kraft, Blueprint);
  challenge runs offer every relic.
- Built to grow (user's ask: many updates and expansions to come):
  `core/unlocks.js` builds the shop from the content tables
  (`SHOP_KINDS`: spirits, relics, palettes). A def's `unlock` is
  `'starter'`, `'shop'` (the default, so new content is for sale unless
  marked) or `'reward'` (granted by `grantUnlock`, shown with
  `unlockText`); cost is `def.cost` or the kind's default (relics by
  rarity). A new kind is one `SHOP_KINDS` entry plus, optionally, a card
  look in `ui/unlocks.js` `CARDS`.
- `core/meta.js`: `unlocks: { [kind]: [ids] }`, only what was bought or
  granted (starters never stored, so the starter set can grow). `parseMeta`
  now keeps unknown fields, kinds and ids (a newer build's, or removed
  content) and keeps a newer version number instead of resetting, with a
  `META_MIGRATIONS` table for future shape changes. Before, any other
  version reset the meta.
- `core/run.js`: `run.pool` (owned relic ids at the start, or
  `RELIC_POOL_ALL`); `rollOffer` draws from it in `RELIC_DEFS` order.
  Saves from before have no pool and offer every relic, as they did.
  Challenge runs (and a retry of one) use every relic; normal runs and
  retries use your unlocks.
- Save code v3: one bit for an open pool. An own-pool code (and every
  v1/v2 code) takes the loading device's unlocks. v2 codes still read
  (test with a real v2 code).
- UI: Unlocks screen (`ui/unlocks.js`): scrap bank, sections, two-press
  buy (Buy, then Confirm; Esc cancels), Owned/In use/Use for palettes,
  "🔒 cost · need n more" for locked items (words and marks, not color).
  Title row "Unlocks" with the bank and "n ready to unlock". Spirit
  select shows locked spirits (dashed, lock and cost); picking one opens
  the shop, whose Back returns to spirit select. Run summary gets a "Now
  affordable" row and an Unlocks button when banking made something
  affordable. Settings > Palette offers owned palettes only, with "More
  palettes in Unlocks."; an unowned saved palette shows the default.
- Dev: `?unlocks=all` owns everything for the session (a dev-run param:
  nothing saved or banked).
- `RARITY_NAMES`/`GROUP_NAMES` moved to `core/relics.js` (offers and the
  shop share them).
- 12 new tests (`tests/unlocks.test.js`; 359 total): starters, costs, every item
  priced, buying, grants, newly affordable, meta forward compatibility,
  run pools and old saves, save code v3 and a real v2 code, palette
  tokens and contrast. Checked in headless Chromium (390x844, 844x390):
  title → Unlocks → buy Frog (two presses) → buy and use Blueprint → Esc
  → spirit select (Turtle locked → shop → Back) → a Frog run saved with
  the starter pool. Floors in Kraft and Blueprint read clearly. No
  console errors, no sideways scroll.

### PR 29: Phase 7a paper scraps
- Rates settled with the user (OPEN-QUESTIONS "Paper scraps", docs/03):
  5 per floor cleared, 2 per fold kill, 25 for the Crane; lost runs keep
  theirs; abandoned runs earn none; dev-param runs never bank. Shop costs
  (7b) settled too. Phase 7 split into 7a-7e above.
- `core/turn.js`: `FloorState.foldKills`, enemies (not the player, not
  the boss) that fell or died from the player's own fold; undo takes it
  back. `core/run.js`: `run.foldKills` summed by `finishFloor` (won or
  lost; older saves read as 0).
- `core/scraps.js`: pure `runScraps(run)` → `{ lines, total }`
  (`SCRAP_RATES`); a relic `scraps` hook for Lucky Scrap later.
- `core/meta.js` (`{ v, scraps, earned, runs }`, `parseMeta`,
  `bankScraps`) and `ui/metaStore.js` (`foldwork.meta`, guarded, memory
  fallback). `ctx.meta`; `endRun` banks a won or lost run once and sets
  `ctx.lastScraps`.
- Summary: a "Paper scraps" row (breakdown, then "Total: +n (bank
  saved)"); `runSummary(run, scraps)`.
- Save code v2 carries fold kills (6 bits, cap 63); v1 codes still read
  (0 kills). Codes are one character longer.
- Telemetry: `run.end.foldKills`, `run.end.scraps` (docs/07).
- 11 new tests (`tests/scraps.test.js`; 347 total). Checked in headless Chromium
  (390x844): a saved run continued and lost by walking into a void → the
  summary shows the breakdown and `foldwork.meta` grows. No console
  errors.

### PR 28: Phase 6c run summary
- Settled with the user (OPEN-QUESTIONS "Run summary").
- `core/summary.js`: pure `runSummary(run)` → `{outcome, title, text,
  rows}` for a won or lost run: "The Crane falls" (boss floor), "Run
  complete" (a shorter run), "Torn" (fell / out of HP on floor n, with a
  line when it was the Crane's floor). Rows: spirit, floors cleared, HP,
  relics (a list), seed.
- The last floor's end panel is now short (title, line, "Run summary")
  and leads to the new `summary` screen (`summaryScreen`): the rows as a
  `dl`, New run, Retry this seed, Challenge a friend (the pause menu's
  sheet, shown in place; Esc/Back returns), Menu. Esc is Menu.
- `ctx.lastRun`: `endRun` keeps a won or lost run for the summary.
  Retry this seed opens spirit select with `{ retry: seed }` (a "Same
  seed" note; Back returns to the summary); `startRun({ retry })`.
- Telemetry: `run.start.retry`; `share` also from the summary (docs/07).
- 3 new tests (`tests/summary.test.js`; 336 total). Checked in headless
  Chromium (phone 390x844 and 844x390) on a seeded loss: end panel →
  summary → Challenge a friend → Esc back → Retry this seed → spirit
  select → Back to the summary → Esc to the title. Landscape scrolls. No
  console errors.

### PR 27: Phase 6b Great Crane phases 2-3
- Settled with the user (OPEN-QUESTIONS "Great Crane phases 2-3"). Def
  `boss.spawn: { phase: 2, kind: 'mite', cap: 2 }` and `boss.double: 3`.
- `core/boss.js`: mark codes hold several creases (`marksCode`,
  `markFolds`: 'h6a+v2b'); `chooseCreases` (the second on the board the
  first leaves, `needMoves`), `creaseCount`, `spawnsNow`,
  `enteredSpawnPhase`, `minionSpot`, `minionCount`. `bossMarks` entries
  carry `n` / `of`. Plans are `{ type: 'mark' | 'crease', folds }`.
- `core/turn.js`: `bossCreases` folds them in order (the boss is found
  again after each fold, since applyFold copies the board), one swat
  damage per beat (`resolveFold` `hurt`, returns whether it swatted),
  `bossSpawn` (per fold, and on phase entry from `bossDrop`). Spawns made
  during the player's action wait a turn (`s.fresh`). Fix: an enemy
  pinned or dropped earlier in the enemy phase doesn't act (a boss fold
  dropping a Mite crashed it). Event `mark` carries `n`.
  `LOGIC_VERSION` 4.
- `f9-crane`: 7 charges, new stored line (10 turns, 7 folds, wins at 1
  HP); beam search with 6 found none.
- Telegraph: the second crease is previewed on the board the first
  leaves; numbered badges 1/2 when two are marked. Hints
  `crane-minions` (first spawn), `crane-double` (hint `match` field: the
  second mark event).
- 10 new tests (`tests/bossPhases.test.js`; 333 total). Checked in
  headless Chromium (phone 390x844, desktop 1280x800) from a seeded save
  mid-line: phase 2 single mark, phase 3 double mark with badges, Mites
  on the board. No console errors.

### PR 26: Playtest P6 save code, Challenge-a-friend link
- `core/saveCode.js`: `encodeSaveCode(run)` / `decodeSaveCode(text)`. A
  bit-packed run at the start of its floor (layout in the file header),
  Crockford base32 in groups of four after `FW-`, CRC-10 check, version
  nibble. Spirits and relics are stored by their place in `CODE_SPIRITS`
  / `CODE_RELICS` (append only; a test checks every def is listed). A
  waiting offer is one bit: `rollOffer` gives it back from the seed.
  Reading forgives case, spaces, dashes, O/I/L and a missing prefix;
  refusals carry a reason (`empty`, `format`, `check`, `version`,
  `data`). Only runs on a plain number seed have a code (`isCodeSeed`).
- Settings > Data > **Save code** (action row): a screen from the title
  (`savecode` route: copy the code, load one; loading over a saved run
  asks), a sheet from the pause menu's Settings (copy only).
  `ctx.loadRun` ends the run in progress as abandoned, saves the loaded
  one under a new run id and goes to its floor or offer.
- **Challenge a friend** (pause menu, runs on a code seed): a sheet with
  the link (`?challenge=<seed>`, `ui/share.js` `challengeUrl`) in a box
  and Share link (share sheet, else copy). Opening the link puts a "You've
  been challenged" card first on the title; Accept (asks over a saved
  run) goes to spirit select, which starts the run on that seed; Accept
  or Not now drops it from the address bar (`ctx.clearChallenge`).
  `challenge` is not a dev param, so these runs save.
- Telemetry: `run.load` (new), `run.start.challenge`, `share.what`,
  `session.start.entry.challenge` (docs/07).
- 11 new tests (323 total). Checked in headless Chromium (phone
  portrait): pause → Challenge a friend → link copied; Save code in a
  run; title Settings: a bad code's message, then the copied code
  (lowercase) loads after the confirm; a challenge link in a fresh
  browser shows the card, and the run it starts has the sender's seed.
  No console errors.

### PR 25: Playtest P5 Lockjaw bite warning, HP economy
- Lockjaw (def flag `warn`, instance `jaws`): you come next to it and it
  opens its jaws instead of biting (event `jaws`, `open: true`); still
  next to it in the next enemy phase, it bites, and keeps biting while
  you stay. Not next to it, the jaws shut (`open: false`); pinned, they
  shut too. A fight now costs one bite (was two). Solver `creatureKey`
  includes `jaws`. `LOGIC_VERSION` 3 (old floor saves restart, as
  designed).
- Render: open-mouth pose (Shape `poses.open`, `partsFor`) plus a "!"
  tag in the top-left corner (`drawWarn`); playback clip `jaws` (a short
  pulse in the new pose).
- Hint `lockjaw-guard` and the F6/F8 tips rewritten: jaws open as a
  warning, keep moving, or drop it into a void.
- HP: rest heals 2 (`REST_HEAL`); a floor won with HP not below its
  start heals `CLEAN_HEAL` 1, capped at max, before the relics'
  `cleared` hooks. `run.clean` says so on the floor-cleared panel and
  the offer screen ("No damage taken: +1 HP."). docs/03 updated.
- Re-proved every floor: all template proofs (needs, no-damage lines,
  the boss's stored line) pass unchanged.
- Dev map `?map=jaws` (a Lockjaw guarding the lock's key).
- 4 new tests, 3 updated (312 total). Checked in headless Chromium
  (phone portrait, `?map=jaws`): step next to it, jaws open with "!",
  step diagonal, jaws shut, no damage. No console errors.

### PR 24: Playtest P4b fold history list, peek and rewind
- Pause menu row "Fold history" (between How to Play and Settings) opens
  a full-screen sheet: the folds still in effect, numbered like the
  crease tags (number in a square tag + a text description from
  `core/foldHistory.js` `foldText`, e.g. "Top 2 rows folded down"),
  rows 56px+ tall. With none, a "No folds yet" note.
- Tap a row to peek (`hud.showPeek`): the board just before that fold,
  the fold preview drawn on it (dashed outline on the paper it moved,
  landing badges, crease and arrow), earlier crease marks, and the
  meters as they were then. Title and buttons cover only the HUD (status
  bar + action bar in portrait, the side panel in landscape), so the
  board stays in view; the hint card hides under it.
- "Rewind to here": `core/foldHistory.js` `rewindTo(start, log, at)`
  replays the first `at` actions from the floor's start (null if out of
  range or no longer replayable). The saved log is cut; telemetry logs
  `x<n>` (`core/replay.js` replays it: keep the first n accepted
  actions), a `floor.rewind` event and a `rewinds` count. Free, keeps
  the Hint count, not a restart (user's choice).
- Back / Esc / phone Back: peek → list → pause menu. Opening the list
  finishes any running playback first, so its last frame can't replace
  the peek.
- Phone landscape: panels over the board (pause menu now 7 rows) lay
  buttons out in two columns and scroll instead of clipping.
- 4 new tests (308 total). Checked in headless Chromium, phone portrait
  and landscape, on the open 5x5 dev board: empty note, two folds
  listed, peek, phone Back to the list, rewind leaves fold 1 only. No
  console errors.

### PR 23: Playtest P4a crease marks and tap-to-confirm folds
- `core/foldHistory.js` `foldsInEffect(log)`: the player's folds still in
  effect, from the floor's action log (a fold pushes, an undo pops):
  `{ fold, n, at }`. P4b's strip and rewind build on it.
- Crease marks: `render/preview.js` `buildCreaseMarks` (line + slot per
  fold, rebuilt only when the log grows) and the renderer pass
  `drawCreaseMarks` (thin ink line, numbered square tag near the line's
  start, side by side when folds share a line; hidden mid-animation).
  Square tags so they don't read as the preview's round height badges.
- Tap to confirm folds (Settings, Gameplay, off by default): a released
  drag on a valid crease is held (`input.js` pending state) with its
  preview up; the HUD shows Cancel and a Fold button (in Hint's place).
  Fold or Enter plays it; Cancel, Esc, phone Back or a tap on the board
  drops it. F on a held fold hands it to keyboard fold mode. Invalid
  drags are refused at once, as before. Any action dispatched drops a
  held fold.
- 2 new tests (304 total). Checked in headless Chromium (phone
  portrait, open 5x5 dev board): marks 1-3 appear and undo removes the
  latest; hold, Fold button, Enter, tap/Esc/Back drop. No console errors.

### PR 22: Playtest P3 follow-up, phone Back button
- `ui/backButton.js`: the browser / phone Back button acts as the in-game
  Back. Off the title screen one guard history entry is pushed; Back pops
  it, an Esc keydown goes to the open dialog (or focus), and the guard is
  pushed again. Every Back button already answers Esc, so no screen
  changed. On the floor: Back opens the pause menu, Back again resumes;
  from a sheet (Settings, How to Play) it returns to the pause menu. On
  the title screen the guard is dropped, so Back leaves the page as usual.
- Checked in headless Chromium (menus, spirit pick, floor, pause sheets,
  Quit to Title then Back leaves). 302 tests pass.

### PR 21: Playtest P3 menus (title, Settings, pause menu, share fix)
- Title: `TITLE_ROWS` (`ui/screens.js`, `{ id, label, show, note, go }`):
  Continue Run (with a save; its summary under it), New Run, How to
  Play, Settings. The first row shown is primary. Corner icons (44px,
  aria-label, line art via `svgIcon` in `ui/dom.js`): Back to Projects
  (a link to `PROJECTS_URL`) and Share.
- Share: `shareData(url)` is `{ title, url }` only (no text, so Android
  shows a link share, not "Sharing text"). Copied: a "Link copied" toast
  under the icon; neither works: the link box shows there instead.
  Favicon: an inline SVG data URI in `index.html` (a sheet with a folded
  corner and a dashed crease). Still to check on the user's Android phone.
- Settings (`settingsScreen`, `settingsPanel`): built from
  `SETTINGS_GROUPS` (`ui/settings.js`). A row is a choice (`key`, cycles
  through `choicesFor(key)`) or an action (`action`), with an optional
  `show(ctx)` and `note`; empty groups hide. Display: Palette, Text size
  (new, Normal / Large: `--text-scale` on every font size), Animation,
  Reduced motion, Left-handed layout (new: landscape side panel on the
  left, `data-left-handed` + `renderer.setLeftHanded`). Gameplay: Show
  tutorial hints again (moved off How to Play). Data: Share play data
  (only when offered). About: version, credits.
- Settings fields `palette`, `textSize`, `hand`. The palette is saved
  now (it reset every visit); `?palette=` still overrides for a session.
  `applySettings` in main.js applies them all. Fixed: a saved "Share
  play data: Off" was ignored on load.
- Pause menu (HUD Menu, or Esc once a fold preview has cancelled):
  Resume, Restart Floor, How to Play, Settings, Abandon Run (run floors;
  asks first, ends the run and clears the save), Save & Quit to Title
  ("Quit to Title" on unsaved floors). Board input is off while it is
  open. How to Play and Settings open over the board (`hud.showSheet`),
  so the floor isn't torn down; Back returns to the pause menu. Restart
  moved off the HUD bar (R still works): Undo, Wait, Hint, Menu.
- 4 new tests (302 total). Checked in headless Chromium: phone portrait
  (title rows, Settings changes saved and applied, Esc back, pause menu,
  Settings over the board and back, Esc resume, Abandon Run clears the
  save, Esc order with a keyboard fold preview, dev floor menu) and
  phone landscape (left-handed panel, Save & Quit, Continue). No console
  errors.

### PR 20: Playtest P2 Restart Floor and Hint button; menu plan
- Planned the user's menu redesign as P3 (OPEN-QUESTIONS "Menu
  redesign"); old P3-P5 are now P4-P6. Back to Projects goes to
  `https://avatar-coco-love.github.io/`; feedback waits for telemetry.
- Every template has a `tip` (the boss too); `generateFloor` info carries
  `tip` and `search` (false for stored-line floors: the boss).
- `core/hintLine.js` (pure): `findLine` (clean line first via the new
  solver option `noDamage`, then any; else `stuck` or `unknown` when
  capped), `lineKeys` / `nextStep` walk a known line without a new
  search, including after undoing back onto it.
- `ui/hintWorker.js` (module worker) + `ui/hintSearch.js`: one search at
  a time, a new one stops the old worker; main-thread fallback where
  module workers fail.
- Floor screen: Hint (H) shows the tip, then "Next step" (marked on the
  board: dashed crease plus a drag arrow, a move arrow, or a dashed ring
  for wait), or "This floor can't be won from here" with Undo / Restart
  floor. Cleared by the next action. Restart (R) asks, then remounts the
  floor fresh (floor-start HP and charges, empty log). HUD bar: Undo,
  Wait, Hint, Restart, Menu; short landscape screens use two columns and
  a scrolling hint card.
- Hint count per floor: in the save (`floor.hints`), kept through
  Restart, added to `run.hints[floor]` when the floor ends (6c summary).
  Telemetry `hint.ask` {level, count, turn}; `floor.end` outcome
  `restart` (replay-check treats it like `left`).
- Worst step search from a floor's start (node, desktop): 2.5 s on F7,
  under 1 s elsewhere; the search starts when the tip shows.
- 7 new tests (298 total). Checked in headless Chromium: phone portrait
  (tip, step arrow, restart dialog, Esc, restart), desktop F7 step via
  keyboard, landscape boss (tip only), a 0-charge F1 ("can't be won").
  No console errors.

### PR 19: Playtest P1 save and continue, Share button
- Playtest feedback round 1 (OPEN-QUESTIONS "Playtest round 1"): the
  user's plan is P1 to P5 in the checklist, before Phase 6b.
- `core/save.js` (pure): `Save = { v, logic, at, runId, run, floor }`,
  where `floor` is `{ floor, templateId, variant, actions }`: how the
  floor was built plus its accepted action codes, not a board. Small at
  any floor length. `parseSave` rejects other save/run versions and
  finished runs. `resumeFloor` replays the log when the floor still
  matches (same floor, template, variant, `LOGIC_VERSION`) and it leaves
  the floor in play; otherwise the floor starts over (the run is kept,
  notice "This floor changed in an update").
- `ui/saveStore.js`: one save under `foldwork.run` (docs/05), every access
  guarded; blocked storage keeps it in memory for the session.
- Saved after every accepted action, at floor start, and between floors
  (run with its relic offer). A finished floor is settled into the run
  the moment the action lands (`persist` in the floor screen), so closing
  the tab mid-animation can't undo a defeat. Run over: save cleared.
- Menu mid-floor or on the relic offer keeps the run. Title: **Continue
  Run** (with "Floor 4 of 9 · Fox · 2/3 HP · 1 relic") goes back to the
  floor (replayed) or the offer. **New Run** with a save asks first
  ("Keep my run" / "Start new run"); the old run ends only when a spirit
  is picked, so Back from spirit select keeps it.
- Runs started with dev URL params (`DEV_RUN_PARAMS` in main.js) never
  save or clear the save.
- `ui/share.js`: **Share Foldwork** on the title opens the share sheet
  (`navigator.share`), else copies the link ("Link copied!"), else shows
  it in a box. The link is index.html's `og:url`.
- Title menu scrolls on short screens (phone landscape).
- Telemetry (docs/07): `run.resume`, `share`; floor.end outcome `left`;
  `resumedFrom` on floor.start/end, which `tools/replay-check.js`
  replays first.
- 11 new tests (291 total). Checked in headless Chromium (phone): play,
  Menu, reload, Continue to the same board; win, Menu on the offer,
  Continue to the offer; New Run confirm, Keep, Back; defeat clears the
  save at once; Share copies the link; landscape title scrolls. No
  console errors.

### PR 18: Phase 6a (part 2) floor 9 arena, Crane on screen
- Rule change (user's choice, OPEN-QUESTIONS "Great Crane bumps"): the
  draft arena was winnable with no folds, even at 1 HP. Now a bump only
  startles the Crane (def `boss.bump: 0`, `startle` in turn.js); only void
  drops hurt it. Also: a fold that wins the floor stops resolving (no
  "won" floor with the player dropped). `LOGIC_VERSION` 2.
- `f9-crane` template (7x7, 6 charges, `needs: ['fold']`, no exit) with
  a stored `line` field: `checkFloor` replays it instead of solving
  (`replayLine`). Tests: line wins at 1 HP, a broken line fails, no-fold
  search can't win. Run and Frog tests use the line for that floor.
- `BOSS_FLOOR` (9): `runLength()` runs to it, so runs end on the boss;
  `runPanel` has a boss win panel (6c does the full summary).
- Telegraph: `bossMarks`, `bossIds` (boss.js), `buildTelegraph` and
  `bossForecast` (preview.js); renderer pass `drawTelegraph` (dashed
  line + chevron, hatched landing cells, "!" on a covered player, grey if
  it would fizzle; faded under the player's own preview). The fold status
  adds what the Crane's fold will then do (swat / fizzle / miss / pinned /
  dropped). Hints `crane-telegraph`, `crane-swat`.
- Checked in headless Chromium, phone (390x844) and desktop (1280x800).

### PR 17: Phase 6a (part 1) Great Crane core rules
- Settled with the user (OPEN-QUESTIONS "Great Crane core rules"). The
  first draft (always ride its own half, perch on phase loss) was trivial
  in the solver: its first fold collapsed the arena. The user took the
  fix: strip creases and flee after every hit.
- `core/boss.js` (pure): `chooseCrease` (aimed strip crease), `planCrane`
  (ai `crane`: plan `mark` or `crease`), `markCode` / `markFold` (the
  mark is a primitive string on the creature, e.g. `h3a`), `phaseOf`,
  `fleeSpot`, `isBoss`.
- `core/creatures.js`: `crane` (6 HP, `fixed`, def flag `boss: { phases,
  drop }`). Map symbol `G`. Solver `stateKey` includes `mark`.
- `core/turn.js`: enemy phase applies `mark` (event `mark`) and `crease`
  (`bossFold`: fizzle when invalid, else the fold with `by`, then
  `resolveFold(..., { swat })`). `swatPlayer`, `flee` (event `flee`),
  `bossDrop` (a boss `fall` deals `boss.drop`); a boss death wins the
  floor (`victory` cause `boss`). A pinned boss loses its mark.
- Render: Crane shape (large origami crane), `flee` clip (high arc),
  `swat` reuses the move clip; HUD notes for swat, fizzle and flee. The
  Crane isn't on any floor yet.
- 10 new tests in `tests/boss.test.js`.

### PR 16: Share image (link preview)
- `share.png` (1200x630) + og/twitter meta tags in `index.html`, so a
  shared link shows a card. It's the one raster file in the repo: og:image
  can't be drawn at runtime. The game never loads it (rule 1 still holds
  for play). It's drawn in code by `tools/share-image.html` from the
  game's palette and creature shapes; `node tools/share-image.js`
  (Playwright, dev server running) regenerates it.
- Foldwork card added to the projects page (avatar-coco-love.github.io).

### PR 15: Phase 5d Floors 5 and 8
- New need `pin` (`NEEDS` in floors.js): with no hit to spare (HP 1) and
  no fold that pins, strands or void-drops an enemy, the floor can't be
  won. That's how F5 proves "pinning and stranding as the intended
  solution". Solver option `noPins` skips such folds; `isPinEvent`
  (solver.js) is the shared test.
- Templates (designed with a throwaway random-layout search that used the
  solver as the judge; not committed):
  - `f5-sweep` (6x6, 2 charges): one fold of row 4 onto row 5 pins the
    Wasp watching the bottom row and strands the Creaseling; then bridge.
  - `f5-press` (6x6, 3 charges): Mite, Creaseling, Wasp and Brute; one
    fold pins both row-mates, and the doubled paper you ride stands taller
    than the Wasp, so it can't see you.
  - `f8-crossing` (7x7, 2 charges, fold + key + plate): F4's thick exit
    row (`E L a 1`) across the void; Mite, Wasp, Creaseling. The shortest
    line takes two hits; the clean one is 20 turns.
  - `f8-jaws` (same exit row): two Lockjaws, a Creaseling and a loose key;
    pin the near Lockjaw under the fold that becomes your bridge.
  Every variant is proven solvable, needing what it lists, with a
  no-damage line. `runLength()` is now 8: a full run is F1–F8 (rest after
  F4 and F7).
- Hints `fold-enemies` (F5/F8 start) and `strand` (on a strand event).
- Fixed a 5c regression: `drawRest` (the Brute's "z") was deleted, so any
  floor with a resting Brute threw while drawing. A new test paints every
  creature kind with its markers on a stub canvas.
- The Frog proof in `spirits.test.js` now searches straight folds at the
  Frog's HP (a subset of its moves) except on floor 1: diagonal search on
  7x7 floors ran past 40000 states.
- 6 new tests (265 total). Suite ~90 s here (baseline before this PR
  ~67 s on the same container; PR 14 noted ~53 s elsewhere). Most of the
  increase is `f8-jaws` (~10 s) and `f8-crossing` (~6 s). Verified in
  headless Chromium: phone and desktop F5/F8 in Paper and Night Ink,
  mouse-drag fold on `f5-sweep` (pin preview, Wasp pinned, Pinned hint).
  No console errors.

### PR 14: Phase 5c Lockjaw, Spore Bloom, F6/F7 templates
- Settled with the user first (OPEN-QUESTIONS): `runLength()` stops at
  the first floor without a template (still 4: F5 is missing; dev
  `?floor=6` / `7` plays them outside the run); a Lockjaw that falls
  drops its key on the nearest free footing; a Bloom with no walkable
  path to the player (or pinned) doesn't count down; spawns go to the
  free neighbour closest to the player, ties in DIRS order.
- `core/creatures.js`: `lockjaw` (2 HP, ai `guard`, `fixed`, new def flag
  `carry: 'key'` → instance `item`) and `bloom` (2 HP, ai `spore`,
  `fixed`, new def flag `spawn: { kind: 'mite', every: 3 }` → instance
  counter `sprout`). Map symbols `J`, `S`.
- `core/enemies.js`: `guard` AI (bump an orthogonal neighbour), `spore`
  AI with `spawnSpot(board, from, field)` (pure) and `pendingSpawns`
  (the cells Blooms fill this turn; the renderer marks them).
- `core/turn.js`: the enemy phase ticks `sprout` (paused while stranded)
  and applies `spawn` plans (event `spawn`; spawns are named
  `${bloomId}-t${turn}` and act from the next turn). Carriers drop their
  item on death or fall (`dropItem`, `nearestFreeFooting`; event `drop`
  with `from`, `at`). A fold that stacks a carried key and a lock opens it
  (`holdsKey` / `spendKey` in environment.js). `createFloorState` enemies
  take `item` (null strips a carried key; `NEEDS.key` uses it).
- Solver: `stateKey` now keys creatures by kind (ids don't change what
  happens next, and spawn ids hold the turn), includes `item` and
  `sprout`, and is built as one short string. The search skips a state
  reached again with no more player HP (dominance), and `act()` rejects
  unplayable folds before copying the state (`ACTIONS.fold.check`).
- Templates (7x7): `f6-drop` (fold the void row up onto the Lockjaw; its
  key pops out), `f6-twin` (two locks, two Lockjaws, one bridging fold
  drops both; 14 turns), `f7-pocket` (start beside a Bloom; the quick
  bridge takes a bite, a row-6-onto-row-5 fold first then a second fold
  gets you clear; `needs` only `fold`, see OPEN-QUESTIONS). Every
  variant has a no-damage line; that check now lives in the template
  proof test and skips the extra search when the shortest line took no
  hit.
- Hints `lockjaw-guard`, `bloom-spawn`. Render: Lockjaw (jaw with
  teeth) and Spore Bloom (paper flower in a cup) shapes, a carried-key
  badge at the creature's feet, a countdown ring on the Bloom (solid at 1),
  pass `drawSpawnMarks` (dashed ring plus cross where the next Mite
  sprouts), clips `spawn` (pops out of the Bloom) and `drop` (the key
  hops out).
- 12 new tests in `tests/guards.test.js` (259 total). Suite time ~53 s
  (was ~31 s): the F6/F7 proofs. Verified in headless Chromium: desktop
  F6 drop fold by mouse drag (drop arrow in the preview, key on the
  nearest tile after), phone portrait F7 in Paper and Night Ink
  (countdown, spawn ring, hint card). No console errors.

### PR 13: Phase 5b Creaseling, F4 templates
- Decided with the user (OPEN-QUESTIONS): after the player folds, the
  Creaseling slides **instead of** stepping, in its enemy-phase slot, up
  to 3 tiles in its own lane **parallel to the crease** (diagonals too),
  toward the player. It stops before anything that isn't free footing,
  any creature and the player's cell, and **never hits**. Level with the
  player, or blocked at once, it steps like a Mite. The fold preview shows
  each slide. Also logged: stranded still slides, pinned doesn't, riding
  the fold slides from where it lands.
- `core/creatures.js`: `creaseling` (2 HP, ai `creep`, new def flag
  `slide: 3`). Map symbol `C`.
- `core/enemies.js`: `slidePath(board, from, fold, target, max)` (pure;
  the lane comes from the crease's `AXES` normal, so a new axis needs no
  change here) and the `creep` AI (plan `slide` with `path`, else
  `planChase`). Plan ctx gains `fold`.
- `core/turn.js`: `TURN_PHASES` get a third argument `{ action }` (the
  player's action this turn); the enemy phase passes the fold to the AI
  and applies `slide` plans (event `slide` with `from`, `to`, `path`).
- Templates (6x6, 2 charges, needs fold + key + plate): `f4-relay`
  (thick exit row `E L a 1`: key across the void, hold the plate, slip
  through the gate, unlock; 9–10 turns, 1–2 folds) and `f4-gatehouse`
  (`E a 1 L`: the plate is behind the lock, so key first; 18–20 turns).
  Each has a no-damage line on every variant. The solver found two
  cheeses while designing (thick exit cells folded onto emptied cells, or
  a mirrored E/L pair); both layouts keep the exit on the player's side
  with 2 charges. `runLength()` is now 4, so F4 ends the run (no offer,
  so no rest yet).
- Hint `creaseling-slide`. Render: Creaseling shape (pleated zigzag body,
  ink crease, folded tip head; medium), `slide` clip (a flat glide, 240
  ms), preview pass `drawSlides` (dashed arrow plus a dashed ring at the
  landing cell, at the post-fold stack height). `slidePreview(state,
  fold)` (render/preview.js) plays the real turn with `act()` and keeps
  the slide events, so the preview is exact; `foldPreview` in screens.js
  attaches it as `pv.slides`.
- 13 new tests (248 total). Suite time is now ~31 s (was ~17 s): most
  of it is the F4 proofs and their no-damage checks. Verified in headless
  Chromium: desktop F4 gatehouse (keyboard crease, slide arrow, hint card),
  phone portrait Night Ink F4 relay (the Creaseling rides a fold then
  slides; a pinning fold shows no arrow). No console errors.

### PR 12: Phase 5a Paper Wasp, Card Brute, Wax Coat
- Decided (OPEN-QUESTIONS): the Brute is **Heavy**. A fold can't land on
  its cell (refused, no turn or charge) unless the landing stack's top is
  a hole, which drops it. Also logged: Brute pace, Wasp line of fire,
  Wax Coat order, mixed-kind template variants. docs/02 and docs/03
  updated to match.
- `core/creatures.js`: `wasp` (1 HP, ai `sting`, `range` 4, `fixed`) and
  `brute` (3 HP, ai `chase`, `pace` 2, `heavy`). New def flags: `pace`
  (instances count down `rest`; starts at pace - 1, so a Brute rests
  first), `heavy`, `range`, `fixed` (never stranded). `isHeavy`.
- `core/fold.js`: `validateFold` adds `{ code: 'heavy', col, row, kind }`,
  so the preview, `act()` and the solver all refuse it.
  `coverEffect` returns `'heavy'` there (no pin cue).
- `core/enemies.js`: `sightLanes(board, from, range)` (pure, shared with
  the renderer) and the `sting` AI (plan `shoot`). `enemiesInReach` skips
  fixed enemies.
- `core/turn.js`: the enemy phase handles `pace` / `rest` and `shoot`
  (event `shoot`, then damage through `damageAt`). New rule `waxCoat`:
  a sting on the player emits `block` with `by: 'wax'` before guard or
  ward. The solver's `stateKey` includes `rest`.
- Relic Wax Coat (defense, common; 15 relics). Map symbols `W` and `B`.
- Templates: `f2-wasp` (the F2 plate shell with a Wasp on 3 anchors:
  shortest line 6 turns with 1 sting; a 2-fold line takes none) and
  `f3-brute` (the one-fold bridge would land on the Brute, so it takes
  two folds; 9 turns). Tests prove every variant has a no-damage line.
  Variants with several enemy groups now split anchors per group
  (`anchorAssignments`); rolls are listed per group, ascending.
- Hints `wasp-sting`, `brute-heavy`. HUD: "Too heavy: a Card Brute can't
  be pinned", Wax Coat note.
- Render: Wasp (swept wings, striped stinger) and Brute (boxy golem, full
  height) shapes; a "z" on a resting creature; `drawSightLanes` pass
  (dashed lane plus end bar, cached per board); `CELL.HEAVY` preview
  (cross plus "!" badge); `shoot` clip (a dart flies to the target).
- 16 new tests (235 total, ~17 s). Verified in headless Chromium: phone
  portrait F2 Wasp with lanes and hint card, desktop F3 Brute with the
  rest marker and the Heavy preview refusal. No console errors.

### PR 11: Phase 4c spirits, spirit select, diagonal creases
- `core/spirits.js`: `SPIRIT_DEFS` (Fox 3 HP +1 charge per floor, Frog 2 HP
  diagonal creases, Turtle 4 HP undo 2 folds). Same hook points as relics
  (`gain`, `setup`, `rules`) plus `hp` and `covers` (relics the perk
  already gives; `rollOffer` leaves them out). `createRun({ spirit })`
  takes its HP; `floorSetupFor` runs the spirit's hooks before the
  relics'. `spirit: null` (dev runs, tests) keeps 3 HP and no perk.
- Diagonal creases (`core/fold.js`): `AXES.d` (col - row = k, "\\") and
  `AXES.a` (col + row = k, `/`), through cell centres; cells on the line
  are the hinge. AXES entries gained `normal`, `offset` and `diagonal`, so
  input and rendering work for any axis; `isDiagonal`, `axesFor`. Gated by
  `DEFAULT_RULES.diagonal`: `foldCheck` refuses with `no-diagonal`, the
  solver only tries diagonals when the floor allows them. Replay codes
  `fd4b`, `fa3a`. New relic Diagonal Crease (uncommon; 14 relics).
- Input: a drag within 22.5° of 45° gives a diagonal crease when unlocked
  (`creaseFromDrag(…, { diagonal })`, same bisector + snap model).
  Keyboard: R turns the crease v → h → d → a, arrows push it along its
  normal. `createFoldInput({ foldOptions })`.
- Rendering: `creaseSegment` (preview.js, pure) clips any crease to the
  board; preview and fold anim carry it as `line`. `drawCrease` and
  `drawFoldAnim` now squash along the crease normal with one affine
  transform, so diagonal folds animate like the others.
- Spirit select screen (`spiritScreen`, route `spirit`): New Run → pick
  (cards with HP written out + hearts, perk, number keys 1–3, Esc/Back)
  → floor 1. The HUD tray shows the spirit chip first. Dev `?spirit=`.
- Telemetry: `spirit.pick`; floor `loadout` gains `spirit` (replays rebuild
  the perk). Collection still off.
- 14 new tests (219 total). Verified in headless Chromium: desktop New Run
  → Frog by key, keyboard R through both diagonals, mouse diagonal drag
  preview, mid-fold frame and landing bridging the void, undo; phone
  portrait spirit select tap → Turtle (4 hearts, tray chip). No console
  errors.

### PR 10: Phase 4b relic offers, defense + utility relics
- `core/run.js`: `rollOffer(run, floor)` (seeded `fork(seed,
  'offers-<n>')`, `RARITY_WEIGHTS` common 6 / uncommon 3 / rare 1, no
  owned relics, no repeats, `rest` after floors 4 and 7), `takeOffer(run,
  choice)` (relic id, `'rest'` heals 1, null only when nothing is offered;
  anything else is refused). `finishFloor` runs `cleared` hooks and sets
  `run.offer` on every win but the last. Run also carries `landings`
  (Soft Landing). `RUN_VERSION` 2.
- `core/relics.js`: new hooks `cleared(run)` and `offer({count})`. 9 new
  relics, 13 in all: Paper Heart, Laminate, Soft Landing, Folded Shield,
  Mender (defense); Master Key, Paper Cut, Heavy Stamp, Origami Luck
  (utility). Rarities provisional (OPEN-QUESTIONS).
- `core/turn.js`: `DEFAULT_RULES` gains `wards`, `foldGuard`, `freeLocks`,
  `stackBump`, `plateHold`. `FloorState.uses` holds limited effects
  (`wards`, `freeLocks`, `landings`, `guard`); undo restores it. Hits on
  the player go through `blockHit` (guard, then ward; `block` event).
  `stepCreature` catches a player's fall with a landing (`catch` event,
  1 unblockable damage) and returns false when the player stayed put.
  Master Key unlocks emit `unlock` with `by: 'master-key'`.
- `core/environment.js`: `tickPlates(board, turns)` after `syncGates`;
  a plate's `layer.hold` keeps it pressed (Heavy Stamp). The solver's
  `stateKey` includes `uses` and plate holds.
- Offer screen (`offerScreen`, route `offer`): replaces the "Next floor"
  panel. One card per relic (glyph, name, rarity and group written out,
  text; rarity also in the border style: solid / double / accent ring),
  dashed Rest card, number keys 1–4, 44px+ targets, Menu abandons the run.
  Dev: `?screen=offer&cleared=4` (rest shows on 4 and 7).
- HUD notes for block, catch and Master Key; `catch` plays a lunge clip.
- Telemetry: `relic.offer` / `relic.pick` (docs/07); floor `loadout` gains
  `landings`. Collection still off.
- 17 new tests (205 total). Verified in headless Chromium: desktop run
  F1→F3 by keyboard with offers picked by number key (cards match the
  seeded roll, tray grows, Run complete), phone portrait Night Ink offer
  with Rest (tap → next floor), phone landscape High Contrast with Origami
  Luck (5 cards). No console errors.

### PR 9: Phase 4a run state, relic hooks, fold relics
- `core/run.js`: plain-data `RunState` (seed, floor, lastFloor, hp/maxHp,
  relics, cleared, status, cause). `createRun`, `addRelic`,
  `floorSetupFor(run, setup)`, `finishFloor(run, floorState)`, `runTag`.
  `runLength()` = templated floors, capped at 8 (3 until Phase 5).
- `core/relics.js`: `RELIC_DEFS` with hooks `gain(run)`, `setup(setup)`,
  `rules(rules)`; `applyRelics`, `rulesFor`. Fold relics: Extra Crease,
  Thick Paper, Recycled Crease, Spring Crease (provisional rarities).
- `core/turn.js`: `FloorState.rules` (`DEFAULT_RULES`: `undoDepth`,
  `foldRefund`) is the hook point relics write to. Undo can chain back
  `undoDepth` consecutive folds; `refund` event. `createFloorState` takes
  `hp` and `maxHp` separately (HP carries between floors).
- Floor screen: run floors use the run's relics + HP; win → next floor
  (HP shown), last floor → Run complete; defeat ends the run (no retry);
  Menu mid-floor ends it as abandoned. Dev floors keep Retry / Play again.
  HUD: `Floor n/N` and a relic tray (glyph chips, tooltip + aria label).
  Dev `?relics=id,id|all`; `?screen=floor&floor=n` starts the run there.
- Telemetry: **collection is off** (`TELEMETRY.collect: false`): nothing
  recorded, queued or stored, "Share play data" hidden; `?telemetry=console`
  and a localhost collector still work. Floor tag gains `loadout`;
  `run.start`/`run.end` carry the run tag (won / lost / abandoned).
  `tools/telemetry-sheets/Code.gs`: Google Sheets + Apps Script collector
  (setup in docs/07); `tools/sheet-to-ndjson.js` reads its CSV export and
  `replay-check` accepts `.csv` and replays with the loadout.
- Art alignment: size/alignment guide for creature art (bounds, centring,
  foot line, size classes) in docs/04, enforced by
  `tests/creatures.test.js`; player figure rescaled to the foot line; exit
  stairs, key and gate bars centred. Remaining items (stack lift into the
  row above, landscape board margins) are logged for the Phase 8 audit.
- 20 new tests (188 total). Verified in headless Chromium: phone run with
  all relics (tray, Floor 2/3, +1 charge), F3 and desktop courier art,
  run loss → Torn → New run with one run.end; no storage writes besides
  hints with telemetry off. No console errors.

### PR 8: Phase 3b solver, floor templates, hints, telemetry
- `core/solver.js`: BFS over `act()` (states are values), deduped by
  `stateKey` (board, keys, charges; not turn or undo). Returns the
  shortest line plus `explored` / `capped`. `noFolds` checks a floor needs
  folding. `cloneBoard` is now a hand copy instead of structuredClone
  (~6× faster; it was 80% of solver time). Layer fields must stay
  primitives, plus a flat `creature`.
- `core/replay.js`: compact action codes (`u d l r w z`, folds `fh3a`) and
  `replay()`. The basis for telemetry analysis now and saves in Phase 7.
- `core/maps.js`: `?` enemy anchors, `under` grids (layers beneath the
  visible row, so maps can start stacked), `MAP_TRANSFORMS` (id, flipH,
  flipV, rot180).
- `core/floors.js`: data templates (`rows`, `under`, `transforms`, `vary`,
  `enemies` on anchors, `charges`, `needs`, `hints`). F1 `f1-bridge`
  (bridge the void), F2 `f2-plate` (thick exit + gate: hold the plate), F3
  `f3-vault` (bridge, key, lock in a thick wall) and `f3-ferry` (fold the
  key across the void). `generateFloor(n, seed)` is seeded per floor.
  Validation: tests enumerate every variant (18 now) and prove each
  solvable and each `needs` essential (the "precomputed" route, so floor
  start is instant); `checkAtRuntime` templates solve + reroll + fall back.
  Par lines today: F1 2 turns, F2 6, F3 8 or 16–17, 1–2 folds.
- Mite tuning settled (no stat change; see OPEN-QUESTIONS). docs/03 also
  introduces the Paper Wasp (F2) and Card Brute (F3); they arrive with the
  Phase 5 roster, and their templates get added then.
- `core/hints.js` + `ui/hintStore.js`: 10 hints with triggers (`start`,
  `event:<type>` with `who`, `refuse:<reason>`), shown once per player as a
  non-blocking HUD card ("Got it"); newer triggers replace the card. New
  How to Play screen lists them all and can re-arm them.
- Floor screen: plays template floors (dev `?map=`, `?size=`, `?demo=1`
  still work; `?floor=` picks the floor). Win → Next floor; after F3 a
  Run complete panel. New Run picks a fresh seed (unless `?seed=`).
- Telemetry (`docs/07-telemetry.md`): fixed envelope + opaque `data`, so
  the backend never changes for new events. Persisted offline queue,
  batches, `sendBeacon` on page hide, error capture, input source per
  action. `floor.end` carries the full action log, so any later question
  is a replay (`tools/replay-check.js` verifies logs replay identically).
  `tools/telemetry-collector.js` is a zero-dependency reference backend.
  `src/config.js` holds the endpoint (empty: nothing is sent), versions.
  Title screen toggle "Share play data" (setting `telemetry`).
- 32 new tests (168 total; ~14 s, mostly the template proofs). Verified in
  headless Chromium: floors 1→3 won by keyboard on desktop via the solver
  lines, events landing in the local collector and all 6 logged floors
  replaying identically; phone portrait touch fold on F2 with hint cards;
  How to Play. No console errors.

### PR 7: Phase 3a keys, locks, plates, gates, exit
- Open questions settled (see `docs/OPEN-QUESTIONS.md`): void-drop reading
  confirmed; touch swipe-to-move dropped (docs/04 updated); diagonal crease
  rule set for Phase 4.
- `core/tiles.js`: new tiles `lock`, `door` (an unlocked lock), `plate`,
  `gate`, `gate-open`, `exit`, with data flags (`unlocksTo`, `plate`,
  `powered`/`unpowered`, `exit`). Keys are items (`ITEM`/`ITEM_DEFS`) on
  `layer.item`. Plates and gates carry `layer.link`.
- `core/environment.js` (pure): `pressedLinks`, `syncGates` (gates at any
  depth follow their link, can't close on a creature), `keyMeetsLock`,
  `unlockLayer`.
- `core/turn.js`: `FloorState.keys`. Move picks up keys, opens a lock with
  a key and steps in (no key: refused as `locked`, no turn), refuses a shut
  gate as `gate-closed`, and wins at once on an exit. `resolveFold` opens a
  lock when a fold stacks it directly with a key (either order). The
  `environment` phase runs `syncGates`. `runOutcome` also checks the exit.
  New events: `pickup`, `unlock`, `gate`, `victory`.
- `core/maps.js`: `parseMap(rows)` for ASCII layouts (legend in the file)
  and `DEV_MAPS` (`sandbox`, `courier`). New Run now plays the sandbox;
  `?map=` picks a map, `?size=`/`?demo=1` still give the old open board.
- Preview: `unlock` / `unlocks` per landing; the board shows a key badge
  and the HUD says "Ready: opens a lock".
- Renderer: painters get the layer; padlock, open-shackle door, plate
  (raised / pressed with a dashed rim), barred gate / retracted bars,
  stairs exit, key item, and link marks (dot, triangle, square) on plates
  and gates. New `glyph` palette token: ink that reads on tile faces in
  every palette.
- HUD: key counter (hidden at 0); `notify(text, { info })` so environment
  notes aren't shown as refusals; victory panel (Play again / Menu).
- 14 new tests (136 total), including both dev maps being winnable.
  Verified in headless Chromium: phone portrait, desktop (Paper, Night
  Ink, High Contrast), key route to victory by keyboard, plate opening the
  gate, mouse drag fold delivering the key on `?map=courier`. No console
  errors.

### PR 6: Phase 2b Scrap Mite, pin / strand / void drop
- Decided: the pinned-player rule stays, and a fold that causes defeat can't
  be undone. Empty cells are void for enemies too.
- `core/creatures.js`: `mite` def (team enemy, 1 HP, attack 1, ai 'chase'),
  `isEnemy`. `DIRS` and `isFooting` moved to `core/board.js` (`turn.js`
  re-exports `DIRS`).
- `core/enemies.js` (pure): AI only plans (`wait` / `move` / `bump`);
  `turn.js` applies the plan. `reachField` is a BFS from the player over
  footing cells (creatures don't block, stacks climb freely). The Mite takes
  a shortest step, closing the longer axis gap first, skips occupied cells,
  bumps only an unpinned player, and waits when stranded. `actingEnemies`
  gives the docs/02 order (row-major, pinned excluded). `ENEMY_AI` table for
  new behaviors. `scatterEnemies` is the seeded dev placement.
- `core/turn.js`: `createFloorState({ enemies })`; the `enemies` phase runs
  each enemy once and stops on defeat. `stepCreature` is the shared step
  (player and enemies; empty cell / void → `fall`). `fall` now clears a
  creature at any depth.
- Fold effects: `runFold` captures `landings`, emits `fold`, then
  `resolveFold(s, landings, emit)` pins whoever was covered (`pin` event), or
  void-drops them (`fall`) when the new top layer is a hole. Then it compares
  `enemiesInReach` before/after and emits `strand`. `coverEffect` is the
  shared pure rule.
- Preview: `EFFECT` per landing cell + `pv.player`. A pin shows a paper clip;
  a drop shows a dashed red outline and a "↓" badge. The HUD status warns
  when the fold pins or drops the player.
- `render/creatures.js`: Mite shape (squat hexagon, spiky legs, feelers).
  Enemy move/bump/fall reuse the existing clips; pin and strand have none
  (the board already shows the pinned ghost).
- Floor screen: dev floors scatter 2 Mites (`?mites=` param, `fork(seed,
  'enemies')`) at least 3 steps from the start.
- 24 new tests (122 total). Verified in headless Chromium: mites approach and
  double-bump to defeat, Retry, keyboard pin preview + confirm (pinned ghost
  with clip, mite stops acting), phone + Night Ink demo board. No console
  errors.

### PR 5: Phase 2a turn engine + player
- `core/turn.js`: floor state `{board, turn, charges, maxCharges, status,
  outcome, undo}`. States are values: `act(state, action)` works on a copy
  and returns `{ok, state, events, reason}`. A rejected action (wall, edge,
  invalid fold, no charges) takes no turn and changes nothing.
- Actions live in the `ACTIONS` table (move, wait, fold), plus undo. After a
  turn-taking action, `TURN_PHASES` runs in order: `enemies` (2b) and
  `environment` (3a) are empty stubs, then `outcome`.
- The player is a creature on a layer (`core/creatures.js`, 3 HP), so folds
  carry it for free. Move is 1 orthogonal step and can climb stacks. Walking
  into a creature bumps it for 1 instead (`damageAt`; 0 HP removes it).
  Walking into a void tile or an empty cell is a fall, which is defeat.
- Fold charges: default 3, `?charges=` dev param. A fold costs 1. The undo
  snapshot is the whole prior state, so undo refunds the charge (and will also
  revert the enemy phase). It is only available until the next accepted
  action, and not after defeat.
- A player covered by a fold is "pinned": it can't move but can wait, fold,
  or undo (see open questions). The renderer shows covered creatures as a
  ghost with a paper clip on top of the stack.
- Events: move, bump, damage, death, fall, wait, fold, unfold, defeat. With
  `{snapshots: true}`, each event carries the board right after it.
- `render/playback.js`: pure `buildClips(startBoard, events, motion)` makes one
  clip per visible event, each showing the board before it. `createPlayback`
  sequences them on the fx player. `fx.playActor` adds creature clips (move
  hop, bump lunge, hit burst, death fade, fall spin) next to `playFold`.
  Reduced motion gives no clips, so the board just jumps.
- `render/creatures.js`: data-driven polygon shapes (`CREATURE_SHAPES`),
  shared painter, HP pips for multi-HP enemies. Unknown kinds get a labelled
  fallback token.
- Input: arrows/WASD move, Space waits, tap an adjacent tile to move or bump
  (`ui/moveInput.js`, pure). During playback, folds can't start
  (`input.setBusy`), but one tap or key is buffered (the latest wins) and runs
  when playback ends.
- HUD: hearts and charge icons (filled = left, hollow dashed = spent, plus
  aria labels), a message line for refusals, a Wait button (Cancel takes its
  place while previewing), and a defeat panel with Retry / Menu.
- 33 new tests (98 total). Verified in headless Chromium: desktop keyboard
  (moves, buffered move, fold, undo refund, charges running out), phone touch
  (tap moves, drag fold with the player riding the sheet, tap buffered during
  the fold, fall into a void → defeat → Retry), landscape + Night Ink +
  reduced motion. No console errors.

### PR 4: Phase 1c fold animation + motion settings
- `render/fx.js`: pure `buildFoldAnim(boardBefore, fold)` → `{fold, base,
  sheets}` (base = board minus moving stacks; each sheet lands on `to` above
  `baseHeight`), `foldFrame(u)` (angle 0→π over the first 75%, then a settle
  drop; writes into a reused object), `shakeOffset`, `foldDurationMs`
  (400ms / speed, 0 under reduced motion). `createFxPlayer` is the rAF driver;
  the renderer only paints `fx.foldAnim` / `fx.shake` (`renderer.setFx`).
- Renderer: `drawFoldAnim` scales each moving stack by cos(angle) around the
  crease (exact mirror at π), lifts it on an arc with a ground shadow, and
  shades it as it turns edge-on. `drawTiles` draws `anim.base` mid-fold. The
  shake translates every pass except the background. Under reduced motion the
  invalid cue is a static dashed outline instead of a shake.
- Logic never waits on animation: the board is already folded/unfolded when
  playback starts. Input is disabled during it and the Undo button greys out.
  Undo plays the same anim in reverse (from the undo snapshot).
- `ui/settings.js`: `foldwork.settings` (versioned, try/catch, per-field
  reset on bad data). Animation speed Slow/Normal/Fast (0.7/1/1.6×), reduced
  motion System/On/Off. Title screen cycles both until the Phase 7 settings
  screen. `html.reduce-motion` mirrors the setting for CSS. The CSS shake is
  gone.
- Dev URL params `?speed=` and `?motion=` override for the session only.
- 11 new tests (65 total). Verified in headless Chromium with a frozen clock
  (frame-by-frame), phone + desktop, keyboard and mouse folds, undo reverse,
  reduced-motion instant fold, settings persistence. No console errors.

### PR 3: Phase 1b drag-to-fold input + live preview
- `ui/foldGesture.js` (pure): the drag crease is the perpendicular bisector of
  the drag (paper-like), snapped and clamped to an interior line. The dominant
  direction picks the axis, and the start cell is always on the folding side.
  Drags under 0.5 cell are taps. Keyboard: `defaultCrease`, `stepCrease`.
- `ui/input.js` (DOM): Pointer Events with capture. Release confirms; dragging
  more than 0.6 cell off the board, right click, Esc or the HUD Cancel button
  (pointerdown, so a second finger works) aborts. Keyboard: F enters fold mode,
  arrows/WASD move the crease, F flips the side, Enter confirms, Esc cancels,
  U/Z undo. `setEnabled()` is ready for 1c animations.
- `render/preview.js` (pure): `buildFoldPreview` turns `validateFold` into
  typed arrays (leaving / landing / overflow / clipped + source cell). It is
  built per crease change, not per frame.
- `renderer.js` `drawFoldPreview` pass. Each state has a non-color cue:
  - leaving: dimmed with a dashed outline
  - landing: ghost of the incoming sheet plus a height badge
  - overflow: red outline, ✕ and an "!n" badge
  - clipped: dotted outline
  - crease: solid when valid, dashed when invalid, with a chevron on the
    folding side
- Empty (vacated) cells are painted as void.
- HUD: Undo Fold (only the latest fold), Cancel (only while previewing), and
  live fold status text. A CSS shake plays on an invalid release (off under
  reduced motion).
- The floor screen holds `{board, undo, preview}` for now; 2a moves it into the
  turn engine. There are no fold charges yet.
- 10 new tests (54 total). Verified in headless Chromium: phone touch drag,
  off-board cancel, undo button; desktop mouse drag, keyboard mode,
  invalid-release shake, right-click cancel, U undo. No console errors.

### PR 2: Phase 1a fold logic
- `core/fold.js`: crease `{axis: 'v'|'h', index, side: 'before'|'after'}`.
  Geometry lives in the `AXES` table (`lineCount`, `onFoldingSide`, `mirror`),
  so a diagonal axis is a new entry.
- `mirrorCell`, `foldMapping`, `creaseErrors`, `validateFold` (→ `{ok, reasons,
  perCellHeights, moves}`), pure `applyFold`, `createUndoSnapshot` / `unfold` /
  `foldWithUndo`.
- Rules decided: moved stacks keep their internal order (no paper flip) and go
  on top of the destination. Clipped cells keep their stack on their own cell.
  Vacated cells are `layers: []`, which gameplay treats as void (Phase 2).
- `applyFold(board, fold, { resolve })` is the Phase 2 hook for pin, strand and
  void drop. It receives `landings: [{from, to, baseHeight, count}]`.
- 14 new tests (44 total).

### PR 1: Phase 0 scaffolding
- Repo structure per `05-tech-architecture.md`; `index.html`, `css/style.css`.
- `core/rng.js`: mulberry32, plain-data state `{seed, state}`, label-based
  `fork()` streams (independent of draw order), weighted pick, shuffle,
  UTC daily seed string. Reference values locked in tests.
- `core/tiles.js` (data-driven tile defs), `core/board.js` (layer stacks,
  accessors, `cloneBoard`).
- `render/layout.js`: pure layout math (portrait HUD top/bottom, landscape side
  panel, left-handed option, safe-area insets, `cellAtPoint` for input).
- `render/renderer.js`: on-demand redraw, DPR capped at 2, draw-pass list,
  per-tile painters with distinct symbols (floor crease, wall hatch, void ring),
  stacked layers drawn offset.
- `render/palette.js`: Paper, Night Ink, High Contrast; tokens also exported to
  CSS variables so DOM and canvas share colors.
- `ui/router.js`, `ui/screens.js` (title + floor stub), `ui/hud.js`, `ui/dom.js`.
- `tests/run.js` harness; `npm test` (30 tests). `npm start` dev server.
- Verified with headless Chromium on phone/tablet (both orientations) and desktop.

## Phase checklist archive
Moved here from `docs/PROGRESS.md` in PR 76 (health check), as it stood
after PR 75. Open rows (9c) are still tracked in `PROGRESS.md`.

Larger phases are split into PR-sized chunks so each conversation stays small.

- [x] **Phase 0** — Scaffolding (PR 1)
- [x] **Phase 1** — Board and folding core
  - [x] 1a Fold logic + tests (`core/fold.js`) (PR 2)
  - [x] 1b Drag-to-fold input + live preview (pointer + keyboard, `ui/input.js`) (PR 3)
  - [x] 1c Fold animation + reduced-motion / speed setting (`render/fx.js`) (PR 4)
- [x] **Phase 2** — Player, turns, combat
  - [x] 2a Turn engine + event list, player move/bump/wait/HP (PR 5)
  - [x] 2b Scrap Mite AI, pin/strand/void-drop, event playback (PR 6)
- [x] **Phase 3** — Puzzle tiles, floors 1–3, tutorial hints, solver v1
  - [x] 3a Keys, locks, plates, exit tiles (PR 7)
  - [x] 3b Solver v1 + floor templates F1–3 + hints + telemetry (PR 8)
- [x] **Phase 4** — Run structure, relics (12+), spirits
  - [x] 4a Run state, floor progression, relic hooks + fold relics (PR 9)
  - [x] 4b Relic offers screen, defense + utility relics (PR 10)
  - [x] 4c Spirits (Fox, Frog, Turtle) + spirit select, diagonal creases (PR 11)
- [x] **Phase 5** — Full enemy roster, floors 4–8
  - [x] 5a Paper Wasp + Card Brute, Wax Coat, F2/F3 templates (PR 12)
  - [x] 5b Creaseling + F4 templates (PR 13)
  - [x] 5c Lockjaw + Spore Bloom, F6/F7 templates (PR 14)
  - [x] 5d Floors 5 and 8 (mixes) (PR 15)
- [x] **Playtest round 1** — fixes from the first playtests (user's
  priority, before 6b; decisions in OPEN-QUESTIONS "Playtest round 1")
  - [x] P1 Save and continue runs, Share button on the title (PR 19)
  - [x] P2 Restart Floor, Hint button (nudge, next step, can't-win notice) (PR 20)
  - [x] P3 Menus: title with icon corners (Share, Back to Projects),
    Settings screen (options move off the title), pause menu from the HUD,
    share-sheet fix (OPEN-QUESTIONS "Menu redesign") (PR 21)
  - [x] P3 follow-up: phone/browser Back button = in-game Back (PR 22)
  - [x] P4a Fold history: numbered crease marks, optional tap-to-confirm
    folds (a Settings row) (PR 23)
  - [x] P4b Fold history: list (pause menu) with peek and rewind (PR 24)
  - [x] P5 Lockjaw bite warning + tip rewrite; HP economy (rest heals 2,
    +1 HP for a floor cleared without damage); re-prove every floor (PR 25)
  - [x] P6 Save code (move a run between devices, in Settings > Data),
    Challenge-a-friend link (PR 26)
- [x] **Phase 6** — Great Crane boss, run summary
  - [x] 6a Great Crane phase 1, telegraphed crease, floor 9 arena
    - [x] core rules: crane def, aimed strip crease, swat, drop, flee (PR 17)
    - [x] arena template, stored-line proof, run to floor 9, telegraph render (PR 18)
  - [x] 6b Crane phases 2–3 (minions, double creases, shrinking arena) (PR 27)
  - [x] 6c Run summary and win/lose flow through the boss (PR 28)
- [x] **Phase 7** — Meta-progression, daily seed, persistence
  - [x] 7a Paper scraps: earned per run, shown on the summary, banked in
    meta (PR 29)
  - [x] 7b Unlocks shop: relics, spirits (Frog, Turtle), palettes; title
    Unlocks row (PR 30)
  - [x] 7c Remaining relics (9, to 24 total) with rarities and unlock
    flags (PR 31)
  - [x] 7d Daily seed mode (same run on every device) + title row (PR 32)
  - [x] 7e Stats & History screen; Settings > Data Reset progress;
    unlock/daily telemetry (PR 33)
- [x] **Phase 8** — Audio and polish
  - [x] 8a Audio engine, sound effects, Settings > Audio (PR 34)
  - [x] 8b Generative ambient loop (music bus) (PR 35)
  - [x] 8c Playtest round 2 fixes: lifting a flap (refolding a crease
    unfolds it), Wasp sees a player standing higher, HUD top no longer
    slides under the address bar (PR 36)
  - [x] 8d Visual polish: paper grain, shadows, fold polish, screen shake
    (PR 37)
  - [x] 8e Alignment audit (phone, tablet, desktop, both orientations)
    and the accessibility checklist (PR 38)
  - [x] 8f Version from a changelog, What's New page, audible ambient
    loop (PR 39)
  - [x] 8g Restore default settings (audio, or all) (PR 40)
- [ ] **Phase 9** — Playtesting, balance, manifest
  - [x] 9a Hint search with diagonal creases (playtest: F8 with the Frog)
    (PR 41)
  - [x] 9b Telemetry live: Google Sheets collector, collection on (PR 42)
  - [ ] 9c Balance from telemetry (`tools/replay-check.js`)
  - [x] 9d Great Crane: lift tags, fresh sheet each phase, relic row
    under the meters (PR 45; more arena templates wait on playtests)
  - [x] 9e Home-screen manifest (icons drawn in code) (PR 43)
  - [x] 9f Performance and cross-device pass (PR 44; real-device check
    open, see Next up)
  - [x] Roadmap beyond Phase 9 (`docs/08-roadmap.md`), offline play made
    a requirement (PR 46)
  - [x] Workflow housekeeping: smaller start-up docs, `test:fast`, CI
    (PR 48)
  - [x] 9g Frog-proof and fair floors (decided 2026-10-18: prove with
    diagonals): `needs` proofs allow diagonal creases; retrofit
    `f5-press`, `f3-ferry`, `f4-gatehouse`; re-prove every floor; replay
    the logged losses on `f3-vault`, `f4-relay`, `f6-twin` and soften their
    openings (no hit before the first real choice); "New layout" tag on
    first sight and "Layouts found: n / total" in Stats (PR 53)
  - [x] 9h Template depth: 4 per floor on F1-8 (32 total), existing
    pieces only, each proven with diagonals
    - [x] 9h1 F7 +3, F6 +2 (PR 54)
    - [x] 9h2 F1 +3, F2 +2 (PR 55)
    - [x] 9h3 F3 +1, F4 +2, F5 +2 (PR 56)
    - [x] 9h4 F8 +2, 3 new Great Crane arenas (stored lines) (PR 57)
  - [x] 9i Offline play: service worker for the app shell; queued play
    data sent once back online (no beacon while offline, larger queue,
    trim low-value events first, flush on focus) (PR 47)
  - [x] 9j Send Feedback / Report a Bug (same collector and offline
    queue, privacy note), Privacy page in Settings (PR 52)
  - [x] 9k 1.0 checklist, then launch: 1.0.0 (PR 63; user-only checks
    wait on the checklist, docs/08-roadmap.md "1.0 checklist")
- [x] **Content push** (2026-10-18, user's choices; OPEN-QUESTIONS
  "Content push"). Order: 9j (done, PR 52), 9g (done, PR 53), 9h1-9h4
  above, then (endless's build moved to "1.x after launch", PR 64):
  - [x] S0 Spirits design round: Crab and Heron chosen (OPEN-QUESTIONS
    "New spirits") (PR 61)
  - [x] S1 The Crab: lifting a flap is instant; every floor re-proven (PR 61)
  - [x] S2 The Heron: pins deal 1 damage (Pocket Fold broke lessons:
    OPEN-QUESTIONS "Heron rework") (PR 62)
  - [x] E0 Endless design round: the twist list and the curve past
    floor 9 (OPEN-QUESTIONS "Endless design"), with the post-1.0
    direction round (PR 64)
- [ ] **1.x after launch** (OPEN-QUESTIONS "Post-1.0 direction";
  docs/08-roadmap.md "After 1.0: the plan")
  - [x] E1 Endless loops: Keep folding after the Crane, loop template
    window, Crane arena rotation, HUD loop label, endless summary and
    scraps, save and save code (1.1.0) (PR 65)
  - [x] E2 Twists: `TWIST_DEFS` with the six safe twists, the twist
    screen at each loop (1 of 3, or End here), +2 scraps per floor per
    twist, twists in the HUD, Relics page and save code (1.2.0) (PR 66)
  - [x] E3 Endless records: deepest loop and floor in Stats & History
    (overall, per spirit); `run.end` `endless` field (dv bump), Privacy
    page line (1.3.0) (PR 67)
  - [x] E4 Checked twists: Swarm and Foil, solver-checked per floor
    ahead of time (`core/twistTable.js`; off where they'd leave no clean
    win, HUD says so) (1.4.0) (PR 68)
  - [x] H1 Solver speed: `act` scratch, fold checked once and applied in
    place, cached fold mappings, `reachField`; f3-locks key proof via
    `relaxedFloors` (1.4.1) (PR 69)
  - [ ] 9c Balance from telemetry, whenever playtest data arrives
- [x] **2.0 Level editor and Puzzle mode** (roadmap Stage 2)
  - [x] D0 Design round (docs/08-roadmap.md "2.0 design (D0)") (PR 70)
  - [x] L1 `core/level.js`: model, `levelSetup`, lint, level codes
    (encode, strict decode), tests; no UI (PR 71)
  - [x] L2 Editor screen: palette, paint (mouse, touch, keyboard),
    undo/redo, size, charges, spirit, saved levels (cap 50), Test play
    (1.5.0) (PR 72)
  - [x] L3 Prove & share: worker proof (progress, Cancel), par, share
    link and copy, `?level=` links, re-prove on a newer LOGIC_VERSION
    (1.6.0) (PR 73)
  - [x] L4 Puzzle mode: Puzzles screen, stars in meta, 12 campaign
    levels proven in tests (1.7.0) (PR 74)
  - [x] L5 Puzzle of the Day with the par table; release 2.0.0 (PR 75)
