# Foldwork — Progress Log

**Start every new conversation here**, then read `docs/CONVENTIONS.md`.
Autonomous mode (CLAUDE.md, since 2026-11-28): up to 3 PRs per
conversation, each merged by Claude once tests and CI are green. At the end of each
conversation, update this file in the same PR, and add a player-facing
entry at the top of `src/core/changelog.js` (that entry is the version
bump: `0.<phase>.<n>`, see its header).

This file keeps only the last 3 log entries. When adding one, move the
oldest to the top of `docs/PROGRESS-LOG.md` (the full history, newest
first; search it, don't read it whole).

## Next up
**Hint search and relic list** (from the PR 58 audit): add Crease Trap
state (cells, turns, hit ids) and `uses.guard`/`echo`/`rewinds` to the
solver's `stateKey` (`solver.js`), with a test that the two orders of
fold/wait differ; try Pocket Fold lanes in `candidateActions` when
`rules.pocket` is on (or answer "unknown", not "stuck"). Then a Relics
row in the pause menu (glyph, name, text; spirit perk first) so owned
relics read on touch and keyboard. Full `npm test` (solver change).
Then ask the user where 9k (1.0 checklist) falls relative to the spirits
and endless drops (PROGRESS checklist note), then spirits (S0-S2) and
endless (E0-E2), one drop per PR.
Owner step from 9j (PR 52): paste the new `tools/telemetry-sheets/Code.gs`
and redeploy (Deploy → Manage deployments → edit → New version), and set
the Script property `READ_KEY`; then sessions can fetch events with
`FOLDWORK_READ_KEY=... node tools/fetch-events.js > events.ndjson`
(the 9c data, and the logged losses, to confirm 9g's reading of them:
PR 53) instead of a CSV export.
Still waiting on the user: playtest data for 9c, Great Crane notes (9d),
the 9f device checks (`?fps=1` on a phone and a tablet, home-screen
install), and an offline check on a real device (open once online, then
airplane mode, open from the home screen, play, send a feedback note, go
back online: it should reach the Sheet's `feedback` tab).

## Phase checklist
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
  - [ ] 9k 1.0 checklist, then launch (where it falls relative to the
    spirits and endless drops is not decided yet; ask after 9h)
- [ ] **Content push** (2026-10-18, user's choices; OPEN-QUESTIONS
  "Content push"). Order: 9j (done, PR 52), 9g (done, PR 53), 9h1-9h4
  above, then:
  - [ ] S0 Spirits design round: Claude drafts 3-4 concepts (name, HP,
    perk, how it changes folding); the user picks two (questions, no code)
  - [ ] S1 First new spirit (unlock cost; every floor still proves with it)
  - [ ] S2 Second new spirit
  - [ ] E0 Endless design round: the twist list and the curve past floor 9
  - [ ] E1 Endless: keep going after the Crane, floors from the whole
    pool, harder each loop
  - [ ] E2 Twists: pick 1 of 3 at each loop (offer screen); deepest
    loop and floor in Stats

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
