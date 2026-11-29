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
Foldwork 1.0.0 launched (PR 63; checklist in docs/08-roadmap.md "1.0
checklist"). Releases are now `1.<m>.<p>` (header of
`src/core/changelog.js`, OPEN-QUESTIONS "Versions after 1.0").
1. A direction round after 1.0: review the roadmap and its open questions
   (docs/08-roadmap.md, OPEN-QUESTIONS "Roadmap") and settle what comes
   next, then E0-E2 (endless, 1.x) in that light.
Smaller follow-ups from the PR 58 audit, any time: `reachField` speedup
(`enemies.js`; ~5-10% of solver time, helps phone hint searches), and the
f3-locks key test could try `relaxedFloor` first (~8 s).
(`tools/layout-audit.js` was only silent, not stuck: a full run is ~600
page loads; it now prints a line per device, and `--only` matches device
names. Fixed in PR 63.)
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
- [ ] **Content push** (2026-10-18, user's choices; OPEN-QUESTIONS
  "Content push"). Order: 9j (done, PR 52), 9g (done, PR 53), 9h1-9h4
  above, then:
  - [x] S0 Spirits design round: Crab and Heron chosen (OPEN-QUESTIONS
    "New spirits") (PR 61)
  - [x] S1 The Crab: lifting a flap is instant; every floor re-proven (PR 61)
  - [x] S2 The Heron: pins deal 1 damage (Pocket Fold broke lessons:
    OPEN-QUESTIONS "Heron rework") (PR 62)
  - [ ] E0 Endless design round: the twist list and the curve past floor 9
  - [ ] E1 Endless: keep going after the Crane, floors from the whole
    pool, harder each loop
  - [ ] E2 Twists: pick 1 of 3 at each loop (offer screen); deepest
    loop and floor in Stats

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
