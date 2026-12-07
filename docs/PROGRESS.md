# Foldwork — Progress Log

**Start every new conversation here**, then read `docs/CONVENTIONS.md`.
Autonomous mode (CLAUDE.md, since 2026-11-28): up to 3 PRs per
conversation, each merged by Claude once tests and CI are green. At the end of each
conversation, update this file in the same PR, and add a player-facing
entry at the top of `src/core/changelog.js` (that entry is the version
bump: `3.<m>.<p>` since 3.0.0, see its header; `1.<m>.<p>` and
`2.<m>.<p>` before it, `0.<phase>.<n>` before launch).

This file keeps only the last 3 log entries. When adding one, move the
oldest to the top of `docs/PROGRESS-LOG.md` (the full history, newest
first; search it, don't read it whole).

## Next up
D6 (docs/08-roadmap.md "Verbs in puzzles and the Fold Book (D6)"):
FB1 done (PR 113). Next: **FB2 Fold Book tallies** (3.11.0). Then H6.
Still optional, any time: card-only layouts and a foil tack layout
(OPEN-QUESTIONS "More foil-only layouts"); watch the full suite's time
(3.0 min on 4 cores at PR 110; shard or cache past ~4 min).
Any template change also needs `node tools/twist-table.js <id>` (~30 s on
4 cores; the fast test `twistCheck.test.js` says so) and
`node tools/par-table.js` (a few minutes; `potd.test.js` says so).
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
Done phases are one line each; their full PR-by-PR checklist is archived
at the end of `docs/PROGRESS-LOG.md` ("Phase checklist archive").

- [x] **Phases 0-8** (PRs 1-40): scaffolding, folding, turns and combat,
  puzzle tiles and solver, run structure and relics, the enemy roster and
  floors 1-8, the Great Crane, meta-progression and daily seed, audio
  and polish. **Playtest round 1** (PRs 19-26).
- [ ] **Phase 9** — Playtesting, balance, manifest (PRs 41-63): all done
  but **9c** Balance from telemetry (`tools/replay-check.js`), which waits
  on playtest data. 1.0.0 shipped in PR 63.
- [x] **Content push** (PRs 52-64): template depth, Crab and Heron, the
  endless design round.
- [x] **1.x after launch** (PRs 65-69): endless E1-E4, solver speed H1.
- [x] **2.0 Level editor and Puzzle mode** (PRs 70-75): D0, L1-L5;
  2.0.0 shipped in PR 75.
- [x] **H2 Health check** after 2.0 (PR 76).
- [x] **2.x content** (D1; docs/08-roadmap.md "2.x content (D1)")
  - [x] D1 Design round (PR 77)
  - [x] T1 Ink tile (2.1.0) (PR 78)
  - [x] T2 Tack tile (2.2.0) (PR 79)
  - [x] C3 Campaign chapter 3 (ink and tacks), 2-3 becomes a Creaseling
    level (2.3.0) (PR 80)
  - [x] F1 Four templates on floors 5-8, relics Blotting Paper and Wet
    Ink, twist and par tables re-run (2.4.0) (PR 81)
  - [x] P1 Puzzle of the Day streak and the last 7 days (2.5.0) (PR 82)
  - [x] M1 Paper Moth, level code version with 4-bit creatures (2.6.0) (PR 83)
- [x] **After 2.x** (D2; docs/08-roadmap.md "After 2.x (D2)")
  - [x] D2 Design round (PR 84)
  - [x] C4 Campaign chapter 4: c4-2 to c4-6 (2.7.0) (PR 85)
  - [x] F2 Second Moth template, floor 8 (2.8.0) (PR 86)
  - [x] H3 Health check (2.8.1) (PR 87)
  - [x] X1 Materials engine: Paper, Foil, Card; level code v3; editor (2.9.0) (PR 88)
  - [x] X2 Campaign chapter 5 "Card and Foil" (2.10.0) (PR 89)
  - [x] D3 Design round: acts (PR 90)
- [x] **Acts** (D3; docs/08-roadmap.md "Acts (D3)"); 3.0.0 shipped in PR 99
  - [x] A1 Acts engine (behind `?mode=long`) (2.11.0) (PR 91)
  - [x] A2 Template materials (2.12.0) (PR 92)
  - [x] A3 Foil act (2.13.0) (PR 93)
  - [x] A3b Foil-only templates: f4-perch, f5-hem (2.16.0) (PR 97);
    f4-fence, f6-postbox (3.7.0) (PR 109)
  - [x] A4 Card act (2.14.0) (PR 94)
  - [x] B0 Design round: the act 3 boss (2.14.1) (PR 95)
  - [x] B1 The Grand Mantis (act 3's boss) (2.15.0) (PR 96)
  - [x] 3.0.0 Long Fold: title row, unlock, stats, telemetry (PR 99)
- [x] **Tutorial** (D4; docs/08-roadmap.md "Tutorial (D4)")
  - [x] D4 Design round: the tutorial (2.16.1) (PR 98)
  - [x] TU1 Tutorial engine, lesson player, lessons 1-3, title row (3.1.0) (PR 100)
  - [x] TU2 Lessons 4-6 (3.2.0) (PR 101)
  - [x] TU3 Lessons 7-10, Show me links, first-launch offer (3.3.0) (PR 102)
- [x] **H4 Health check** after 3.x (3.3.1) (PR 103)
- [x] **H5 Health check** after the verbs (3.6.1) (PR 108)
- [x] **Fold verbs** (D5; docs/08-roadmap.md "Fold verbs (D5)")
  - [x] D5 Design round: fold verbs (3.3.2) (PR 104)
  - [x] V1 Verbs engine: tuck, flip, pleat (3.4.0) (PR 105)
  - [x] V2 Verbs in runs: shop, spirit screen, save codes (3.5.0) (PR 106)
  - [x] V3 The verbs lesson (3.6.0) (PR 107)
- [ ] **Verbs in puzzles and the Fold Book** (D6; docs/08-roadmap.md
  "Verbs in puzzles and the Fold Book (D6)")
  - [x] D6 Design round (3.7.1) (PR 110)
  - [x] VL1 Verbs in levels: code version 4, editor, prove (3.8.0) (PR 111)
  - [x] VL2 Campaign chapter 6 "Fold verbs" (3.9.0) (PR 112)
  - [x] FB1 Fold Book: screen, pages, met tracking (3.10.0) (PR 113)
  - [ ] FB2 Fold Book tallies (3.11.0)
  - [ ] H6 Health check after D6

## Log (last 3; older in docs/PROGRESS-LOG.md)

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

### PR 112: VL2 Campaign chapter 6 "Fold verbs" (3.9.0)
- Six verb levels c6-1..c6-6 (two each: tuck, flip, pleat) in
  `tools/puzzle-campaign.js` (rows take `verb`; the tool prints each
  verb level's proof without its verb) and `CAMPAIGN`; `CHAPTER_NAMES[6]`.
- Tests: chapter 6 full, verbs in order, each line wins and each level
  is 'unsolvable' without its verb; chapters 1-5 have no verb. The
  fair-opening and needs-a-fold loops cover it. Show me: the verb's hint
  card already links the verbs lesson. Changelog 3.9.0.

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
