# Foldwork — Roadmap (beyond Phase 9)

Where the project goes after the build plan (`06-build-plan.md`). Stage 0
is done (1.0.0, PR 63), endless shipped as 1.1-1.4 (Stage 1's headline)
and Stage 2 as 2.0.0 (PR 75); the rest is not built yet, and nothing here
overrides `CLAUDE.md` or the locked decisions in `01-overview.md` until it
is moved into the build plan. Open decisions are in `OPEN-QUESTIONS.md`
("Roadmap"); settled ones in `OPEN-QUESTIONS-RESOLVED.md`.

## Why this direction
The game's strongest asset is the systems under the content, not the
content itself:
- **Deterministic rules** (seeded RNG, pure logic modules).
- **A solver** that proves a floor solvable.
- **Action logs that replay exactly** (`core/replay.js`, telemetry
  `floor.end`).
- **Runs that travel as text** (save codes, Challenge-a-friend links).

Most puzzle games would have to build all of that before they could offer
player-made levels or trustworthy leaderboards. Foldwork already has it,
so the roadmap leans on those systems.

## After 1.0: the plan
Set in the post-1.0 direction round (PR 64, OPEN-QUESTIONS "Post-1.0
direction", Claude's choice as creative lead). PR chunks in `PROGRESS.md`.

1. **1.1 Endless** (E1-E4; done, PRs 65-68): beat the Crane, keep going; floors from the
   whole pool, harder each loop, a twist picked at each loop. It reuses
   the 36 proven layouts, so it adds hours of play without new floors.
   Spec: "Endless mode" under Stage 1.
2. **Solver speed** (H1, a health chunk; done in PR 69, ~25% faster): the `reachField` speedup and
   faster key proofs (PR 58 audit). The editor's solver-gated sharing
   runs the solver on phones, so it comes before 2.0.
3. **2.0 Level editor and Puzzle mode** (Stage 2; done, PRs 70-75,
   2.0.0), from its own design round (D0: the level code, the editor
   screen, puzzle stars).
4. **Then, as 2.x** (designed in D1, PR 77: "2.x content (D1)"): ink
   and tack tiles, a new enemy, two relics, campaign chapter 3 and
   Puzzle of the Day streaks (the editor makes new pieces cheaper to
   author and prove), and 9c's balance pass whenever playtest data arrives.
5. **After 2.x** (designed in D2, PR 84: "After 2.x (D2)"): finish
   chapter 4 and a second Moth floor, a health check, then Stage 3's
   materials (Paper, Foil, Card) as level data, puzzle-first.
6. **Acts** (Stage 3, designed in D3, PR 90: "Acts (D3)"): the Long
   Fold mode, three acts (Paper, Foil, Card) of 6 floors and a boss,
   with a new final boss; 3.0.0.
7. **Later, with its own design round:** fold verbs (Stage 4; designed
   in D5, PR 104: "Fold verbs (D5)").
8. **Verbs in puzzles and the Fold Book** (designed in D6, PR 110:
   "Verbs in puzzles and the Fold Book (D6)"; built in PRs 111-115).
9. **Grades** (designed in D7, PR 116: "Grades (D7)"): a difficulty
   ladder for Short Runs built from endless's proven twists.
   **Parked:** fair competition (Stage 5).

## Stage 0 — Finish Phase 9 and ship 1.0
Work that doesn't wait on playtest data, in order (PR chunks in
`PROGRESS.md`, 9g onward):

1. **Diagonal shortcuts decision.** The Frog / Diagonal Crease cut
   `f5-press` from 10 turns to 3, `f3-ferry` 17 to 7, `f4-gatehouse` 20 to
   11. Decide before authoring more templates: the answer changes how
   every template is proven. **Settled 2026-10-18:** prove with
   diagonals too, and retrofit the three shortcut floors (OPEN-QUESTIONS
   "Content push").
2. **Template depth.** (Done in 9h: 36 templates, 4 per floor.) 15 floor templates across 8 floors (F1 and F7 have
   one each, F5–F8 two at most). Runs repeat by the third or fourth.
   Target: 3+ per floor, F7 first. The solver keeps each one cheap to
   prove. **Settled 2026-10-18:** 4 per floor, plus 2-3 Crane arenas;
   new spirits and endless with twists follow (OPEN-QUESTIONS "Content
   push").
3. **Offline play** (requirement, see below): the game opens and plays
   with no connection, and everything recorded meanwhile (play data,
   feedback) is sent once the device is back online.
4. **Send Feedback / Report a Bug**, through the same collector and the
   same offline queue, with a privacy note for free text. **Done in 9j**
   (0.9.9): Settings › About and the pause menu; a Privacy page in
   Settings › Data (docs/07-telemetry.md "Feedback").
5. **1.0 checklist.** Written down so Phase 9 has an end: telemetry
   consent at launch, feedback live, minimum templates per floor, device
   sign-off (phone, tablet, installed app, offline), balance pass from
   telemetry (9c). **Written and launched in 9k (PR 63, 1.0.0):** see
   "1.0 checklist" below.

### 1.0 checklist
Written in 9k (OPEN-QUESTIONS "1.0 checklist", Claude's choice as
creative lead). The launch bar is what a container can check; items only
the user can do are listed as waiting and don't hold the launch
(OPEN-QUESTIONS "Release order"). Checked 2026-11-29 on the 1.0.0 branch.

Launch bar:
- [x] **Tests.** Full `npm test` green (642 tests), CI green on the PR.
  Every template's lessons (`needs`) proven with diagonals, and again
  with each spirit's rules; the Crane arenas' stored lines win with
  every spirit; fair openings and tip lines replayed.
- [x] **Content minimum.** 4 templates on each of floors 1-8 (32) and 4
  Great Crane arenas (36 layouts); 6 enemies and the boss; 5 spirits;
  24 relics; daily seed; unlocks; Stats & History.
- [x] **Offline (hard rule 6).** `node tools/offline-check.js` passes in
  headless Chromium: the service worker caches the shell, the title and
  a floor run with the server down, nothing is sent offline, and the
  queue reaches the collector once back online, without duplicates.
- [x] **Storage in try/catch (hard rule 6).** Every `localStorage` access
  goes through a guarded `defaultStorage()`/`safeStorage()` and guarded
  reads and writes; in Chromium with `localStorage` throwing on access,
  the title, New Run and a floor play with no page errors.
- [x] **No external assets (hard rule 1).** No image, audio or font files
  except `share.png` (never loaded by the game); system font stack; no
  CDN. The only outside request is the telemetry collector; with
  telemetry off a session makes none (checked in Chromium).
- [x] **Input parity (hard rule 4).** In Chromium: a mouse drag and a
  touch drag (phone, 360x740) each fold; keyboard F + Enter folds, U
  undoes, arrows move, Space waits, Tab reaches controls with a 3 px
  focus ring.
- [x] **Accessibility basics (hard rule 8).** `tools/layout-audit.js`
  clean on all 15 device sizes, both text sizes and left-handed
  landscape, after one fix: the pause menu on a 320x568 phone clipped
  its first and last rows; it now scrolls. `tests/contrast.test.js`
  green. System reduced motion turns CSS transitions off and makes
  folds instant. (Phase 8e checklist: docs/04.)
- [x] **Performance (hard rule 7).** `tools/perf-audit.js` (CPU x4) runs
  every scenario with no page errors; its numbers are relative (software
  canvas), so the real check is a device (waiting, below).
- [x] **Telemetry consent at launch.** Decided: on by default, anonymous,
  with the "Share play data" switch and the Privacy page (OPEN-QUESTIONS
  "Telemetry consent at launch").
- [x] **Feedback live.** Send Feedback / Report a Bug in Settings › About
  and the pause menu, through the offline queue (9j); the collector is
  deployed and `collect` is on.
- [x] **Version.** Changelog 1.0.0, `sw.js` `VERSION` 1.0.0, the 1.x
  scheme in the changelog header (OPEN-QUESTIONS "Versions after 1.0").

Waiting on the user (doesn't hold 1.0):
- [ ] Device sign-off: `?fps=1` on a phone and a tablet, home-screen
  install, and offline on a real device (open once online, airplane
  mode, open from the home screen, play, send a feedback note, back
  online: it reaches the Sheet's `feedback` tab).
- [ ] Apps Script: paste the new `tools/telemetry-sheets/Code.gs`,
  redeploy, set `READ_KEY` (PROGRESS "Next up").
- [ ] Playtest data, then 9c (balance from telemetry) as a 1.x release.
- [ ] Great Crane playtest notes (9d).

### Offline play (requirement)
A player must be able to open the game, play full runs, send feedback
and change settings with no connection, for as long as they like. When
the device is back online, everything queued in that time is delivered,
oldest first, without the player doing anything.

Already in place (`src/telemetry/`): the event queue persists in
`localStorage`; a failed send keeps events for later; the queue flushes on
the browser's `online` event, on page hide, and on the next launch's first
event. Saves and meta progress are local.

Gaps to close (closed in 9i, 0.9.6, and feedback in 9j, 0.9.9:
docs/07-telemetry.md "Offline play"):
- **The game can't start offline.** No service worker caches the app
  shell (`index.html`, CSS, JS modules, manifest), so a home-screen
  install opens to a browser error without a connection. Add a service
  worker: cache on install, serve cache first, update in the background,
  and version the cache from `APP_VERSION` so a new release replaces it
  (the What's New flow already tells the player). Still no build step: a
  hand-written file list, checked by a test that every module imported
  from `src/main.js` is in it.
- **Page-hide beacons can drop events offline.** `navigator.sendBeacon`
  returns true when the browser accepts the request, not when it arrives,
  so events sent that way leave the queue even if the device is offline.
  Fix: skip the beacon (keep the queue) when `navigator.onLine` is false,
  and dedupe by event id on the collector (it already dedupes retries for
  6 h; make re-sends safe beyond that).
- **Long offline stretches lose their oldest events.** `maxQueue` is 500
  and drops the oldest. Size it for days of offline play (measure a real
  run's event count and bytes first), and when trimming, drop low-value
  events (`session.hide`, input noise) before `floor.end` and `run.end`.
  Feedback is never trimmed.
- **Flush on regaining focus**, not only on `online` (some browsers miss
  that event after sleep), with backoff so a dead endpoint isn't hammered.
- **Feedback** goes in the same persisted queue as its own event type,
  so it obeys the same offline rules. Settled: always sent, play data on
  or off (OPEN-QUESTIONS "Offline: does feedback follow 'Share play
  data'?"); built in 9j.

## Stage 1 — 1.x content (the existing backlog)
- Ink hazards and mirror tiles, with templates and relic interactions
  (D1, PR 77: ink and tacks instead; see "2.x content (D1)").
- Two more spirits: Crab and Heron (OPEN-QUESTIONS "New spirits"). Done
  before 1.0 (PRs 61-62).
- More relics and enemies; a second boss (parked in PR 64; settled in
  B0, PR 95: the Grand Mantis, act 3's boss, see "Act 3 boss (B0)").
- Endless mode: **1.1**, designed in E0 (PR 64), spec below. It uses the
  authored pool; a generator (Stage 3) can feed it later.

### Endless mode (1.1)
Designed in E0 (PR 64, OPEN-QUESTIONS "Endless design", Claude's choice
as creative lead). Rule for every choice here: **no floor may become
unwinnable.** Every template is proven winnable at 1 HP with no damage
taken, so pressure goes on the HP economy, offers, information and
enemy hits, never on fold charges or layouts (checked twists, E4, are
the one exception, and they are solver-checked per floor).

**Entering.** A won run (the Crane beaten) is banked as a win as today:
summary, stats, scraps. The win summary then offers **Keep folding**;
taking it reopens the same run as loop 2 (`run.endless = { loop,
twists }`, status back to `playing`). Daily runs end at the Crane (one
result per day, the same for everyone); normal and challenge runs may
continue (a challenge seed gives the same loops and twist offers).
Closing the game on the win summary forgoes it.

**A loop** is floors 1-9 again: rests on 4 and 7, a relic offer after
each floor, the Great Crane on 9. Loop 1 is today's run, unchanged
(same seeds, same floors). `run.floor` stays 1-9; the HUD reads
"Loop 2 · Floor 3".

**The curve (harder each loop).**
- Floor k of loop L (L ≥ 2) draws from the templates of floors
  k..min(8, k + L - 1), weight 1 each, and never repeats a template
  within the loop. So loop 2 floor 1 may be an F1 or F2 layout, loop 3
  floor 6 any of F6-F8, and from loop 8 every floor may be any F1-F8
  layout at or above its number. Floor 8 is always an F8 layout.
- Floor 9 picks a Crane arena other than the one the last loop had.
- Picks come from the run seed's own stream (`loop-<L>`), computed for
  the whole loop at once, so a loop is a pure function of seed and L
  (saves and challenge links need no extra state).
- Twists stack, one more each loop, so later loops add pressure on top
  of the harder layouts.
- Enemy HP, fold charges and the boss stay as they are.

**Twists.** At the start of each loop from 2 on (the screen after the
Crane), pick **1 of 3** twists you don't hold yet, from the run seed
(`twists-<L>`); fewer when fewer are left, none once all are held. The
same screen has **End here**, which ends the run as an endless finish
(no loss counted). Every twist is a burden; each held twist adds **+2
paper scraps per floor cleared**. Data-driven `TWIST_DEFS` (like
relics: `rules`, `setup`, `offer`, `cleared` hooks, and `excludes` for
spirits it would cancel).

| Twist | Effect | Safe because |
|---|---|---|
| Brittle Paper | No +1 HP for a floor cleared without damage | HP economy only |
| No Rest | Offers on floors 4 and 7 lose the rest option | HP economy only |
| Glass Heart | Max HP −1 (never below 1; HP capped to it) | Floors are won at 1 HP |
| Lean Offers | Relic offers show one fewer (never below 1) | Offers only |
| Sharp Teeth | Enemy hits deal +1 damage | A clean line exists on every floor |
| Quiet Spirits | The Hint button is off | Information only |
| Swarm (E4) | One more Scrap Mite on a free anchor | Solver-checked per floor |
| Foil (E4) | Flaps can't be lifted back (not offered to the Crab) | Solver-checked per floor |

E4's checked twists are solver-checked per floor variant at 1 HP; on a
floor where the twist leaves no clean win, it is off for that floor and
the HUD says so. As built (PR 68), the check is proven up front
(`core/twistTable.js`), not run at floor start: a failed search took
seconds (OPEN-QUESTIONS "Checked twists"). Foil also tries out Stage 3's
foil material.

**Ending.** Endless ends on a loss or on End here; either way the run's
endless result is recorded, not a second win or a loss. The summary
shows the deepest loop and floor, twists held, and the scraps earned
since the win: floors and fold kills as usual, +25 for each Crane beaten
again, +2 per floor per twist.

**Records.** Stats & History adds "Deepest endless: loop L, floor k"
(overall and per spirit). Telemetry: `run.end` carries `endless {
loop, floor, twists }` (dv bump) and the Privacy page says so.

**Saves.** `run.endless` is optional (older saves lack it: loop 1). Save
codes gain the loop and twist bits. Twist rule fields go into the
floor loadout, so replays and telemetry rebuild endless floors. No
existing rule changes, so no `LOGIC_VERSION` bump; new rule fields
default off.

## Stage 2 — Level editor and shareable puzzles (2.0)
The recommended big step: it turns existing systems into a feature and
makes content the game doesn't have to author.
- **In-game editor:** place tiles, creatures, keys, plates, exits; set
  charges and the spirit. Same input rules (mouse, touch, keyboard).
- **Solver-gated sharing:** a level can't be shared until the solver
  proves it, so every shared level is beatable. The proof's line is
  stored as the par and the hint source.
- **Levels as URLs**, like challenge links: compact encoding, no server,
  no accounts. Versioned by `LOGIC_VERSION`.
- **Puzzle mode:** a hand-made campaign outside the roguelike, with par
  fold counts and stars, and a "Puzzle of the Day" beside the daily seed.
- Editor-made levels stay in Puzzle mode and level links; the roguelike
  pool only takes templates added in a PR with the usual proofs, which
  may start from a good editor level (OPEN-QUESTIONS "Editor levels in
  the template pool").
- Settled for 2.0 (PR 64): it is the 2.0 headline ("2.0 headline");
  level codes carry `LOGIC_VERSION` and are re-proven on load
  ("LOGIC_VERSION policy"); levels stay in `localStorage` as codes
  ("Storage for levels and replays").

### 2.0 design (D0)
**Shipped** as 2.0.0 (PRs 71-75, 2026-11-30); details settled while
building are in OPEN-QUESTIONS "Level model details" through "Puzzle of
the Day details".
Designed in D0 (PR 70, OPEN-QUESTIONS "Level editor design", Claude's
choice as creative lead). Everything reuses the floor engine: a level
becomes `createFloorState` options, plays on the floor screen, and is
proven by the same solver.

**The level.** Plain data (`core/level.js`):
`{ w, h, cells, charges, spirit, title, line }`.
- Size 4-7 by 4-7 (the roguelike uses 5-7 square). Each cell has a
  **height** 1-3 (paper thickness; lower layers are plain floor, as
  `thick()` builds them), a top **tile** (floor, wall, void, lock,
  exit, plate 1-3, gate a-c), an optional **key** and an optional
  **creature**: the player (exactly one), Scrap Mite, Paper Wasp, Card
  Brute, Creaseling, Lockjaw, Spore Bloom. No Great Crane (its arenas
  and phases are boss-only) and no relics.
- `charges` 0-9; `spirit` none or any spirit (its rules and HP apply,
  so a Frog level is proven with diagonals).
- `title`: up to 20 characters from A-Z, 0-9, space and `-'!?.,`
  (6 bits each; nothing else can be typed, and it is shown as text).
- `line`: the proof's winning line (replay codes), stored so a level
  opens instantly: replaying it is the check, and it gives the par and
  the Hint button's source.
- Lint (blocks proving, says why in words): one player, at least one
  exit, every gate's plate exists, the player not on a hole, a creature
  only on footing; from L1 also the player not on the exit and a key
  only on footing.

**Level codes.** `FL-` then the save codes' Crockford base32 in groups
of four, same forgiving reading and CRC-10. Bits: version 4 |
LOGIC_VERSION 6 | w-4 2 | h-4 2 | charges 4 | spirit 3 | title length 5,
6 per character | per cell, row-major: 1 bit plain (height 1 floor,
nothing on it), else height 2, tile 4, key 1, creature 3 | line length
6, then per action 3 bits (move ×4, wait, fold, undo) and a fold adds
axis 2 (v, h and the two diagonals), index 4, side 1 | CRC 10. A typical 6x6 level with a 15-step
line is about 60 characters; the cap (7x7, all cells special, 60
actions, 20-character title) is 261 (L1, PR 71: the D0 estimate said
about 200; OPEN-QUESTIONS "Level model details"). Links: `?level=CODE`.
Decoding is strict (bounds, CRC, lint): a bad code says "This level
code doesn't read" and never half-loads.

**Versions.** A code made under an older LOGIC_VERSION is re-proven on
load (OPEN-QUESTIONS "LOGIC_VERSION policy"): the stored line is
replayed first; if it no longer wins, the solver runs (editor caps, in
the worker); winnable plays with the new par, else "Made for an older
version of Foldwork".

**The editor screen** (title row "Level editor"). Phone portrait first:
the board on top (the game renderer), a tool palette below, a bar at
the bottom.
- Tools (buttons at least 44px, icon and label, never colour alone):
  Floor, Wall, Void, Exit, Lock, Key, Plate (tap again cycles 1-3), Gate
  (cycles a-c), Thicker, Thinner, Player, the six enemies, Eraser (back
  to height-1 floor).
- Mouse and touch: tap or click a cell to paint; a drag paints every
  cell it crosses (Pointer Events). Keyboard: arrows move a cell cursor,
  the map letters pick tools (`. # o E L k 1 a @ m W B C J S`, `+`/`-`
  for height, `x` eraser), Space or Enter paints, `Z`/`Y` undo/redo
  (50 steps), `T` test-plays.
- Bar: Size (w, h), Charges, Spirit, Test play, Prove & share, Menu.
  Test play opens the level on the floor screen (not part of a run);
  Back returns to the editor with the level as it was.
- Saved levels: up to **50** codes in `localStorage`
  (`foldwork.levels`, about 15 KB at the cap), listed with title, size
  and whether proven. Editing a proven level clears its proof.

**Solver-gated sharing.** Prove & share runs `solve` in the hint worker
(module worker, off the main thread) with the editor caps (40000
states, 40 turns, the level's own HP and spirit rules), with a progress
note and Cancel. Won: the line is stored, the par shown, and Share /
Copy code appear. Capped: "Too big for the solver: try fewer pieces or a
smaller board" (a level the solver can't prove can't be shared).
Unsolvable: "No way to win yet". Only proven levels get a code to share
(an unproven one can still be saved and test-played).

**Puzzle mode** (title row "Puzzles"), outside the roguelike: no
relics, no run HP, no scraps.
- **Stars** per level, from the proof line's pars: ★ cleared, ★ in no
  more folds than par, ★ in no more turns than par. Best stars per level
  in meta (`meta.puzzles`, keyed by level code hash).
- **Campaign:** hand-made levels in `core/puzzles.js` as level codes,
  in chapters of 6; each level opens the next. 2.0 ships 12 (two
  chapters: folding and keys, then enemies), each proven in the tests
  with its stored line and a fair opening.
- **Puzzle of the Day:** one of the 114 proven template variants, picked
  by date (`potd-<YYYY-MM-DD>` stream), with no relics, the spirit
  picked by the same stream (any, not just unlocked ones), and pars from
  a precomputed table (`core/parTable.js`, built by a tool like
  `twist-table.js`). The same puzzle on every device, beside the daily
  run on the title.
- Levels from links play in Puzzle mode too (stars kept the same way).

**PR chunks** (PROGRESS.md):
- L1 `core/level.js`: model, `levelSetup`, lint, level codes (encode,
  strict decode), tests. No UI.
- L2 Editor screen: palette, paint (mouse, touch, keyboard), undo/redo,
  size, charges, spirit, saved levels (cap 50), Test play.
- L3 Prove & share: worker proof with progress and Cancel, par, share
  link and copy, `?level=` links, re-prove on a newer LOGIC_VERSION.
- L4 Puzzle mode: Puzzles screen, stars in meta, the first 12 campaign
  levels (proven in tests).
- L5 Puzzle of the Day with the par table; the 2.0.0 release.

## 2.x content (D1)
Designed in D1 (PR 77, 2026-11-30, OPEN-QUESTIONS "2.x content design",
Claude's choice as creative lead). Two tiles, one enemy, two relics,
campaign chapter 3, Puzzle of the Day extras. Rule for all of it: **no
existing floor, line or code changes meaning**, so no `LOGIC_VERSION`
bump until a chunk changes an existing rule (none planned). Each piece
is plain data plus a rule hook, as the conventions say.

**Ink** (tile, T1). A wet blot. The hazard that can't be covered.
- Walkable. A creature takes 1 damage when it **steps onto** ink, or
  when the top layer under it **becomes** ink (see soaking). Standing
  on ink, or riding an ink layer through a fold, does no more damage.
- **Soaking:** plain paper soaks ink up. When a fold lands a stack on
  ink, its layers turn to ink from the bottom up while they are plain
  floor; the first other tile (wall, plate, lock, gate, exit, void)
  stops it and covers the ink. So floor folded onto ink stays a hazard
  (unlike a void, which floor covers), but a wall or plate covers it.
- Stains stay: a stained layer folded away (lift, later fold) is ink.
  Free undo restores the board as before (snapshot), stains included.
- **Enemies avoid it:** walkers never step onto ink (it is not footing
  for their paths; with no other way they wait). Creaseling slides stop
  before it. Spore Bloom never sprouts on it. Wasp lanes pass over it.
  So ink hurts enemies only through folds, which is the point: fold a
  Mite onto ink, or fold plain paper under it.
- Drawn as a dark blot with drips and a droplet glyph (never by color
  alone); the fold preview marks cells that would soak.
- Level code: appended to `LEVEL_TILES` (5 free codes). Editor tool,
  How to Play line, tutorial hint on first sight.

**Tack** (tile, T2; built in PR 79, OPEN-QUESTIONS "Tack details"). A brass paper fastener. Mirror tiles are dropped
for it (a mirror only mattered to Wasp lanes; a tack changes folding).
- A tack **holds its sheet to the table**: in any fold or lift, the
  tack's layer and every layer under it stay on their cell (like a
  clipped cell). Layers above it move as usual. A creature or key
  standing on an uncovered tack stays put while the rest of its side
  folds.
- Walkable, otherwise plain floor. Paper can land on it; that paper is
  free to move again later.
- The preview shows held cells (a tack mark, nothing moves from them);
  the fold's mirror cells receive nothing from a held cell.
- Level code: appended to `LEVEL_TILES`. Editor tool, How to Play line,
  hint on first sight.

**Campaign chapter 3** (C3; built in PR 80, OPEN-QUESTIONS "Chapter 3 details"): six levels on ink and tacks (first blot,
soaking, covering with a wall, a tacked Mite, a tacked exit row, a
finale). Chapter 2's 2-3 (a second void drop, the same idea as 2-2) is
replaced with a Creaseling level (steer its slide with the crease).
Stars are keyed by the level, so the old 2-3's stars stay in meta but
no longer count; the new 2-3 opens as 2-2 does.

**Roguelike floors and relics** (F1; built in PR 81, OPEN-QUESTIONS "F1 details"): four new templates, one each on
floors 5-8 (ink on 5 and 7, tacks on 6 and 8), proven like every
template (`needs`, fair openings, tip lines), then the twist and par
tables re-run. Two relics, both of which only help (so no floor proof
can break): **Blotting Paper** (common: ink never hurts you) and
**Wet Ink** (uncommon: an enemy hurt by ink takes 1 more). Appended to
`CODE_RELICS` (6 bits, 24 used).

**Puzzle of the Day extras** (P1; built in PR 82, OPEN-QUESTIONS "Puzzle of the Day streak"): a **streak** (consecutive UTC days
with the day's puzzle cleared; shown on the title row and the Puzzles
screen, best streak in Stats) and **the last 7 days** on the Puzzles
screen, each playable for stars. A past day is this version's pick for
that date (a template added since may change it); only the day itself
counts toward the streak.

**Paper Moth** (enemy, M1; built in PR 83, OPEN-QUESTIONS "Moth details"). 1 HP; moves like a Scrap Mite but **flies**:
voids and ink don't affect it (it crosses voids, can't be void-dropped,
takes no ink damage). Answer: pin it or bump it. `LEVEL_CREATURES` is
full (3 bits), so level codes get a new version with 4-bit creatures
(older codes keep reading). One template on floor 7 or 8 and a campaign
level.

**Order:** T1 Ink (2.1.0) → T2 Tack (2.2.0) → C3 chapter 3 (2.3.0) →
F1 floors and relics (2.4.0) → P1 streaks (2.5.0) → M1 Moth (2.6.0).
Tiles before content, so the editor and solver can prove the levels.

## After 2.x (D2)
Designed in D2 (PR 84, 2026-12-01, OPEN-QUESTIONS "After 2.x direction
(D2)", Claude's choice as creative lead). Finish the 2.x content first
(it is half-built: chapter 4 has one level), take a health check, then
start Stage 3 with **materials as level data**, puzzle-first, and only
then design acts.

**Finish 2.x:**
- **C4 Campaign chapter 4** (2.7.0; built in PR 85, OPEN-QUESTIONS
  "Chapter 4 details"): chapter 4 "Paper Moths" gets its
  other five levels (c4-2 to c4-6): a moth over ink (it isn't hurt;
  paper folded under it still soaks), a void folded onto a moth (it
  rises, not falls), a moth and a Mite side by side (the drop that
  kills one misses the other), a tacked moth, and a finale. Built with
  the campaign tool like chapter 3; codes are level code version 2.
- **F2 Second Moth floor** (2.8.0; built in PR 86 as `f8-roll`,
  OPEN-QUESTIONS "F2 details"): one template on floor 8 with a moth
  (proven like every template: fair opening, tip line, twist and par
  tables re-run). 42 templates.
- **H3 Health check** (2.8.x): test run time, the solver, the docs.

**Stage 3, part 1: materials** (3.0 is the stage's headline and ships
with acts; materials come first as 2.9 and on):
- A **material** is a property of a floor or level (`material`, default
  `paper`), data in `MATERIAL_DEFS` (`core/materials.js`): each entry
  maps onto turn rules and fold checks, as twists and relics do.
- **The 3.0 list: Paper, Foil, Card.**
  - **Paper:** today's rules.
  - **Foil:** folded flaps can't be lifted back. It reuses the Foil
    twist's `noLifts` rule as-is. Free undo stays (it is the
    preview's safety net and an accessibility promise, not a lift).
  - **Card:** folds only along **scored lines**. A card level lists its
    scored lines (`scores`: crease keys, straight or diagonal); the
    board draws them as dashed score marks (shape, not color); the
    preview only offers those creases. Lifts follow the same line, so
    they stay legal.
  - **Washi** (translucent, buried layers readable) is dropped as a
    material: it changes no rule. If stacks prove hard to read, a stack
    peek is a UI chunk for every material.
  - **Silk** (folds slide, carrying creatures further) is parked: it
    overlaps the Creaseling's slide and needs new fold animation; it is
    revisited with fold verbs (Stage 4).
- **X1 Materials engine** (2.9.0; built in PR 88, OPEN-QUESTIONS
  "Materials engine (X1)"): `MATERIAL_DEFS`, `material` and
  `scores` on levels and templates, level code version 3 (material and
  scores; older codes keep reading, `codeVersionFor` keeps paper levels
  on their code), editor tools (material picker, score a crease), the
  solver and hint search only try legal creases, How to Play lines.
- **X2 Campaign chapter 5 "Card and Foil"** (2.10.0; built in PR 89,
  OPEN-QUESTIONS "Chapter 5 details"): six levels, four card and two
  foil; each needs its material (as paper it can't be won, or wins by a
  line the material refuses).
- **D3 Design round: acts** after X2 (done in PR 90: "Acts (D3)" below):
  act length, which floors and bosses each act gets, and the long mode
  beside Short Run.

## Acts (D3)
Designed in D3 (PR 90, 2026-12-03, OPEN-QUESTIONS "Acts (D3)", Claude's
choice as creative lead). Settles the roadmap's act-length question.

**The mode.** A new mode, **Long Fold**, beside Short Run (a title row;
Short Run, the daily seed and endless stay exactly as they are). It
unlocks after the first Great Crane win, like endless's Keep folding.
Spirits, relics, scraps and save codes work as in a Short Run.

**Three acts, one material each, in this order:** Paper, Foil, Card.
Paper first (the rules every player knows), Card last (it removes the
most choices, so it reads as the hardest).

**Act length: 6 floors and a boss (21 floors in all), about 35-45
minutes.** A Short Run's 9 floors take 10-15 minutes; three full Short
Runs back to back would be 45+ minutes and repeat the whole pool. Each
act's offers have a rest option after floors 3 and 6 (as 4 and 7 now).
Between acts: +2 HP (not a full heal) and a relic offer.

**Floors.** Act k, floor j draws a template of tier
`min(8, j + 2(k - 1))` (act 1: F1-F6; acts 2 and 3: F3-F8), never one
used earlier in the run where another is left, from the act's own
stream (`act-<k>`), as endless picks loops. A template carries
`material` and, for card, `scores` (absent: paper):
- **Paper act:** today's templates.
- **Foil act:** today's templates already proven on foil (the twist
  table's Foil column: 38 of 42 win without lifts), plus new foil
  templates where foil changes the answer (chapter 5's bar: as paper they
  win by a lift). A template the act uses is proven with foil rules
  (needs, fair opening, tip line).
- **Card act:** card versions of today's templates: `scores` chosen by a
  tool (`tools/score-template.js`) from the template's proven lines (the
  creases a solution uses, plus decoys), then proven like any template.
  Template flips map scores (flipH: v i → w-i, d ↔ a; flipV: h i → h-i,
  d ↔ a).

**Bosses.** Act 1: the Great Crane, as today. Act 2: the Great Crane in
new foil arenas (no current arena wins without lifts; the Crane's own
folds obey foil too). Act 3: **a new boss** (the parked second boss),
designed in its own round (B0). Long Fold ships only with it.

**Build order (PR chunks in PROGRESS.md):**
1. **A1 Acts engine** (done in PR 91, 2.11.0; OPEN-QUESTIONS "Acts
   engine (A1)"): `core/acts.js` (pure: `actPlan(seed, act)`,
   floors and bosses per act), `run.act` (optional: older saves are Short
   Runs), save code fields, the act screen between acts; behind a dev
   param (`?mode=long`) until 3.0.0.
2. **A2 Template materials** (done in PR 92, 2.12.0; OPEN-QUESTIONS
   "Template materials (A2)"): `material` / `scores` on `FLOOR_TEMPLATES`,
   flips map scores, `checkFloor` / NEEDS / FAIR_OPENINGS / TIP_LINES
   and the twist and par tables read the material.
3. **A3 Foil act** (done in PR 93, 2.13.0; OPEN-QUESTIONS "Foil act
   (A3)"): foil copies of 21 foil-proven layouts (every act-2 tier), the
   Crane's folds bound by foil, foil arenas from f9-crane and f9-roost
   (both win without lifts after all: the twist table's search had hit
   its cap). New foil-only layouts moved to A3b, before or after A4.
   **A3b** (done in PR 97, 2.16.0; OPEN-QUESTIONS "Foil-only layouts
   (A3b)"): two foil-only layouts, `f4-perch` and `f5-hem`; PR 109
   adds `f4-fence` and `f6-postbox` (OPEN-QUESTIONS "More foil-only
   layouts").
4. **A4 Card act** (done in PR 94, 2.14.0; OPEN-QUESTIONS "Card act
   (A4)"): `tools/score-template.js` and 18 card copies of F5-F8 layouts
   (act 3 draws F5-F8: `actTier`; every tier has card floors); the boss
   stays a paper Crane arena until B1.
5. **B0 Design round: the act 3 boss** (done in PR 95, 2.14.1;
   OPEN-QUESTIONS "Act 3 boss (B0)"): the Grand Mantis, spec in "Act 3
   boss (B0)" below; then **B1** builds it (done in PR 96, 2.15.0;
   OPEN-QUESTIONS "Grand Mantis (B1)").
6. **3.0.0 Long Fold** (done in PR 99; OPEN-QUESTIONS "Long Fold
   (3.0.0)"): the title row, unlock, stats (best act reached),
   telemetry (`run.start` / `run.end` carry the mode; dv bump; Privacy
   page), How to Play lines.

## Act 3 boss (B0)
Designed in B0 (PR 95, 2026-12-04, OPEN-QUESTIONS "Act 3 boss (B0)",
Claude's choice as creative lead). The parked second boss (PR 64),
unparked by D3 for act 3 of Long Fold. B1 builds it in one PR.

**The Grand Mantis** (kind `mantis`). A praying mantis cut from card
stock: it never folds the floor. Its blades **cut score lines** into the
card, and only a fold along one of its own cuts can hurt it. Where the
Crane is the fold you dodge, the Mantis is the line you're handed: every
slash you step away from becomes your weapon, for a while.

### Rules (deterministic; core/boss.js beside the Crane, ai `mantis`)
- **Def:** `mantis: { hp: 6, ai: 'mantis', fixed: true, boss: { phases:
  3, hit: 2, bump: 0, startle: false, sheet: true, cut: { damage: 1, cap:
  3, wake: 2, smooth: 2, quick: 3 } } }`. 6 HP, three phases of 2 HP,
  three hits, as the Crane, so a fight runs about as long. Never walks.
- **Wake:** for its first 2 enemy phases (`wake` counts down) it only
  unfolds itself; its first mark is on enemy phase 3, its first cut on 4.
  (That is what lets its arenas pass FAIR_OPENINGS: its slash follows
  you, so a waiting line would be hit by turn 2.)
- **Mark (raise blades):** on a mark beat it marks one straight crease
  line, as a score key in its `mark` (`'h3'`: no side, unlike the
  Crane's `'h3a'`, so the Crane's `markFolds` reads it as none): the
  crease bordering your cell on its side, along the axis where you are
  farther apart (ties: across rows, `h`). In words: "it slashes the line
  between you and it". Once marked the line is locked.
- **Cut (next beat):** the marked line is cut. Every creature but the
  Mantis on the top layer of a cell touching the line (both sides, the
  full board length) takes `cut.damage` 1, as a hit (blockable: Folded
  Shield, Laminate). Then the line joins its **cuts** (`cuts`, score
  keys joined by `+`, oldest first). A line already cut is just cut
  again (it moves to newest). At most `cap` 3 cuts: a fourth heals the
  oldest. One step away from the line dodges it; a step along it or
  across it doesn't.
- **Cuts are scores:** a cut folds like a scored line (either side, on
  any material; on card it is added to `rules.scores` for every reader;
  on paper, where everything folds already, it only marks the weapon).
  The arena's own scores are never touched.
- **Only its cuts hurt it:** a player's fold **along one of its cuts**
  whose landing puts paper on its cell while it stands on top deals
  `boss.hit` 2 (pocket folds along that line too). The cut is spent
  (removed: "the score tears through"), and it cuts itself free and
  flees to `fleeSpot` (the free footing farthest from you by walking),
  mark cleared, as the Crane flees.
- **Any other fold that lands on it:** it **slices through** and stands
  on top of the landed stack (coverEffect `'slice'`, event `rise`, the
  Moth's preview cue), no damage, mark kept. If the landing carries a
  rider onto its cell (no room above), it is pinned, as the Crane is
  (can't act, mark cleared) until the paper lifts. Its arenas have no
  voids (a test asserts it), so the Crane's void drop never comes up.
- **Bump:** it parries: no damage, no flight (event `parry`), and your
  action is spent. Unlike the Crane, you can't bump it into place; it
  only moves when hit.
- **Phase 1** (6-5 HP): mark, cut, mark, cut (every other enemy phase).
- **Phase 2** (4-3 HP), `smooth`: on each mark beat, if one of its cuts
  threatens it (some valid fold along it, either side, would land paper
  on its cell), the oldest such cut is also tagged (`smooth`, a score
  key); on the cut beat that cut is smoothed away first, then the new
  line is cut. You get exactly one action to use a threatened cut.
- **Phase 3** (2-1 HP), `quick`: it stops resting. Each enemy phase it
  cuts its marked line, then marks the next one (aimed where you stand
  then, smooth tag included), so a cut comes every turn; you still get
  one action between a mark and its cut.
- **Fresh sheet** (def `sheet`, reused): a hit that starts a new phase
  lays the arena flat as it began, and every cut heals (cuts, mark and
  smooth cleared). Then it flees.
- Its fight is won when it reaches 0 HP (`win(s, 'boss')`), as the
  Crane's.

**Why these rules.** Card's rule is "only scored lines fold"; the Mantis
makes that rule the fight: it writes new scores, it smooths the ones
that threaten it, and the arena's own scores are for getting into place.
It never folds, spawns nothing and can't be bumped about, so nothing of
the Crane's toolkit carries over except fleeing, phases and the fresh
sheet (the seams B1 reuses). Its slash tracks you, so the puzzle is
geometry: a cut lies next to you, and your side of it must reach over
onto the Mantis. Stand close and the cut lies close to it, but its next
slash comes sooner; stand far and you can't fold far enough.

### Arenas
- **Two card arenas** (as foil has two): `f9-mantis` (the hall) and
  `f9-thicket` (walls), new templates of their own (not copies: no paper
  layout to share), `floor: 9`, `material: 'card'`, `scores` of 2-4 lines
  for getting about (never enough to reach the Mantis's start), 7x7,
  7 charges, **no voids** (a test asserts it), one Mantis, no exit. You
  start in a nook (a wall on the Mantis's side, as the Crane arenas).
  They count toward Layouts found (two more layouts) and stay out of the
  Puzzle of the Day (floor 9, as the Crane's).
- **Act 3 draws them:** `actOptions(3, 9)` finds the card arenas, so act
  3's plan has no `paper` floors; the act screen's "The boss arena is
  still plain paper." line goes, and it says what waits: "At the end:
  the Grand Mantis." Short Run, endless and acts 1-2 keep the Crane.
- **Proven like the Crane's** (tests/floors.test.js): each carries a
  stored `line` (a beam or breadth-first search finds it; one variant),
  held to every arena test, which B1 makes boss-generic (find the boss
  by `bossIds`, not `'crane-0'`; `quickBossWin`'s bound reads the def's
  `hit`, and its "must hit" turns try only folds along a cut that land
  on its cell): the line wins at 1 HP with no hit, a broken line fails,
  no win without folds, no clean win in 6 turns (5 with diagonal
  creases; wake and the cut rhythm make this hold by a wide margin),
  the spirits' lines (SPIRIT_RULES: Heron's pin damage and Sharp Edge
  never touch a boss), FAIR_OPENINGS (wake) and TIP_LINES (its tip's
  events: `cut`, `damage`, `flee`, `sheet`, `death`; never `damage` on
  you). The twist table is re-run for the two ids; the par table is
  unchanged.

### Telegraph, look and sound
- **Look** (`CREATURE_SHAPES.mantis`, render/creatures.js, boss size):
  upright in profile, a triangle head with two round eyes, a long
  thorax, and two folded forelegs drawn as zigzags (the blades); score
  dashes across its body. Told from the Crane by shape (zigzag blades
  and a triangle head, no wings), never by colour. Pose `raised` (blades
  up) while it has a mark. Phase pips as the Crane.
- **Mark:** the marked line drawn as a solid sawtooth (the Crane's is
  dashed), with small teeth on the edges of the cells touching it,
  pointing at the line: the cells the slash hits. No glyph needed: the
  shapes read.
- **Cuts:** solid ink lines with a slit notch at each end, so they read
  apart from the arena's dashed scores and from each other by pattern; a
  cut tagged to smooth carries a small wave (`~`) at both ends.
- **Fold preview / status** (`bossForecast`): a fold along a cut that
  lands on it shows the hit (the Crane's drop cue) and the status says
  "cuts the Mantis"; another fold landing on it says "the Mantis slices
  through"; standing on a cell the marked slash touches says "its slash
  will hit you" (else "its slash will miss you").
- **Sound** (Web Audio, `audio/sounds.js`): `whet` for a mark (a short
  highpass noise sweep up, like a blade on a strop, with a thin sine
  ping); `slit` for a cut (a fast bandpass noise burst falling in pitch,
  a dry paper slit, plus a click); `parry` (two quick triangle ticks);
  `smooth` (a soft lowpass noise swish). The hit reuses `tear`; the boss
  music mood is the Crane's.
- **Motion:** a cut plays as a fast stroke along the line (durations via
  `ctx.motion()`); with reduced motion, the line just appears.

### Hints, accessibility, stats, telemetry
- **Hints** (`HINTS`, the arenas' `hints`): `mantis-telegraph` (start:
  "The Grand Mantis never folds. Its blades cut the card: it marks the
  line between you and it, and cuts it next turn, hitting anything
  touching the line. Step away from the line."), `mantis-cut`
  (event `cut`, the first: "Its cut is a scored line now, and only a
  fold along its own cut can hurt it: fold your side over onto it."),
  `mantis-slice` (event `rise` on it: "Folds along other lines don't
  hurt it: it slices through and stands on top."), `mantis-smooth`
  (event `mark` with a smooth tag: "Hurt, it smooths away a cut that
  could reach it, one turn after it marks it with a wave. Use it now."),
  `mantis-quick` (phase 3: "Badly torn, it cuts every turn."),
  `mantis-sheet` (event `sheet`: the fresh sheet, cuts healed).
- **Accessibility:** everything is told by shape and words (pattern of
  lines, teeth, waves, the status text); the slash cells take no colour
  of their own. Keyboard fold stepping (`foldOptions().scores`) and the
  drag snap include its cuts (they read the live scores); touch targets
  unchanged.
- **Stats:** a new `mantis` count ("Grand Mantis beaten"; older stats
  read 0). Long Fold counts acts 1-2 bosses as Crane wins and act 3's as
  a Mantis win (A1 counted all three as Crane wins until B1). Scraps
  unchanged ("Act bosses"). The game has no achievements; Layouts found
  gains the two arenas.
- **Telemetry:** no new event type and no `dv` bump: `floor.start` /
  `floor.end` already carry `templateId`, which names a Mantis arena.
  3.0.0's run events with the mode come as planned.

### Saves, replays, LOGIC_VERSION
- **No LOGIC_VERSION bump:** nothing the Crane, any enemy or any floor
  already does changes; new rules apply only to the new creature, which
  no level code can hold (it is not in `LEVEL_CREATURES`), and no stored
  line or replay meets it before B1.
- **No save code change:** the Mantis's fields (`mark`, `smooth`,
  `cuts`, `wake`, all primitives) rebuild from the action log; no new
  action type. Its fields go in the solver's `creatureKey`.
- A `?mode=long` dev save sitting at act 3's boss before B1 gets the new
  arena on Continue (the plan changed, so the floor restarts), as A3.

### B1 build checklist (one PR, 2.15.0; done in PR 96, OPEN-QUESTIONS "Grand Mantis (B1)")
1. `CREATURE_DEFS.mantis` (+ `createCreature` sets `mark`, `smooth`,
   `cuts`, `wake`); `ENEMY_AI.mantis` → `planMantis` in core/boss.js
   (plans `wait` / `mark` / `cut`, never mutates); `mantisLine(me,
   player)`, `cutsOf(creature)`, `threatens(board, me, key, rules)`.
2. turn.js: `runEnemies` handles the `cut` plan (`mantisCut`: smooth,
   damage, add, cap; phase 3 marks again); `resolveFold` takes the fold
   (`opts.fold`) so a cut-line landing on the Mantis is a hit
   (`bossHit`, shared with `bossDrop`'s phase/sheet/flee path), else
   coverEffect `'slice'`; a bump on it is `parry`; `freshSheet` heals
   cuts.
3. Live scores: one helper (`liveScores(state)`: `rules.scores` plus the
   boss's cuts, or null on paper) read by `foldCheck`/`scoreAllows`, the
   fold gesture and keys, the renderer's `scene.scores` plus a `cuts`
   layer, and the solver: `candidateActions` lists every straight line
   when a Mantis is on the board and `act`'s check refuses the unscored
   ones (its list is built once per search today).
4. Render: Mantis shape and pose (creatures test), sawtooth mark and
   teeth, cut lines and waves, preview hit/slice cues, status texts.
   Audio cues. Hints.
5. Arenas `f9-mantis`, `f9-thicket` with stored lines and tips; tests
   made boss-generic (above) plus `mantis.test.js` (each rule above,
   phases, cap, smooth, quick, sheet, parry, slice, a pinned Mantis);
   FAIR_OPENINGS, TIP_LINES; twist table re-run.
6. Acts: act 3's plan uses the arenas (no paper fallback); act screen
   text; stats `mantis`; How to Play line for the Mantis (3.0.0's How to
   Play pass can extend it); docs/03-content.md gets a "Boss: The Grand
   Mantis" section; CONVENTIONS line for the seams.

## Tutorial (D4)
Designed in D4 (PR 98, 2026-12-05, OPEN-QUESTIONS "Tutorial (D4)",
Claude's choice as creative lead), from the user's ask: a tutorial mode
that walks you through each thing the game asks of you and shows it
being done, with the visuals and words to match. Built in three PRs,
TU1-TU3 (checklists below); all done in PR 102 (3.3.0).

**What it is.** A **Tutorial** row on the title screen opens a list of
ten short **lessons** (about 20-40 seconds each; two to four minutes
for the first six). Each lesson is one idea on a small purpose-built
board, in two beats: **watch, then try.**
1. **Watch:** the lesson's demo line plays on the real board, through
   the real rules and the real turn animations, with a **ghost hand**
   drawn on the canvas doing each input (a tap, a drag, key presses)
   and a caption saying what it does and why. Controls: Pause / Play,
   Step (one action), Replay, and **Your turn** (skip ahead).
2. **Try:** the board resets and the player does it. **Any line that
   reaches the part's goal passes** (the goal is checked on the game
   state after each action, never by matching the demo's moves). Undo
   works as on any floor; **Watch again** replays the demo; **Reset**
   starts the board over; losing all HP just resets it ("Try again").
   The Hint button replays the demo (the step search answers "reach the
   exit", which some goals aren't).

A lesson may have up to two **parts** (two boards, each watched then
tried). Passing a lesson ticks it in the list and offers **Next lesson**.
Lessons are open in any order; none is required, ever.

**Nothing else changes:** floors 1-2 keep their guided hints, the hint
cards stay, Short Run starts as before. The tutorial is the place to
*see* the rules done; hint cards stay the place they're *told* in play.

### The lessons
Boards are `core/maps.js` map rows (the same letters as `parseMap` and
`tools/puzzle-campaign.js`), not level codes: a level can't hold a Great
Crane or a Grand Mantis, rows read at a glance in review, and parsing is
deterministic (no seed: no part has randomness). Extra fields: `under`
(layer grids, as maps), `on` (the tile under a creature or key, as the
campaign tool; `_` floor), `charges`, `material` / `scores`. HP is the
player's default (3). Demo lines are replay codes (core/replay.js);
every one below was replayed in D4 and reaches its goal at full HP, and
the solver finds a goal line from each start. Captions are plain and
short, and name things by shape and words, never by colour alone ("the
dashed line", "the hatched tiles", "the ↺ tag"). The *how* line of
each step (drag, tap, keys) is generated, not written per lesson (see
"Input parity").

| # | Lesson (id) | Part: board rows (top first) | Charges | Demo line | Goal |
|---|---|---|---|---|---|
| 1 | Walking (`walk`) | `. . E .` / `. # # .` / `. . . .` / `. @ . .` | 0 | `u l u u r r` | exit |
| 2 | Your first fold (`fold`) | `. . E .` / `. . . .` / `o o o o` / `. . . .` / `. . @ .` | 1 | preview `fh1b`, cancel; `fv2b z fh2b u` | exit |
| 3 | Ride and lift (`lift`) | `E . o . .` / `. . o . .` / `o o o o o` / `. . o . @` | 3 | `fv2b l fv2a fh3a u u` | exit |
| 4 | Keys, plates and gates (`keys`) | a) `# E # #` / `# L # #` / `. . . k` / `. @ . .` | 0 | `u r r l l u u` | exit |
| | | b) `# E # #` / `# a # #` / `. . . .` / `. 1 @ .`, rows 0-1 3 sheets thick (`under` two `. . . .` grids there) | 1 | `l fh3a u u` | exit |
| 5 | Mites: bump and pin (`mites`) | a) `# E # #` / `. . . .` / `. m . .` / `. . . .` / `. @ . .` | 0 | `w u u u u u` | exit, unhurt |
| | | b) `. . E .` / `. . m .` / `o o o o` / `. . . .` / `. . @ .` | 1 | `fh3a u` | exit |
| 6 | Drop through a void (`drop`) | `# E # #` / `# . # #` / `# B # #` / `. o . .` / `@ . . .` | 1 | `r fh3a u` | exit |
| 7 | Ink and tacks (`ink`) | a) `. . E .` / `i i i i` / `. . . .` / `. @ . .` | 1 | `u r fh1b u` | exit, unhurt |
| | | b) `# m E #` / `o o o o` / `o o o o` / `. . . .` / `. @ . .`, the Mite on a tack (`on`) | 1 | `u fh2b r` | exit, unhurt |
| 8 | Foil and card (`materials`) | a) foil: `. . E .` / `. . . .` / `o o o o` / `. . . .` / `. . @ .` | 1 | `fh2a`, `fh2b` (refused: no lift), `z fh2b u` | exit |
| | | b) card, score `h3`: the same rows | 1 | `fh3a u` | exit |
| 9 | The Great Crane (`crane`) | a) `o o . o o` / `o . G . o` / `. . . . .` / `. . . . .` / `. . . . .` / `. . @ . .` | 0 | `u u` | dodge |
| | | b) `. . G . .` / `. . . . .` / `o o o o o` / `. . . . .` / `. . @ . .` | 2 | `fh1b fh2a` | hit the boss |
| 10 | The Grand Mantis (`mantis`) | card, no scores: `. . N . .` / `. . . . .` / `. . . . .` / `. . . . .` / `. . @ . .` | 2 | `u u u d fh1a` | hit the boss |

What each teaches, and its captions (watch steps; then the try prompt):
1. **Walking.** "You are the paper figure. Reach the stairs to clear a
   floor." / "Walls block you; walk around." / "Moves are free: only
   folds cost charges." Try: "Walk to the stairs."
2. **Your first fold.** "The stairs are across a gap you can't walk
   over." / (`fh1b` held, preview shown) "Drag across the board: the
   outline shows where every tile will land before you let go." / (drag
   off the board) "That leaves the gap. Drag off the board to cancel."
   / (`fv2b`, which lands on the player) "This fold landed on you:
   you're pinned under the paper." / "Undo takes back your last fold
   for free, charge and all." / "Fold the far side over the gap: the
   stairs land in front of you." Try: "Fold the stairs over to you."
   (Teaches drag, preview, cancel, confirm, pinned self, undo, bridging
   a void.)
3. **Ride and lift.** "Anything standing on paper rides along when it
   folds." / "Fold the left side over: it lands next to you." / "Step
   onto the flap." / "Fold the same line from the other side: only the
   flap lifts back, and you ride back with it (the ↺ tag)." / "Now fold
   your row up and walk to the stairs." Try: "Ride the flap over and
   back, then reach the stairs."
4. **Keys, plates and gates.** a) "Walk onto a key to pick it up, then
   walk into a lock to open it." Try: "Open the lock." b) "A gate opens
   while someone stands on the plate with the same mark." / "Stand on
   the plate and fold your row up to the gate: you ride the plate
   along." / "Step into the gate: it can't close on you." / "Thick card
   (three sheets) can't be folded onto." Try: "Get through the gate."
5. **Mites: bump and pin.** a) "A Mite steps toward you each turn and
   bites when it's next to you." / "Wait a turn (Space, or the Wait
   button): it steps up to you." / "Walk into it to hit it first." Try:
   "Get past the Mite without getting bitten." b) "Paper folded onto a
   creature pins it: it can't move or bite." / "Ride your side over and
   land on it." Try: "Pin the Mite and reach the stairs."
6. **Drop through a void.** "A Card Brute is too heavy to pin, and it
   blocks the hall." / "But a void folded onto a creature drops it
   through the floor." / "Fold the gap up onto it, riding along." Try:
   "Drop the Brute and reach the stairs."
7. **Ink and tacks.** a) "Stepping onto ink costs 1 HP." / "Plain paper
   folded onto ink soaks it up; a tile like the stairs covers it." Try:
   "Reach the stairs without stepping on ink." b) "A tack (the pin)
   holds its tile, and whatever stands on it, while the rest folds." /
   "Fold the stairs down: the Mite on the tack stays behind." Try:
   "Reach the stairs without getting bitten."
8. **Foil and card.** a) "Foil keeps its creases: a flap can't be
   lifted back." / (the lift refused) "That's a lift: foil says no." /
   "Undo still takes back your last fold." Try: "Reach the stairs on
   foil." b) "Card bends only along its scored lines, the dashed ones."
   / "The only score is on your side: fold your bank up." Try: "Reach
   the stairs on card."
9. **The Great Crane.** a) "The Crane folds the floor too. It marks a
   crease (the dashed line and hatched tiles), then folds it next
   turn." / "Step off the hatched tiles before it folds." Try: "Let it
   fold without hitting you." b) "Only folds hurt it: drop a void on
   it." / "Fold it to your side, then fold the gap onto it." Try: "Hurt
   the Crane once."
10. **The Grand Mantis.** "The Mantis never folds: its blades cut the
   card." / "It marks the line between you (the sawtooth line), and cuts
   it next turn. Step away from the line." / "Its cut is a scored line
   now: fold your side over the cut onto it." Try: "Hurt the Mantis
   once."
11. **Fold verbs** (V3, D5; added after D4). a) Tuck: "The Paper Wasp
   stings along its row, and you stand in it." / a plain fold of its
   column, previewed and cancelled, would stand it on the stairs / "Tuck
   slides the side under instead." b) Flip: the stairs lie under the
   corner's top sheet; a flip brings them out on top. c) Pleat: holes box
   the player in; a plain fold of their side, previewed and cancelled,
   would turn a hole over beside them; a pleat shifts them one step off
   the island (H5: a 5x4 board replaced PR 107's 4x5, too small on a
   320 px phone at Large text).
   Each part's `needs` include `verb` (no goal line without it).

**Goals** (`LESSON_GOALS`, core/lessons.js; each `(state, events,
start) → bool`, pure): `exit` (the floor is won), `unhurt` (won with
the HP it started with), `dodge` (a boss's own fold or cut resolved and
the player's HP is unchanged), `hit` (a boss has lost HP). A part's
`needs` (proven by tests, like floor `needs`): `fold` (no goal line
without folds: parts 2, 3, 4b, 5b, 6, 7, 8, 9b, 10), `lift` (none with
`rules.noLifts`: part 3), `tack` (the demo line misses the goal with the
tack as plain floor: 7b), `wait` (5a: the line without its wait gets
bitten). Part 9a is only fair if waiting in place gets swatted (`w w`
does: a test asserts it).

**Order and length.** 1-3 are the core (folding is the game); 4-6 the
first floors' tools and foes; 7-8 the 2.x tiles and materials; 9-10 the
bosses. Every lesson is open from the start: How to Play already lists
both bosses' cards, so a boss lesson spoils nothing the game doesn't
show, and a gate would only hide help from someone stuck on a boss.

### How a lesson plays (modules and seams)
- **`core/lessons.js`** (pure, no DOM): `LESSONS` (ordered list:
  `{ id, title, parts: [{ rows, under?, on?, charges, material?,
  scores?, goal, needs, steps, try }], hints: [ids] }`); a step is
  `{ code, say }` (`code` a replay code; `preview: true` shows the drag
  and cancels it; `refused: '<reason>'` expects act() to refuse it),
  `lessonSetup(part)` (createFloorState options: parseMap with `under`
  and `on`, the material's rules), `LESSON_GOALS`, `goalMet(part,
  state, events, start)`, `lessonFor(hintId)` (from the lessons'
  `hints`), `howText(action, source)` (the generated input line).
  `parseMap` gains the `on` option (as the campaign tool's).
- **Where it plays:** the floor screen, in a new outside-run mode
  `params.lesson` (`{ lesson: id, part }`), like test play: no run is
  touched, nothing saved, quiet floor telemetry, no relics; the HUD
  label reads "Lesson 2 · Your first fold". The floor screen's own hint
  cards stay off (the captions are the lesson). Its end panel is the
  lesson's (Next part / Next lesson / Lessons). CONVENTIONS' rule
  ("anything new the floor screen does for runs must stay off when
  `testLevel` is set") extends to lessons: TU1 names the shared flag
  (`outsideRun`) and uses it at each `testLevel` check that means "not
  a run".
- **`ui/lessonPlayer.js`**: the watch / try controller the floor screen
  mounts in lesson mode. It owns the caption bar and the controls (DOM,
  44 px targets, in the hint card's slot: `layout.js` `reserve`), and
  drives the board only through hooks the floor screen hands it:
  `{ state(), reset(), dispatch(action), preview(crease|null),
  ghost(g|null), busy(), onSettled(fn), inputEnabled(bool) }`. The demo
  feeds actions through the same `dispatch` as the player, so the
  turn's real clips, sounds and refusals play; input is off while
  watching (any board press, key or tap pauses the demo and offers
  Your turn).
- **Ghost hand** (`render/` pass `drawGhost`, added to `PASSES` after
  `drawHintStep`): reads `scene.ghost = { x, y, down, from?, keys? }` in
  cell units: a pointing hand outline (ink stroke, paper fill, so it
  reads on every palette; drawn with Canvas paths), pressed when `down`
  (a ring under the fingertip), a dashed trail from `from`. Keyboard
  demos draw no hand: key caps (rounded boxes with the key's glyph) in
  the board's top corner, each lit as it's "pressed", while the crease
  preview steps exactly as the real keys step it.
- **Drag and key scripts** (pure, in `ui/foldGesture.js` next to the
  maths they invert, unit tested): `dragFor(board, crease, opts)` → a
  drag `{ from, to }` in cell units, starting in the middle of a
  folding-side cell next to the crease and ending mirrored across it,
  such that `creaseFromDrag` gives back the same crease (the test
  round-trips every fold in every demo, card scores included);
  `keysFor(board, crease, opts)` → the shortest key list from
  `defaultCrease` (breadth-first over `stepCrease`), plus Enter (the
  test replays it through `stepCrease`). A tap is the target cell's
  centre; a move by key is its arrow.
- **Timing** (`demoTiming(motion)`, pure): a drag glides over 900 ms,
  a tap 350 ms, a key cap 300 ms, then the turn's own clips play, then
  a 700 ms beat before the next step; all divided by `motion.speed`
  (Slow / Normal / Fast) like every fx duration. The caption for a
  step shows before its input starts and stays until the next.
- **Reduced motion** (`ctx.motion().reducedMotion`): no gliding hand.
  Each step is a still frame: the hand at the drag's start, a solid
  arrow to its end (or to the tapped tile), the fold preview drawn in
  full, the caption; the turn then plays as reduced motion already does
  (the board jumps). The demo doesn't auto-advance: Step (or Space /
  Enter on the focused button) moves to the next frame.

### Input parity
The *how* line under each caption and the ghost follow the player's
last input (`ctx.inputSource()`: `touch` / `pen` / `mouse` / `key`;
before any input, `touch` on a coarse pointer, else `mouse`):
- **Touch / mouse:** "Drag from the far side across the dashed line,
  then let go." / "Tap the tile next to you." (mouse: "Click").
  Cancel: "Drag off the board to cancel." Undo: "Tap Undo."
- **Keys** (from `keysFor`): "Press F, then ↑ ↑ to move the line, F to
  flip the side, Enter to fold." / "Arrow keys or WASD to step." Wait:
  "Space." Undo: "U." Cancel: "Esc."
Every caption also carries the other line in small type (on a pointer
device the key line; on keys the touch line), so either way is always
told. The lesson controls are buttons in tab order with keys:
Space Pause/Play, → or N Step, R Replay, Enter Your turn (while
watching only; while trying, the floor's keys are the game's).
Captions are live-region text (`aria-live="polite"`), so a screen reader
reads each step.

### Saved progress
`ui/lessonStore.js`, key `foldwork.lessons`: `{ v: 1, done: [ids],
offered: bool }`, every access guarded as in `hintStore.js`. Kept
through Settings > Data > Reset progress, like tutorial hints (it's
learning, not progress to earn). Passing a lesson also marks its
`hints` seen (`hintStore`), so a run doesn't explain again what the
player just did. Not in the save code.

### How it fits with what's there
- **Hint cards** (`core/hints.js`): each card whose id a lesson lists
  gets a **Show me** button (hud `showHint` `actions`) that opens that
  lesson. From a run floor the run is already saved after every action,
  so Show me leaves through the same path as Save & Quit and the
  lesson's end panel offers **Back to the run** (`ctx.continueRun()`);
  from a puzzle or test play it goes back to the same route params.
  How to Play lists Show me next to the same hints. Mapping: `fold-drag`
  `fold-bridge` `undo` → fold; `lift-flap` → lift; `key-lock`
  `plate-gate` `thick-stack` → keys; `mite-bump` `pin` `pinned-self`
  `fold-enemies` → mites; `brute-heavy` → drop; `ink` `tack` → ink;
  `foil` `card` → materials; `crane-*` → crane; `mantis-*` → mantis.
  Hints with no lesson (strand, key-fold, the other creatures) get no
  link; a test holds every listed id to a real hint, and each to one
  lesson only.
- **First launch:** a new player (no runs in the meta, no saved run, no
  lesson done, `offered` false, and not opened from a challenge or
  level link) sees a card above the title rows: "New to Foldwork? A
  short tutorial shows you how to fold." **Start the tutorial** /
  **Not now**. Either answer sets `offered`; it never shows again (the
  Tutorial row stays). Start opens lesson 1 directly.
- **Puzzles chapter 1** (core/puzzleCampaign.js) stays as it is: lesson
  boards are their own (none is a campaign level; 3 shares chapter 1's
  ride-and-lift idea on a different board, so LIFT THE FLAP is still a
  puzzle). After lesson 3 and lesson 6 the done panel suggests
  Puzzles; after the last, New Run.
- **Title row:** `tutorial`, after Puzzle of the Day and before
  Unlocks; note "3 of 10 lessons" (nothing when none is done; "All
  lessons done" at the end). Dev URL `?screen=lesson&lesson=fold`
  (`&part=2`), added to `DEV_RUN_PARAMS`. The existing `demo=1` dev
  param is unrelated (a seeded test board for the tile painters); the
  lesson code says "demo line" for its scripted steps and never reads
  that param.
- **docs/01-overview.md** "Tutorial: guided floors 1-2, no separate
  mode" becomes "guided floors 1-2, plus an optional Tutorial of short
  lessons"; docs/04 "Tutorial" gains the lesson flow.

### Telemetry
Two events, `dv` 1, both counted with "Share play data" on only, listed
on the Privacy page:
- `lesson.end`: a lesson part left or passed: `id`, `part`, `outcome`
  (`passed`, `left`), `watched` (demo plays, Replay included),
  `skipped` (Your turn before the demo ended), `tries` (resets plus
  losses), `turns`, `ms`, `input` (the last source), `from` (`title`,
  `offer`, `hint`, `howto`, `next`).
- `lesson.offer`: the first-launch card answered: `taken` (bool).
Floor events stay quiet in lessons (as test play), and `hint.show`
isn't sent (no hint cards there). Enough to see which lessons people
finish, skip or retry, and whether the offer is taken; the action log
isn't needed (the boards are fixed and small).

### Proofs (tests)
`tests/lessons.test.js`, fast (every board is tiny):
- each part parses and lints as a board (player, exit or boss present);
  its demo line replays: every step accepted except those marked
  `refused` (with that reason), `preview` steps are valid folds, and
  the goal is met at the last step and not before;
- the solver finds a goal line from the start (`solve` takes an
  optional `goal(state, events, start)`, default "won": one small seam
  in core/solver.js, used only here), within `PROVE_CAPS`, at full HP
  for the `unhurt` / `dodge` goals;
- each part's `needs` holds (above), 9a's wait-in-place line is swatted;
- `dragFor` / `keysFor` round-trip every demo fold; `howText` covers
  every action type in every lesson for each input source;
- captions: plain text, at most 140 characters each, no colour words
  ("red", "green", "blue", "yellow", "orange", "purple");
- hint mapping as above; lesson ids unique; `lessonStore` round-trips and
  survives bad JSON.
No LOGIC_VERSION or save code change: lessons add no rule, no action
type and nothing to a run.

### TU1 build checklist (3.1.0): the engine and the first three lessons (done in PR 100, OPEN-QUESTIONS "Tutorial engine (TU1)")
1. `core/lessons.js` with lessons 1-3, `LESSON_GOALS`, `lessonSetup`,
   `goalMet`, `howText`; `parseMap` `on` option; `solve` `goal` option.
2. `ui/foldGesture.js` `dragFor` / `keysFor`; `demoTiming`.
3. Floor screen lesson mode (`params.lesson`, the `outsideRun` flag,
   HUD label, end panel); `ui/lessonPlayer.js` (watch / try, controls,
   caption bar with the generated how line and the other input's line,
   reduced-motion frames, input pause on any press).
4. Render pass `drawGhost` (hand, press ring, trail, arrow, key caps);
   checked on every palette (contrast test if the hand gets tokens).
5. Tutorial screen (`ui/lessons.js`, route `lessons`): the ten lessons
   listed (later ones "Coming soon" until built, hidden is fine too),
   done ticks; `ui/lessonStore.js`; title row `tutorial`; routes in
   main.js, files in `sw.js` SHELL; dev params.
6. Telemetry `lesson.end` (+ docs/07 row, Privacy page line).
7. `tests/lessons.test.js` (all of "Proofs" for lessons 1-3).
8. Playwright check at phone and desktop sizes, portrait and landscape,
   with motion on and reduced, and by keys only.

### TU2 build checklist (3.2.0): lessons 4-6 (done in PR 101, OPEN-QUESTIONS "Lessons 4-6 (TU2)")
1. Lessons 4 (keys; plates with thick rows), 5 (bump, pin) and 6 (drop)
   in `LESSONS`, with their captions and `needs`; the `wait` need.
2. Any new step kind the player meets (the Wait button in the demo:
   the ghost taps the HUD's Wait button, keys show Space).
3. Tests extended; Playwright pass of the three.

### TU3 build checklist (3.3.0): lessons 7-10, Show me, first launch (done in PR 102, OPEN-QUESTIONS "Lessons 7-10 and Show me (TU3)")
1. Lessons 7 (ink; tack with `on`), 8 (foil with the refused lift; card
   with its score), 9 (Crane dodge and drop) and 10 (Mantis).
2. **Show me** on hint cards and in How to Play (`lessonFor`), with the
   return paths (run: Back to the run; puzzle / test play: same route);
   passing a lesson marks its hints seen.
3. The first-launch offer card and `lesson.offer`.
4. docs/01 and docs/04 tutorial lines; How to Play subtitle mentions
   the Tutorial.
5. Tests extended (hint mapping, offer conditions as a pure function
   `shouldOffer(meta, save, store, entry)`); Playwright pass.

## Stage 3 — Materials and acts
A run becomes three acts, each on a material that changes the fold
rules. Data-driven: material rules are entries like tile defs and the
fold `AXES` table.
- **Paper:** today's rules.
- **Card:** folds only along pre-scored lines.
- **Foil:** creases are permanent (no lifting, no undo).
- **Washi:** translucent; buried layers stay readable.
- **Silk:** folds slide, carrying creatures further.

Each act ends in its own boss. The 10–15 minute run stays as **Short
Run**; the full descent is a longer mode.

**Solver-driven generation:** generate, solve, keep. Starts as an
offline tool that proposes templates for review, later live for endless
mode.

## Stage 4 — Origami fold verbs
New ways to fold, taken from real origami, unlocked with scraps the way
spirits are (variety, not power, per the meta-progression rule):
- Reverse fold, squash fold, petal fold.
- One-off verbs: scissors (cut a strip away), crumple.
Each is a fold-rule entry with its own preview, so it fits the "the fold
is everything" pillar better than more relic stat tweaks.
**Designed in D5** (PR 104): three verbs, see "Fold verbs (D5)" below.

## Fold verbs (D5)
Designed in D5 (PR 104, 2026-12-06, OPEN-QUESTIONS "Fold verbs (D5)",
Claude's choice as creative lead). Settles the roadmap question "which
verbs, and whether they're per spirit or global". The engine was
prototyped during the round so the choice rests on measured proofs, not
guesses (numbers below).

**The idea.** A plain fold is a valley fold: the folding side mirrors
over the crease and lands on top. A **fold verb** changes *how* the
side lands. A run carries **one verb** (or none), picked with the
spirit; on each floor it can be used **once**, and it costs a charge and
a turn like any fold. Undo takes it back like any fold. Verbs are
global (any spirit can take any verb), bought with paper scraps, and a
Short Run, Long Fold, endless and daily runs all allow them. Puzzles,
levels, the Puzzle of the Day and lessons other than the verbs lesson
play without one (a level has no verb field yet).

**The three verbs** (the same crease, the same drag; only the landing
differs):
1. **Tuck** (an inside reverse fold): the folding side slides **under**
   the other side's stacks instead of on top. What was on top there
   stays on top: nothing is covered, no exit or plate is buried, a void
   stays a void. Anyone riding the folded side is **pinned beneath**
   (a pin like any other: Heron, Sharp Edge and refunds count it). Onto
   a cell with no paper it simply lands. Refused when it would bury the
   player or a Card Brute ('buried', 'heavy'). A key tucked under a
   lock opens it (the two touch).
2. **Flip** (a mountain fold): each moved stack lands **upside down**:
   its bottom layer comes out on top. On a single sheet it is a plain
   fold; on a stack it brings buried paper (an exit, a plate, a key) up
   and buries what stood on top, so a rider on 2+ layers is pinned under
   its own paper. Refused when that rider is the player or a Card Brute.
3. **Pleat**: the folding side **shifts one lane across the crease**
   instead of mirroring: the lane beside the crease lands on the other
   side's first lane, every other lane moves one step, the outermost lane
   is left empty. Orientation is kept, so a key, a Mite or the player
   moves one cell, not to a mirror cell. Straight creases only (no
   diagonal pleats).

Verb-folded paper **forgets its crease**: it can't be lifted back, and a
verb fold never lifts a flap (lifts are a plain fold's). Max stack,
tacks, scores (card: a verb folds only on a scored line) and foil all
apply as to any fold.

**Rejected:** squash and petal folds (they reshape a flap in three
dimensions; on a square grid they become "fold two creases at once",
which the Pocket Fold and diagonals already cover and the preview can't
show clearly); scissors (the Grand Mantis already cuts paper, and
removing a strip is pure power); crumple (no readable preview, and it
would need its own random stream per fold). Per-spirit verbs (each
spirit owning one) were rejected: it locks a verb behind a spirit's HP
and perk, and five spirits for three verbs doesn't divide.

**Fair to every floor (measured).** Every template's `needs` were
re-proven with each verb on (once per floor, as `SPIRIT_RULES` does for
spirits; 40,000 states, no diagonals):
- **Flip: no lesson broken.** **Pleat: no lesson broken.**
- **Tuck: 5 layouts broken** (key and plate lessons): `f3-vault`,
  `f4-relay`, `f4-gatehouse`, `f6-drop`, and their foil copies. A tuck
  clears a thick row out of the way without covering anything, then a
  plain fold lands in the gap. A "locks and gates can't be tucked" rule
  was tried and fixed none of them.
- So a verb has a per-template **off list** (`VERB_OFF`, keyed by
  layout so copies follow): on those floors the verb is off and the
  floor says so in the same tag as a checked twist ("Tuck off here").
  Tests prove every other template keeps its lessons with each verb on,
  and every boss arena's stored line still wins with each verb.
- Proof cost: about 2 minutes of one core for all three verbs, so the
  full suite grows by roughly 30 seconds on 4 cores (2.6 → ~3.1 min).

**Input and look.**
- A **verb button** on the HUD (like Pocket Fold's), labelled with the
  verb's name and a use count ("Tuck 1"), key **V**. Pressed, the next
  drag previews and plays the verb; it is released after the verb fold
  or on Cancel. Spent or off here, it is disabled with a reason.
- **Preview:** the result board is the verb's own (the preview applies
  the real fold). New preview cues: tuck's moved cells are drawn *under*
  the landing stacks (outlined, with a ⤓ mark), flip's stacks with a ⇅
  mark, a pleat's moved lane with an arrow; a rider about to be pinned
  gets the pin cue. Shape marks, never color alone.
- **Animation:** tuck and flip reuse the fold's flap swing (tuck draws
  the flap beneath, flip turns each stack over at landing); a pleat
  slides the side one cell. All through `ctx.motion()`.
- **Sound:** a softer fold sound for tuck, a double click for flip, a
  slide for pleat (synthesized, like every sound).

**Getting them.** Paper scraps, in the shop's new **Fold verbs** row
(after Spirits): Tuck 40, Flip 50, Pleat 60. The spirit screen gains a
verb choice (Plain, then each owned verb); the choice is remembered for
the next run. A saved run keeps its verb whether or not it is still
owned (as spirits).

**Codes and data.**
- Fold action codes gain a verb letter (`VERB_CODES`: `t` tuck, `f`
  flip, `l` pleat; `fv2bt`), so saves, telemetry and replays carry it.
- Save codes version 9: the run's verb (2 bits, `CODE_VERBS` append
  only). Older codes read as Plain.
- `run.verb` (absent: none) → `floorSetupFor` → `rules.verb` (and
  `rules.verbFolds`, 1); `uses.verb` counts down (in the solver's
  `stateKey`).
- Telemetry: `run.start` gains `verb` (its `dv` bumps); floor logs
  already carry the codes. Privacy page line.
- `LOGIC_VERSION` stays: plain folds play exactly as before, so every
  existing replay, level code and par is unchanged.

**The lesson.** An eleventh Tutorial lesson, **Fold verbs**, with three
parts (tuck an enemy away, flip an exit up, pleat yourself off an
island; built in PR 107: each part lends its verb, and two show the
plain fold going wrong first), open to everyone so a player can see a
verb before buying it. Hints `verb-
tuck`, `verb-flip`, `verb-pleat` (How to Play lines, shown when a run
first carries the verb) point to it.

**Build order (PR chunks in PROGRESS.md):**
1. **V1 Verbs engine** (3.4.0; built in PR 105): the three verbs in `core/fold.js`
   (`VERB_DEFS`), turn rules (`rules.verb`, `uses.verb`, `buried`,
   pins under a tuck or flip), solver and replay codes, `VERB_OFF` and
   its proofs, preview cues, animation and sounds, the HUD verb button
   and key; dev param `?verb=tuck` to play one.
2. **V2 Verbs in runs** (3.5.0; built in PR 106): the shop row, the spirit screen's verb
   choice, `run.verb`, save code version 9, telemetry, How to Play
   lines and hint cards.
3. **V3 The verbs lesson** (3.6.0; built in PR 107): lesson 11 (three
   parts), Show me links from the verb hints.

## Verbs in puzzles and the Fold Book (D6)
Designed in D6 (PR 110, 2026-12-07, OPEN-QUESTIONS "Verbs in puzzles
and the Fold Book (D6)", Claude's choice as creative lead). After the
verbs (D5) two things were left over: the verbs reach runs and the
lesson, but not the puzzles (a level has no verb field, D5 "The idea"),
and the roadmap's "Further out" list starts with a bestiary / fold
book. Both are small, player-facing, and change no run rule, so they
come before anything bigger (a new material, Washi or Silk, needs its
own design round and act).

### Verbs in levels (VL1)
- **Level field `verb`:** absent or null (none), or a `VERB_IDS` id. It
  lends the verb as a lesson part does: `levelSetup` puts it in
  `rules.verb`, so the floor screen's verb button, key V, preview, hints
  and `uses.verb` (one per floor) all follow with no new UI.
- **Level code version 4:** after the material field, the verb, 2 bits
  (`LEVEL_VERBS`: none, tuck, flip, pleat; append only). From version 4
  a fold in the stored line adds 1 bit: whether it is the level's verb
  (a level carries one verb, so a bit is enough). `encodeLevel` writes
  version 4 only for a level with a verb (`codeVersionFor`), so every
  existing code, `puzzleKey` and par stays as it is.
- **Lint:** an unknown verb is a shape problem ('Unknown fold verb.').
  Pleat folds only straight lines; a level can still carry it.
- **Editor:** a verb choice beside the spirit (None, Tuck, Flip, Pleat;
  `setVerb`, one undo step), shown on the level's summary line. Prove &
  share proves with the verb (the solver already tries verb folds when
  `rules.verb` is set). Test play and shared links play it as any
  level. Every verb is open to build with, owned or not: the editor is
  a sandbox, and the Tutorial lends all three already.
- **Not in the Puzzle of the Day:** it stays a template's variant with no
  verb (its par table is verb-free); a run's verb stays a run's.

### Campaign chapter 6 "Fold verbs" (VL2)
- Six levels, two per verb (tuck, flip, pleat in turn), each a board
  with **no win without its verb** (`tests/puzzleCampaign.test.js`
  proves it: the level's verb off, the solver finds no win), and the
  usual proofs (line wins, fair opening, needs a fold). Found by a
  scratch search like V3's lesson boards, then trimmed of decoys.
- The second level of each pair asks for the verb **and** something
  earlier chapters taught (a key, a tack, foil or card), so the chapter
  reads as "the verb in the game you know", not three more lessons.
- Chapter 6 opens like the others (`isOpen`: the chapter before it
  cleared). Its How to Play link is the verbs lesson (Show me).

### The Fold Book (FB1, FB2)
A title-screen row, **Fold Book**, after How to Play: one page per kind,
everything drawn in code with the game's own painters (no assets).
- **Pages:** Creatures (the seven enemies, then the two bosses), Tiles
  (wall, void, lock and key, exit, plate and gate, ink, tack), Materials
  (paper, foil, card), Fold verbs (tuck, flip, pleat). Each entry: a
  drawing (the creature's shape, the tile's painter on a small board),
  its name, one line of what it does (the How to Play / hint text, never
  a second copy of the rules), and its Show me link where a lesson
  teaches it.
- **Met or not:** an entry opens once it has been on a floor the player
  played (a run, a puzzle, a lesson, a shared or test-played level);
  a verb opens once owned or tried in the lesson. Unmet entries show a
  dashed outline and "Not met yet", plus where it lives ("Floors 5-8",
  "The Long Fold's foil act"): a reason to go and look, never a spoiler
  of how it works. Shape and text, never color alone.
- **Saved:** `meta.book = { v, met: [ids] }` (ids `creature:mite`,
  `tile:ink`, `material:foil`, `verb:tuck`), kept through older metas
  (absent: built on first read). **Backfill:** an older player's book
  opens what `meta.layouts` (Layouts found) shows they met, the bosses
  their stats count (`crane`, `mantis`), and the verbs they own, so no
  one who has played starts at zero.
- **FB2 tallies:** each creature's page counts how many the player's
  folds killed ("Folded away": dropped into a void, or killed by a
  fold's effects or a Crease Trap spike, the events the stats'
  `foldKills` already reads; not pins or strands, which can be undone or
  released: OPEN-QUESTIONS "Fold Book tallies (FB2)"), in runs only,
  `meta.book.folded`. Bosses' pages show "Beaten" from the stats. The
  title row's note is "N of M met".
- No telemetry (nothing new leaves the device), so the Privacy page is
  unchanged.

### Build order (PR chunks in PROGRESS.md)
1. **VL1 Verbs in levels** (3.8.0; built in PR 111): level `verb`, code version 4,
   lint, editor choice, prove, play.
2. **VL2 Campaign chapter 6** (3.9.0; built in PR 112): six verb levels and their proofs.
3. **FB1 Fold Book** (3.10.0; built in PR 113): the screen, the four pages, `meta.book`,
   met tracking from the floor screen, backfill.
4. **FB2 Fold Book tallies** (3.11.0; built in PR 114): folded-away counts per creature.
5. **H6 Health check** after D6 (3.11.1; done in PR 115).

## Grades (D7)
Designed in D7 (PR 116, 2026-12-10, OPEN-QUESTIONS "Grades (D7)",
Claude's choice as creative lead). After D6 the game has five modes,
six puzzle chapters, a tutorial and a Fold Book, but a Short Run is the
same run after the first Crane win as before it: the only way to ask
more of a winning player is endless, which starts after the Crane. A
roguelike's usual answer is a difficulty ladder, and Foldwork already
has the burdens for one: endless's eight twists, every one proven never
to make a floor unwinnable (the two checked ones per floor variant, in
`core/twistTable.js`). So D7 is a ladder built from them, with no new
rule and no new proof.

### The idea
- **Grades 1-8.** A Short Run can be started at a **grade** (paper
  grades: heavier paper is harder to fold). Grade 0 is today's run and
  stays the default. Each grade adds one burden on top of the grade
  below, in a fixed order (`GRADE_TWISTS`, easiest first):
  1. Brittle Paper (no +1 HP for a clean floor)
  2. Lean Offers (one fewer relic offered)
  3. Quiet Spirits (the Hint button is off)
  4. No Rest (no rest after floors 4 and 7)
  5. Swarm (one more Scrap Mite, where proven: checked)
  6. Sharp Teeth (enemy hits +1)
  7. Glass Heart (max HP -1)
  8. Foil (no lifts, where proven: checked)
  A grade's burdens are endless twists (`TWIST_DEFS`), so they behave,
  show and are recorded exactly as twists do: the tray lists them
  ("Swarm (grade 5)"), a checked one that is off says so in the floor's
  tag, loadouts and replays carry them as `twists`.
- **Spirits a burden would cancel** (a twist's `excludes`: Foil and the
  Crab) skip that rung: the Crab's grade 8 carries seven burdens, and the
  grade picker says "Foil: not for the Crab (its perk)". No substitute
  burden: an invented one would need its own proof.
- **Opening grades.** Grade 1 opens with the first Short Run Crane win
  (backfill: a meta with `stats.crane > 0` opens grade 1). Winning a
  Short Run at grade g opens grade g + 1 (up to 8), with any spirit: one
  ladder, not one per spirit (five ladders of eight would be 40 wins to
  see the top; per-spirit bests are shown instead). A win only raises
  the ladder from a grade that was already open, so a challenge link at
  a higher grade can be played but does not skip rungs.
- **Pay.** Each grade burden pays like a twist: `TWIST_SCRAPS` (+2)
  paper scraps per floor cleared, so grade 8 adds +16 a floor. Scraps
  only buy variety, so this is a faster shop, not power. Derived at the
  run's end (burdens held times floors cleared): no new run counter.
- **Endless after a graded win** keeps the grade's burdens; the loop's
  twist offer leaves them out (they are already held), so a grade 8 run
  has no twists left to take and endless loops go on without offers.
- **Not graded:** the daily seed (one shared run, always grade 0),
  Puzzles, lessons, and the Long Fold (rejected for D7: it is already
  the long, harder mode, and its foil and card acts would double up with
  Foil; revisit if players ask).

### Data shapes
- `core/grades.js` (pure): `GRADE_TWISTS` (the eight ids, append
  only), `MAX_GRADE` (8), `gradeTwists(grade, spirit)` (the first
  `grade` ids minus the spirit's excludes), `parseGrades(data)`,
  `gradeOpen(meta)`, `raiseGrade(meta, run)` (after a won run).
- **Run:** `run.grade` (0-8; absent reads 0, so every older save is a
  grade 0 run). `createRun(..., { grade })` runs the burdens' `gain`
  hooks (Glass Heart) at the start, as `addTwist` does in endless.
- **twists.js:** `twistsOf(run)` returns the grade's burdens first, then
  endless twists, so rules, offers, clean heal and checked twists need
  no other change. New `endlessTwists(run)` for what only endless's own
  twists do (`twistFloors`, the endless stats' "Twists held" count and
  the loop offer's held list, which uses `twistsOf`).
- **Scraps:** a breakdown line "Grade N (per floor each)", count =
  burdens x floors cleared, each `TWIST_SCRAPS`.
- **Meta:** `meta.grade = { open, last, best: { [spirit]: g } }`: the
  highest grade open, the grade last picked (the picker's default, never
  above `open`), and each spirit's highest grade won. Absent: built on
  read with the backfill above. No META_VERSION bump (an added field,
  as `book` was).
- **Save codes, version 10:** grade 4 bits after the verb (room to 15).
  Older codes read grade 0. Challenge links add `grade=<g>` beside
  `challenge=<seed>` (absent: 0).
- **Stats:** `RunRecord.grade` (absent 0); `stats.spirits[id].grade`
  highest grade won; a "Highest grade won" row.
- **Telemetry:** `run.start` and `run.end` carry `grade` (dv bump); the
  Privacy page names it. `LOGIC_VERSION` is unchanged: no rule changes,
  and replays already rebuild a floor from its loadout's `twists`.

### Screens
- **Spirit screen** (Short Runs only, and only once grade 1 is open): a
  Grade row under the spirits, a stepper (- and +, 44 px buttons; Left
  and Right or - and + keys; the number read out by its label), showing
  "Grade 3" and its burdens as glyph + name lines (shape and text, never
  color). Grade 0 reads "Plain paper: no burdens".
- **Run screens:** the HUD's run line adds "G3" beside the floor; the
  tray lists the burdens; the win screen says "Grade 4 is open" the
  first time; the run summary's scraps list has the grade line.
- **Per-spirit stamps** (D7c): each spirit card shows its best grade won
  as a small drawn seal with the number ("G5"), and the Stats screen a
  row per spirit. Drawn in code, like the Fold Book's swatches.
- **How to Play:** one line under "Keep folding": "After a Crane win,
  start Short Runs at a grade: each grade adds a burden and pays more
  scraps."

### Tests
- `tests/grades.test.js`: `gradeTwists` is cumulative, in order, and
  drops the Crab's Foil; a grade g run's floor rules, offers and clean
  heal match holding those twists in endless; Glass Heart's max HP at
  the start; the scraps line; endless's offer leaves grade burdens out
  and `twistFloors` counts only endless twists.
- Meta: backfill from `stats.crane`; `raiseGrade` from a won run at an
  open grade, not from a higher (challenge) grade, not from a daily, a
  loss or a Long Fold run, capped at 8; `last` clamped to `open`.
- Save codes: version 10 round trips with each grade; version 9 codes
  read grade 0; CRC still catches one mistyped character.
- Determinism: a scripted grade 8 run on a fixed seed replays to the
  same end state (`tests/playback.test.js` style), and every floor's
  checked burdens come from the twist table (the table's existing
  coverage test covers every Short Run template).
- UI (D7b, D7c): menus test for the stepper (hidden at open 0, keys,
  44 px targets); the layout audit gains `spirit-grade` and the stamps
  (320x568 Large text, 640x360).
- Full `npm test` on each chunk (run rules change: CLAUDE.md).

### Build order (PR chunks in PROGRESS.md)
1. **D7a Grades engine** (3.12.0; built in PR 117): `core/grades.js`, `run.grade`,
   `twistsOf` / `endlessTwists`, scraps line, `meta.grade` with backfill
   and `raiseGrade`, stats fields, save code version 10, challenge link
   `grade`; playable behind a dev param (`?grade=N`), as A1 was.
2. **D7b Grade picker** (3.13.0; built in PR 118): the spirit screen's Grade row, the
   HUD's "G3", the tray, "Grade N is open" on the win screen, How to
   Play line, telemetry `grade` (dv bump) and the Privacy page; the dev
   param goes.
3. **D7c Grade stamps** (3.14.0): per-spirit best-grade seals on the
   spirit cards, Stats rows, layout audit.
4. **H7 Health check** after D7.

## Stage 5 — Fair competition
**Parked** (PR 64, OPEN-QUESTIONS "Backend for leaderboards"): no
backend is planned; the "no leaderboards" line stays and telemetry stays
on Sheets. Kept here for if that changes.
- Daily-seed leaderboards and ghost replays.
- **Verified by replay:** every score arrives with its action log, and
  the server replays it through the real rules before accepting it, so
  cheating is caught for free.
- Needs a real backend (the Sheets collector won't do) and lifts the
  "no leaderboards" line in `01-overview.md`.
- Same offline rule: a run finished offline is submitted when back
  online, and still verifies because the log replays.

## Further out
- A bestiary / fold book drawn in code (designed in D6: "Verbs in
  puzzles and the Fold Book (D6)" above; built in PRs 113-114).
- App-store and Steam builds via a thin wrapper (TWA, Capacitor, Tauri).
  The browser game itself keeps needing no build step (rule 2).
- Same-device two-player: fold each other's floors.

## What has to change along the way
- **Scope lines** in `01-overview.md` ("Out of scope for v1") and
  `06-build-plan.md` move as each stage is adopted.
- **A real backend** (Stage 5 only, parked; Stages 0–4 work without one).
- **`LOGIC_VERSION` becomes a public promise.** Shared levels and
  leaderboards depend on old logs replaying. Settled (PR 64): level
  codes carry `LOGIC_VERSION` and are re-proven on load under newer
  rules (OPEN-QUESTIONS "LOGIC_VERSION policy").
- **Storage budget.** Saves, queue, editor levels and replays share
  `localStorage` (~5 MB). Settled (PR 64): stay on `localStorage`, levels
  as short codes with a cap; IndexedDB only if measured (OPEN-QUESTIONS
  "Storage for levels and replays").

## Suggested order
1.0 → 1.1 endless → solver speed → 2.0 editor and puzzle mode → 2.x
tiles, relics, enemies → chapter 4, health check → materials (Paper,
Foil, Card) → acts → 3.0.0 Long Fold → the tutorial (D4: TU1-TU3) →
fold verbs (D5: V1-V3) → verbs in puzzles and the Fold Book (D6:
VL1, VL2, FB1, FB2, H6) → grades (D7: D7a, D7b, D7c, H7). Leaderboards
parked (see "After 1.0: the plan").
