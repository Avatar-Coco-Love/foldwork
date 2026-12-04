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
(docs/08-roadmap.md "Acts (D3)" and "Act 3 boss (B0)"). Releases are
`2.<m>.<p>` (header of `src/core/changelog.js`). Try acts:
`?mode=long&screen=act&act=3` (`&screen=floor&act=3&floor=7` for the
Mantis).
1. **A3b Foil-only templates** (2.16.0): new foil layouts where foil
   changes the answer (as paper they win by a lift; chapter 5's bar).
   A3's attempts and what failed: OPEN-QUESTIONS "Foil act (A3)". Each
   needs its twist table row and a par table re-run.
2. Then **3.0.0 Long Fold**: the title row, unlock (first Crane win),
   stats (best act reached), telemetry (`run.start` / `run.end` carry
   the mode; dv bump; Privacy page), How to Play lines.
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
  - [ ] A3b Foil-only templates (foil changes the answer)
  - [x] A4 Card act (2.14.0) (PR 94)
  - [x] B0 Design round: the act 3 boss (2.14.1) (PR 95)
  - [x] B1 The Grand Mantis (act 3's boss) (2.15.0) (PR 96)
  - [ ] 3.0.0 Long Fold

## Log (last 3; older in docs/PROGRESS-LOG.md)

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

### PR 95: B0 Design round: the act 3 boss (2.14.1)
- docs/08-roadmap.md "Act 3 boss (B0)": the Grand Mantis, a card mantis
  that never folds. It marks the line between you and it and cuts it
  next beat (1 damage to anything touching it); a cut is a scored line,
  and only a fold along its own cut that lands on it hurts it (2 HP).
  6 HP, 3 phases (smooths a threatening cut; then cuts every turn),
  fresh sheet, a parry on bumps, wake of 2. Two card arenas, proven by
  the arena tests made boss-generic. B1's checklist.
- Decisions: OPEN-QUESTIONS "Act 3 boss (B0)". Changelog 2.14.1.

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
