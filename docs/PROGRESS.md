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
(PR 90) planned acts, A1 (PR 91) built their engine, A2 (PR 92) template materials and A3 (PR 93) the Foil act (docs/08-roadmap.md "Acts (D3)"). Releases are `2.<m>.<p>`
(header of `src/core/changelog.js`).
1. **A4 Card act** (2.14.0): `tools/score-template.js` picks `scores`
   for a template from its proven lines (the creases a solution uses,
   plus decoys); card copies of today's templates as their own entries
   (`<id>-card`, `layout`, `material: 'card'`, `scores`), as A3's foil
   copies (`foilCopy` in core/floors.js), proven by the same per-template
   tests (fair opening and tip line included: `COPIES` in
   tests/floors.test.js); act 3 tiers F5-F8. The act 3 boss stays a paper
   Crane arena until B1. Spec: docs/08-roadmap.md "Acts (D3)";
   conventions "Acts". Try it: `?mode=long&screen=act&act=3`.
2. **A3b Foil-only templates** (left from A3): new foil layouts where foil
   changes the answer (chapter 5's bar). A3's attempts (scaled-up NO
   TAKE-BACKS, single-cell edits of f5-sink) either failed or were won by
   a plain one-fold bridge; see OPEN-QUESTIONS "Foil act (A3)".
3. Then B0/B1, 3.0.0.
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
  - [ ] A4 Card act
  - [ ] B0 Design round: the act 3 boss; B1 builds it
  - [ ] 3.0.0 Long Fold

## Log (last 3; older in docs/PROGRESS-LOG.md)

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
