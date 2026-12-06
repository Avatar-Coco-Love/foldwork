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
V1 is done (PR 105): next is **V2 Verbs in runs** (docs/08-roadmap.md
"Fold verbs (D5)", build order 2; seams in CONVENTIONS "Rules engine").
After V2-V3, optional work, Claude's
pick of order:
1. More foil-only layouts (OPEN-QUESTIONS "Foil-only layouts (A3b)" says
   how they were found), and card-only ones.
2. Watch the full suite's time (~2.6 min on 4 cores at H4, ~3.1 expected
   with the verb proofs): if it passes ~4 min, shard the heaviest
   template proofs or cache their solves.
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
- [x] **Tutorial** (D4; docs/08-roadmap.md "Tutorial (D4)")
  - [x] D4 Design round: the tutorial (2.16.1) (PR 98)
  - [x] TU1 Tutorial engine, lesson player, lessons 1-3, title row (3.1.0) (PR 100)
  - [x] TU2 Lessons 4-6 (3.2.0) (PR 101)
  - [x] TU3 Lessons 7-10, Show me links, first-launch offer (3.3.0) (PR 102)
- [x] **H4 Health check** after 3.x (3.3.1) (PR 103)
- [ ] **Fold verbs** (D5; docs/08-roadmap.md "Fold verbs (D5)")
  - [x] D5 Design round: fold verbs (3.3.2) (PR 104)
  - [x] V1 Verbs engine: tuck, flip, pleat (3.4.0) (PR 105)
  - [ ] V2 Verbs in runs: shop, spirit screen, save codes (3.5.0)
  - [ ] V3 The verbs lesson (3.6.0)

## Log (last 3; older in docs/PROGRESS-LOG.md)

### PR 103: H4 Health check after 3.x (3.3.1)
- Fixes: a lesson's HUD label fits phones (`shortLabel`: the title alone
  on narrow portrait and short landscape; tall landscape wraps it); big
  boards keep their frame and a tall top-row stack on screen
  (`BOARD_EXTENT` in `computeLayout`); 568x320 captions fit unscrolled
  (all 102 demo steps); short portrait (320x568) lesson bars compact;
  the docked HUD row is 4 columns only in short landscape; the act/loop
  gate scrolls on short screens; a paused demo stops ticking frames. CLAUDE.md version scheme `3.x`.
- Audit: no dead code or unused imports; CONVENTIONS paths and symbols
  all real; telemetry types documented; lesson store and Long Fold stats
  safe with junk and older saves. Docs 02/03/04/05 caught up (materials,
  Long Fold, the Tutorial row, `foldwork.lessons`). Layout audit gains
  Long Fold and Tutorial screens: 1232/1232 clean. Playwright smoke (title, lesson, Short
  Run, Long Fold, puzzles, editor) at 390x844 and 1440x900: no console
  errors. Full suite 1278 tests in ~2.6 min on 4 cores.
  Decisions: OPEN-QUESTIONS "Health check (H4)". Changelog 3.3.1.

### PR 104: D5 Design round: fold verbs (3.3.2)
- Docs only: docs/08-roadmap.md "Fold verbs (D5)" (three verbs: Tuck,
  Flip, Pleat; one per run, once per floor, bought with scraps; build
  order V1-V3) and OPEN-QUESTIONS "Fold verbs (D5)". Decided on numbers
  from an engine prototype: re-proving every template's needs with each
  verb on, Flip and Pleat break none, Tuck breaks the key/plate lessons
  of 4 layouts (and their foil copies), so a verb gets an off list per
  layout (`VERB_OFF`). Changelog 3.3.2.

### PR 105: V1 Verbs engine (3.4.0)
- Tuck, Flip and Pleat in `core/fold.js` (`VERB_DEFS`, `fold.verb`):
  a tuck slides the side under (riders pinned, nothing covered), a flip
  lands stacks upside down, a pleat shifts the side one lane; verb paper
  forgets its crease. Turn rules `rules.verb` / `uses.verb` (once a
  floor), refusals 'buried', 'no-verb', 'verb-spent'; solver and hints
  (`noVerb` first pass); fold codes `t`/`f`/`l`. `core/verbs.js`:
  names, perks, `VERB_OFF` (tuck: f3-vault, f4-relay, f4-gatehouse,
  f6-drop), `applyVerb`; `run.verb` → `floorSetupFor`.
- Floor tests re-prove every template's needs with each verb (off list
  held to be really broken), arenas' lines with each verb. Preview marks
  (⤓ ⇅ ⇶, ghost and base per landing), pleat slide animation, three
  sounds, HUD verb button (V), "Tuck off here" tag, tray entry, fold
  history text, loadout `verb`. Dev param `?verb=`. Changelog 3.4.0.
