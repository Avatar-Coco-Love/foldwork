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
2.x content is done; materials shipped as level data (2.9-2.10), D3
(PR 90) planned acts, A1 (PR 91) built their engine, A2 (PR 92) template
materials, A3 (PR 93) the Foil act, A4 (PR 94) the Card act, B0 (PR 95)
designed act 3's boss and B1 (PR 96) built it: the Grand Mantis
(docs/08-roadmap.md "Acts (D3)" and "Act 3 boss (B0)"); A3b (PR 97)
added two foil-only layouts, `f4-perch` and `f5-hem`; D4 (PR 98)
designed the tutorial (docs/08-roadmap.md "Tutorial (D4)"). Releases are
`2.<m>.<p>` (header of `src/core/changelog.js`). Try acts:
`?mode=long&screen=act&act=3` (`&screen=floor&act=3&floor=7` for the
Mantis).
1. **3.0.0 Long Fold**: the title row, unlock (first Crane win),
   stats (best act reached), telemetry (`run.start` / `run.end` carry
   the mode; dv bump; Privacy page), How to Play lines.
2. **TU1 Tutorial engine** (3.1.0): `core/lessons.js` with lessons 1-3,
   the floor screen's lesson mode and `ui/lessonPlayer.js` (watch, then
   try), the ghost hand pass, `dragFor` / `keysFor`, the Tutorial screen
   and title row, `lesson.end` (the roadmap's TU1 checklist).
3. **TU2** (3.2.0): lessons 4-6 (keys, plates and gates; Mites; void
   drop).
4. **TU3** (3.3.0): lessons 7-10 (ink and tacks; foil and card; the two
   bosses), Show me on hint cards and How to Play, the first-launch
   offer and `lesson.offer`.
5. Later, optional: more foil-only layouts (OPEN-QUESTIONS "Foil-only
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
- [ ] **Acts** (D3; docs/08-roadmap.md "Acts (D3)")
  - [x] A1 Acts engine (behind `?mode=long`) (2.11.0) (PR 91)
  - [x] A2 Template materials (2.12.0) (PR 92)
  - [x] A3 Foil act (2.13.0) (PR 93)
  - [x] A3b Foil-only templates: f4-perch, f5-hem (2.16.0) (PR 97)
  - [x] A4 Card act (2.14.0) (PR 94)
  - [x] B0 Design round: the act 3 boss (2.14.1) (PR 95)
  - [x] B1 The Grand Mantis (act 3's boss) (2.15.0) (PR 96)
  - [ ] 3.0.0 Long Fold
- [ ] **Tutorial** (D4; docs/08-roadmap.md "Tutorial (D4)")
  - [x] D4 Design round: the tutorial (2.16.1) (PR 98)
  - [ ] TU1 Tutorial engine, lesson player, lessons 1-3, title row (3.1.0)
  - [ ] TU2 Lessons 4-6 (3.2.0)
  - [ ] TU3 Lessons 7-10, Show me links, first-launch offer (3.3.0)

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
