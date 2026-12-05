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
The Tutorial has lessons 1-6 (3.2.0, PR 101): `core/lessons.js`,
`ui/lessonPlayer.js`, the Tutorial screen (docs/08-roadmap.md "Tutorial
(D4)"; seams in CONVENTIONS "Tutorial (D4)"). Try one:
`?screen=lesson&lesson=mites&part=1` (`&motion=on` for the still
frames), or `?screen=lessons`.
1. **TU3** (3.3.0): the roadmap's TU3 checklist: lessons 7-10 (ink and
   tacks with `on` and the `tack` need; foil with the refused lift and
   card with its score; the Crane's dodge and drop, with 9a's
   wait-in-place line swatted; the Mantis), any new cue they need (a
   `refused` step's caption and ghost), Show me on hint cards and in
   How to Play (`lessonFor`) with the return paths, passing a lesson
   marks its hints seen, the first-launch offer and `lesson.offer`
   (`shouldOffer` pure), docs/01 and docs/04 lines, Playwright pass.
2. Later, optional: more foil-only layouts (OPEN-QUESTIONS "Foil-only
   layouts (A3b)" says how they were found), and card-only ones.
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
  - [x] A3b Foil-only templates: f4-perch, f5-hem (2.16.0) (PR 97)
  - [x] A4 Card act (2.14.0) (PR 94)
  - [x] B0 Design round: the act 3 boss (2.14.1) (PR 95)
  - [x] B1 The Grand Mantis (act 3's boss) (2.15.0) (PR 96)
  - [x] 3.0.0 Long Fold: title row, unlock, stats, telemetry (PR 99)
- [ ] **Tutorial** (D4; docs/08-roadmap.md "Tutorial (D4)")
  - [x] D4 Design round: the tutorial (2.16.1) (PR 98)
  - [x] TU1 Tutorial engine, lesson player, lessons 1-3, title row (3.1.0) (PR 100)
  - [x] TU2 Lessons 4-6 (3.2.0) (PR 101)
  - [ ] TU3 Lessons 7-10, Show me links, first-launch offer (3.3.0)

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
