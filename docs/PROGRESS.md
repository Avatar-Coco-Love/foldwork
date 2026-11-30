# Foldwork — Progress Log

**Start every new conversation here**, then read `docs/CONVENTIONS.md`.
Autonomous mode (CLAUDE.md, since 2026-11-28): up to 3 PRs per
conversation, each merged by Claude once tests and CI are green. At the end of each
conversation, update this file in the same PR, and add a player-facing
entry at the top of `src/core/changelog.js` (that entry is the version
bump: `1.<m>.<p>` since 1.0.0, see its header; CLAUDE.md's
`0.<phase>.<n>` was the pre-launch scheme).

This file keeps only the last 3 log entries. When adding one, move the
oldest to the top of `docs/PROGRESS-LOG.md` (the full history, newest
first; search it, don't read it whole).

## Next up
Foldwork 1.7.0: endless complete, 2.0 designed (D0,
docs/08-roadmap.md "2.0 design (D0)"). L1-L4 done (PRs 71-74); L5 is the
last 2.0 chunk and releases 2.0.0 (header of `src/core/changelog.js`).
1. **L5 Puzzle of the Day** (docs/08-roadmap.md "2.0 design (D0)"): one
   of the proven template variants picked by date (`potd-<YYYY-MM-DD>`
   stream), no relics, spirit from the same stream (any spirit), pars
   from a precomputed table (`core/parTable.js`, built by a tool like
   `tools/twist-table.js`), stars kept like campaign puzzles
   (`core/puzzles.js`; a template variant needs a key of its own, it has
   no level code); a row on the Puzzles screen and beside the daily run
   on the title. Release 2.0.0.
2. Campaign follow-ups (from L4's design notes): no Creaseling level yet,
   and 2-2 and 2-3 share the "fold a void onto it" idea; a later chapter
   3 can fix both. Revisit after playtests.
Any template change also needs `node tools/twist-table.js <id>` (~30 s on
4 cores; the fast test `twistCheck.test.js` says so).
Owner step from 9j (PR 52): paste the new `tools/telemetry-sheets/Code.gs`
and redeploy (Deploy → Manage deployments → edit → New version), and set
the Script property `READ_KEY`; then sessions can fetch events with
`FOLDWORK_READ_KEY=... node tools/fetch-events.js > events.ndjson`
(the 9c data, and the logged losses, to confirm 9g's reading of them:
PR 53) instead of a CSV export.
Still waiting on the user (the Apps Script step needs their PC: the
editor doesn't display properly on their Android phone): playtest data for 9c, Great Crane notes (9d),
the 9f device checks (`?fps=1` on a phone and a tablet, home-screen
install), and an offline check on a real device (open once online, then
airplane mode, open from the home screen, play, send a feedback note, go
back online: it should reach the Sheet's `feedback` tab). These are the
"waiting on the user" rows of the 1.0 checklist; none holds a release.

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
- [ ] **2.0 Level editor and Puzzle mode** (roadmap Stage 2)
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
  - [ ] L5 Puzzle of the Day with the par table; release 2.0.0

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
