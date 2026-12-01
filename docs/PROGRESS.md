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
Foldwork 2.0.0: endless, the level editor, Puzzle mode and the Puzzle of
the Day are done (roadmap Stage 2 complete); 2.x content (D1) is done
with 2.6.0. Releases are now `2.<m>.<p>`
(header of `src/core/changelog.js`).
1. **D2 Design round** for what follows 2.x: Stage 3 (materials and
   acts, docs/08-roadmap.md) or more 2.x content. Include filling
   campaign chapter 4 "Paper Moths" (1 of 6 levels; c4-2 on) and a
   second Moth template (floor 8).
2. **H3 Health check** after 2.x (tests' run time, the solver, docs).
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

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
