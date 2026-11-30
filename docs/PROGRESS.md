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
the Day are done (roadmap Stage 2 complete). Releases are now `2.<m>.<p>`
(header of `src/core/changelog.js`).
1. **T2 Tack** (2.2.0): the tile (holds its sheet and everything under
   it in every fold and lift), preview, painter, editor tool and level
   code, How to Play line. Spec: docs/08-roadmap.md "2.x content (D1)".
2. C3, F1, P1, M1 (checklist below).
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
- [ ] **2.x content** (D1; docs/08-roadmap.md "2.x content (D1)")
  - [x] D1 Design round (PR 77)
  - [x] T1 Ink tile (2.1.0) (PR 78)
  - [ ] T2 Tack tile (2.2.0)
  - [ ] C3 Campaign chapter 3 (ink and tacks), 2-3 becomes a Creaseling
    level (2.3.0)
  - [ ] F1 Four templates on floors 5-8, relics Blotting Paper and Wet
    Ink, twist and par tables re-run (2.4.0)
  - [ ] P1 Puzzle of the Day streak and the last 7 days (2.5.0)
  - [ ] M1 Paper Moth, level code version with 4-bit creatures (2.6.0)

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
