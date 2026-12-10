# Open Questions — Resolved

Decisions, newest first, moved here from `docs/OPEN-QUESTIONS.md` once
settled. Code comments and docs cite them as OPEN-QUESTIONS "Name".
Search this file for the entry you need; don't read it whole.

- Grade picker (D7b) (PR 118, 2026-12-10, Claude's choice (creative
  lead)): details the D7 design left open, settled while building it.
  - **The Grade row sits above the spirit cards** (under the Fold verb
    row), not under them as D7 wrote: picking a spirit card starts the
    run, so the grade has to be set first, and on a phone a row under
    five cards would be off screen.
  - **The burdens show for every spirit;** Foil's rung adds "Foil: not
    for the Crab (its perk)" to the note under them, since the spirit
    isn't picked yet.
  - **A challenge's grade is fixed** (no picker; the note under the
    heading says "At grade N: ..."). Retry this seed starts the picker
    at the retried run's grade; a retried challenge above the open grade
    stays fixed like the challenge. Daily and Long Fold show no row.
  - **The pick is remembered when a run starts** (`ctx.setGrade`, not on
    each step), as the fold verb is; the unlocks shop's Back keeps the
    grade picked so far.
  - **The win screen's "Grade N is open"** compares `gradeOpen` before the
    run was banked with after `raiseGrade`, so the first Crane win (whose
    grade 1 comes from the stats backfill) says so too. The summary also
    gets a "Grade" row (the grade and its burdens) for graded runs.
  - **Keys:** Left / Right and - / + (= for + without Shift). Number
    keys still pick spirits. `?grade=N` is gone; `?grade=` stays only on
    challenge links.

- Grades engine (D7a) (PR 117, 2026-12-10, Claude's choice (creative
  lead)): details the D7 design left open, settled while building it.
  - **Backfill also counts won runs:** `parseGrades` opens grade 1 for
    `stats.crane > 0` or `stats.won > 0`, as `longFoldOpen` does (every
    won run beat the Crane; stats before PR 48 had no Crane count).
  - **Best per spirit kept twice:** `meta.grade.best` (the ladder's own
    record, keyed `'none'` for a run with no spirit) and
    `stats.spirits[id].grade` (the Stats screen's, D7c), so either reads
    alone. A won challenge above the open grade counts as a best but
    opens nothing.
  - **`?grade=N` is not a dev run** (settled 2026-12-10, PR 118: the
    param was removed with D7b's picker; challenge links keep `grade=`)
    (as `?mode=long`): those runs save,
    bank and open grades, so the ladder can be tried before D7b's
    picker. Beside `?challenge=` the same param is that challenge's
    grade; Retry this seed and Challenge a friend keep the run's grade.
  - **Grade burdens run their `gain` hooks after the spirit's** and
    before dev relics, as a twist taken in endless runs after both.
  - **Save code grade field: 4 bits**, written as 0 for daily and Long
    Fold runs (a graded one of those is refused, never written wrong).

- Grades (D7) (PR 116, 2026-12-10, Claude's choice (creative lead)):
  the next stage after D6; the design is docs/08-roadmap.md "Grades
  (D7)".
  - **Why a difficulty ladder:** after the first Crane win a Short Run
    asks nothing new of the player (endless only starts after the
    Crane). A ladder gives every later run a goal, and endless's eight
    twists are ready-made, proven burdens (never unwinnable; Swarm and
    Foil checked per floor variant), so it needs no new rule or proof.
  - **Grades 1-8, cumulative, fixed order:** Brittle Paper, Lean Offers,
    Quiet Spirits, No Rest, Swarm, Sharp Teeth, Glass Heart, Foil. A
    grade's burdens are twists in `twistsOf(run)`, so rules, offers,
    the tray, loadouts and replays need no new path.
  - **One ladder, not one per spirit:** grade g + 1 opens by winning at
    grade g with any spirit; per-spirit bests are shown as stamps.
    Only a win at an already open grade raises it (challenge links
    can't skip rungs). Backfill: any Crane win opens grade 1.
  - **Pay:** +2 scraps per floor per burden, as twists pay. The Crab
    skips Foil's rung (its `excludes`), with no substitute burden.
  - **Not graded:** daily seed (shared, grade 0), Puzzles, lessons, and
    the Long Fold (already the long, harder mode; its foil act would
    double up with Foil).
  - Build order D7a engine (3.12.0, behind `?grade=N`), D7b picker and
    display, telemetry (3.13.0), D7c per-spirit stamps (3.14.0), H7.
  - Rejected: new grade-only burdens (each would need its own solver
    proof across every template), per-spirit ladders (40 wins to see the
    top), a Washi or Silk act (D2 dropped Washi, pleat now covers
    Silk's slide), same-device two-player (shared links already let
    friends fold each other's floors), live solver-generated floors
    (passing boards run 1 in 30-100 in the scratch searches: too slow on
    a phone).

- Health check (H6) (PR 115, 2026-12-07, Claude's choice (creative
  lead)): after D6 (PRs 110-114).
  - **Fold Book tabs in one row when wide.** From 560 px the four page
    tabs share one row; at 640x360 two rows of tabs left room for about
    one entry. Phones in portrait keep two rows of two (44 px tall).
  - Audit: no unused imports; `verbOfLevel` un-exported (only level.js
    reads it; CONVENTIONS says so); hints.js `'foil'` on its own line;
    level.js and book.js comments corrected. Doc paths and CONVENTIONS
    symbols all real. The editor's Spirit sheet (Fold verb group) and
    the Fold Book checked by screenshot at 320x568 Large text and
    640x360: no other problems. Layout audit (with `book`,
    `book-tiles`): 1408 screen checks clean. Full suite 1580 tests,
    ~3.1 min on 4 cores (under the ~4 min line; no sharding yet).

- Fold Book tallies (FB2) (PR 114, 2026-12-07, Claude's choice
  (creative lead)): a creature's page counts the enemies of its kind the
  player's folds killed (dropped into a void, or killed by a fold's
  effects or a Crease Trap spike: the same events as `foldKills`), not
  pins or strands. The design said pins and strands too; changed because
  a pin can be undone or released, while kills are final at floor end.
  Run floors only (not lessons, puzzles or dev runs). Bosses' pages show
  "Beaten" from the stats instead. The new FloorState field
  `foldKillsBy` changes no play, so no LOGIC_VERSION bump.

- The Fold Book (FB1) (PR 113, 2026-12-07, Claude's choice (creative
  lead)): the book's text reuses the game's hint lines rather than new
  copy. Met tracking runs on every kind of floor, lessons too, so a verb
  tried there opens its entry. Players from before FB1 get a backfill
  from Layouts found, boss stats, Long Fold acts and owned verbs. A
  first meeting adds "✦ Fold Book: <names>" to the floor's tag (not in
  lessons). Unmet entries show a dashed "?" and where to look. No
  telemetry, so Privacy is unchanged.

- Campaign chapter 6 (VL2) (PR 112, 2026-12-07, Claude's choice
  (creative lead)): six levels, two per verb in order. Tuck: TUCKED AWAY
  (tuck the stairs' bank's last row under so the bank folds past a tall
  stack, 2f 6t) and UNDER LOCK AND KEY (the same board with a key and a
  thick lock, 2f 10t). Flip: FACE DOWN (a thick wall flipped face down
  into floor, 1f 4t) and BELLY UP (the flip lands a wall as floor and
  pins a Wasp under its own sheet, 1f 7t). Pleat: ONE STEP OVER (a bank
  pleated one step so it misses you, 1f 3t) and SHIFT KEY (a key pleated
  onto its lock in the void, 1f 5t). Notes from the search: tuck has no
  one-fold level (a tuck can't bridge a printed void), so both tuck
  levels tuck an edge row away and then fold; c6-2 reuses c6-1's board
  with a lock rather than a new board; c6-6 is turned sideways (a
  vertical crease) for variety. Other verbs also win some levels (c6-1
  with flip or pleat, c6-2 with flip or pleat, c6-4 with pleat): that is
  informational only, the rule tested is "no win without its verb"
  (proveLevel 'unsolvable' with the verb removed, not capped).

- Verbs in levels (VL1) (PR 111, 2026-12-07, Claude's choice (creative
  lead)): built as D6 planned. The verb choice lives in the editor's
  Spirit sheet (a "Fold verb" group under the spirits), not a seventh
  bar button: the bar already fills a 320 px phone. The bar's Spirit
  value reads "None, Tuck". A level's line may only hold folds of its
  own verb (a level lends one), so one bit per fold is enough.
- Verbs in puzzles and the Fold Book (D6) (PR 110, 2026-12-07,
  Claude's choice (creative lead)): the next stage after the verbs; the
  design is docs/08-roadmap.md "Verbs in puzzles and the Fold Book (D6)".
  - **Why these two:** the verbs reached runs and the lesson but not the
    puzzles, and the bestiary heads "Further out". Both are small,
    player-facing and change no run rule. A new material (Washi, Silk)
    is bigger: it needs an act and a boss, so it waits for its own round.
  - **Levels carry one verb** (`verb`, level code version 4, 2 bits,
    and 1 bit per fold in the line), written only when a level has one,
    so every existing code, puzzleKey and par is unchanged. The editor
    offers all three verbs, owned or not (a sandbox; the lesson already
    lends them). The Puzzle of the Day stays verb-free.
  - **Chapter 6 "Fold verbs":** six levels, two per verb, each proven to
    have no win without its verb; the second of each pair mixes the verb
    with an earlier chapter's idea.
  - **Fold Book:** a title row with four pages (creatures, tiles,
    materials, verbs), drawn with the game's painters; entries open when
    met (any floor played), with backfill from Layouts found, boss stats
    and owned verbs. Unmet entries say where to look, never how they
    work. FB2 adds per-creature folded-away tallies. Nothing new is
    sent, so the Privacy page is unchanged.
  - Rejected: a separate verb unlock for the editor (it is a sandbox),
    verb Puzzles of the Day (the par table would need a column per verb
    and the daily should stay one shared puzzle), a book of relics (the
    relic list already shows them in a run; the book is about the
    floor).

- More foil-only layouts (PR 109, 2026-12-06, Claude's choice (creative
  lead)): the A3b method again, same bar (as paper the shortest 1 HP
  line lifts a flap and foil refuses it; foil wins another way; no win
  without a fold; both variants). A scratch search (6x6, void row,
  key/lock, walls, voids; ~30 core-minutes) passed about 1 board in
  30-100, nearly all a hem or a perch again; two carry a new idea:
  - **f4-fence (floor 4):** the top folded down bridges the void, but
    its wall lands beside you and boxes you in; fold the bottom row up
    over the wall below you and walk around. Paper lifts its way out.
  - **f6-postbox (floor 6):** the key is walled off behind the lock's
    row; walk under the lock and fold the key's row down onto it. Paper
    crosses on a flap and lifts it back. Its `needs` is only 'fold': a
    keyless line exists on foil (walk round on the bridge), one turn
    longer, so the key is the short answer, not a forced one. The wall
    beside the key changes no line; it shows the key can't be walked to.
  - Both need exactly 3 charges (with 2, paper's lift line can't be
    played). The Frog wins either with one diagonal (par table), as on
    f5-hem: fine, a diagonal is the Frog's answer. Card-only layouts and
    a tack layout: none found (the search tried tacks), still open.
- Health check (H5) (PR 108, 2026-12-06, Claude's choice (creative
  lead)): after the fold verbs.
  - **Seven actions wrap.** Pocket Fold plus a verb make seven HUD
    actions, which can't fit 320 px at 44 px each. In portrait the row
    wraps to two lines (`hud-actions-crowded`) and hud.js reports the
    extra height into the board's reserve and `--hud-actions-extra` (the
    hint card sits above it). Rejected: hiding Hint, or glyph-only verb
    labels (still too wide at 320 px).
  - **The pleat part's board** changed to 5x4 (see "The verbs lesson").
  - Audit: two unused imports from V1 removed; docs 03 and 04 gain the
    verbs. Layout audit gains the verb HUD and the verbs lesson: 1320
    screen checks clean. Full suite 1525 tests, ~2.8 min on 4 cores.
- The verbs lesson (V3) (PR 107, 2026-12-06, Claude's choice (creative
  lead)): lesson 11 "Fold verbs" has three parts (the D4 limit of two
  parts per lesson is lifted for it), one per verb, each lending its
  verb on the board (part `verb`) so anyone can try a verb before buying
  it. The boards were found by search so that each part has no goal
  line without its verb (need `verb`, proven): Tuck pins a Paper Wasp
  under the stairs (a plain fold would stand it on them), Flip brings
  buried stairs to the top, Pleat shifts the player off an island of
  holes (a plain fold would turn a hole over beside them; H5 swapped in
  this 5x4 board for PR 107's taller one, whose cells were too small on
  a 320 px phone at Large text). The plan's "pleat a key one step" was
  dropped: no key board needed the pleat. It is the last lesson, so the "try a run" suggestion moved to
  it from the Mantis lesson.
- Fold verbs (D5) (PR 104, 2026-12-06, Claude's choice (creative
  lead)): settles the roadmap's "Fold verbs as unlocks" question; the
  design is docs/08-roadmap.md "Fold verbs (D5)".
  - **Three verbs: Tuck, Flip, Pleat.** Tuck (inside reverse fold): the
    folding side slides under the other side's stacks, so nothing is
    covered and its riders are pinned beneath. Flip (mountain fold):
    each moved stack lands upside down. Pleat: the side shifts one lane
    across the crease instead of mirroring. Each is a different answer
    to "where does the paper go", which keeps the fold the centre of the
    game. Rejected: squash and petal folds (on a grid they collapse into
    two-crease folds the Pocket Fold and diagonals already give, with no
    clear preview), scissors (the Grand Mantis cuts; a cut strip is pure
    power), crumple (no readable preview).
  - **Global, one per run, once per floor.** Picked with the spirit,
    bought with scraps (Tuck 40, Flip 50, Pleat 60). Per-spirit verbs
    rejected (ties a verb to a spirit's HP and perk). Once per floor,
    costing a charge and a turn, keeps it variety: a tool for one moment
    of a floor, not a new default fold.
  - **Measured before deciding:** with an engine prototype, every
    template's `needs` were re-proven with each verb on (once per
    floor). Flip and Pleat break none. Tuck breaks the key and plate
    lessons of `f3-vault`, `f4-relay`, `f4-gatehouse` and `f6-drop`
    (and their foil copies): it clears a thick row out of the way
    without covering anything. A "locks and gates can't be tucked" rule
    fixed none, so it was dropped. Instead a verb has an off list per
    layout (`VERB_OFF`), shown like a checked twist ("Tuck off here");
    tests prove every other template.
  - **Verb paper forgets its crease** (no lifting back; a verb fold
    never lifts): lifts stay the plain fold's, and a tucked or flipped
    stack lifted back by its old hinge would tear through the layers
    above it.
  - **Riders:** a tuck or flip never buries the player or a Card Brute
    (refused: 'buried', 'heavy'); an enemy it buries is pinned like any
    pin. A key tucked under a lock opens it.
  - **No `LOGIC_VERSION` bump:** plain folds are unchanged, so replays,
    level codes and pars stand. Fold codes gain a verb letter; save
    codes go to version 9 for the run's verb.
  - **Order:** V1 engine (with a dev param), V2 runs (shop, spirit
    screen, save codes, telemetry), V3 the verbs lesson.

- Health check (H4) (PR 103, 2026-12-05, Claude's choice (creative
  lead)): the audit after Long Fold, materials, the Grand Mantis and the
  Tutorial.
  - **Lesson label on phones:** narrow portrait (≤420px) and short
    landscape show the lesson's title alone ("The Grand Mantis"); the
    number is on the lesson list, pause menu and done panel. Rejected:
    a smaller font (the large-text setting would cut it again) and a
    two-line label (the 56px status bar has no room). Tall landscape
    panels wrap the full label instead (desktop cut "Keys, plates and
    g…" too).
  - **Board extent in the layout, not more padding:** `BOARD_EXTENT`
    (frame 0.08, a relic's 4-sheet stack 0.14 above, shadow 0.05 below,
    in cells) only binds once cells outgrow the 12px padding, so phone
    boards keep their size; a large desktop's board shrinks a little and
    moves down instead of being cut (a 4x4 lesson at 1920x1080 lost its
    whole top stack and frame).
  - **568x320 captions:** at landscape max-height 340px the other
    input's line (`.lesson-alt`) steps aside and the caption type
    shrinks a little; all 102 demo steps then fit unscrolled. The how
    line for the input in use stays.
  - **Found and fixed:** the act/loop gate didn't scroll (Act 2's Menu
    cut at 568x280 with large text): it scrolls like the title. A paused
    lesson demo ticked requestAnimationFrame every frame: it sleeps on
    the pause waiters now. The new audit screens found two more: at
    320x568 the Grand Mantis lesson's bar (it keeps its tallest step's
    height) left 26px cells, so short portrait (max-height 600px) gets
    short landscape's one-row controls and tighter type (about 35px cells
    with large text); at 1024x768 large text's "Menu" overflowed the
    docked four-column HUD row, so that row is short landscape only.
  - **Layout audit:** 1232/1232 clean on all 15 devices (run a device
    group at a time).
  - **Audit tool:** `tools/layout-audit.js` gains the act gate, a Long
    Fold act 3 floor, the lesson list and two lesson screens.
  - **Checked, nothing to change:** no dead exports, unused imports or
    unused locals; every CONVENTIONS path and symbol exists; telemetry
    types all in docs/07; `foldwork.lessons` and `meta.stats.long` read
    junk and older saves safely (tested). The full suite is 1276 tests
    in about 2.5 min on 4 cores (67 s at H3): the foil and card template
    variants' proofs; no speed work yet (CI is fine), revisit if it
    passes 4 min. No flaky tests seen.
  - **Docs:** 02 gains Materials; 03 Long Fold acts and materials; 04
    the Tutorial title row; 05 the `foldwork.lessons` key; CLAUDE.md
    version scheme `3.<m>.<p>`.
- Lessons 7-10 and Show me (TU3) (PR 102, 2026-12-05, Claude's choice
  (creative lead)): settled while building D4's last lessons, Show me and
  the first-launch offer (spec: docs/08-roadmap.md "Tutorial (D4)").
  - **Boards and lines are D4's**, unchanged, each replayed again. Ghost
    lanes: 7a and 7b drag the stairs' column (2); 8a's wrong fold and its
    refused lift run in column 1, its real fold in column 2; 8b in column
    3; 9b and 10 in column 1, beside the boss rather than over it.
  - **Captions:** D4's, adjusted where the game says otherwise. Ink: plain
    paper folded onto ink soaks it up *and stays ink* (hints.js), so 7a
    says "Plain paper folded onto ink just turns to ink, but a tile like
    the stairs covers it." 7b opens with where the tack is ("the round
    pin head under it"): the Mite hides most of the pin. 8a and 8b open
    with the board's material ("This board is foil." / "card."), since
    a foil board looks like paper. 9b's "Fold it to your side, then fold
    the gap onto it" is two steps' captions; 10 says the card has no
    scores yet, so nothing folds until the cut. Each part keeps a caption
    for its last move.
  - **A refused step** (8a's lift) is dispatched like any other: the
    floor's own refusal note and preview warning show; the ghost's hand
    then slides back to where the drag began (the paper "springs back").
    Reduced motion: the still frame shows the drag; Next clears it.
  - **Needs:** 7a, 7b, 8a, 8b, 9b and 10 need a fold; 7b the `tack` need
    (the demo misses with tacks as plain floor: the Mite lands on and
    pins you). 9a's wait-in-place line (`w w`) is swatted (test). 8a's
    lift is refused on foil and taken on paper (test).
  - **Show me** is on every hint card and How to Play row whose hint a
    lesson lists (D4's mapping; every `crane-*` and `mantis-*` hint
    goes to its boss lesson). The way back rides in the lesson's route
    params (`back`), through Next part and Next lesson: a saved run floor
    leaves as Save & Quit does and comes back through Continue Run
    ("Back to the run"); a puzzle, shared level or test play starts again
    from the same route params ("Back to the puzzle" / "the level" /
    "test play"); How to Play from the title comes back to it. With a
    way back, the last part's panel makes it the primary button and
    drops the Puzzles / New Run suggestion; the pause menu offers it too.
    An unsaved run floor (dev overrides) would end its run on leaving,
    so it shows no Show me. A hint card closed by Show me is reported as
    `hint.dismiss` `by: 'lesson'`. In portrait a hint card's two buttons
    stack, so the words keep their width.
  - **Hints seen on passing:** the lesson's last part marks every hint
    it lists seen, so the run a Show me came from doesn't show that card
    again.
  - **First-launch offer:** `shouldOffer(meta, save, store, entry)`
    says yes only with no sign of play: no saved run, no run ended
    (`meta.runs`, `stats.runs`), no scraps earned, no puzzle won, no
    tutorial hint seen, no lesson passed, not answered before, and not a
    visit that came from a challenge or level link (`ctx.entryLink`, for
    the whole session). Ignoring the card (starting a run instead)
    doesn't answer it, but the run's save then keeps it away. Start
    opens lesson 1 (`from: 'offer'`); Not now removes it and the first
    title row becomes primary again. `lesson.offer` `{ taken }`.
  - **How to Play's subtitle** points to the Tutorial and Show me.
- Lessons 4-6 (TU2) (PR 101, 2026-12-05, Claude's choice (creative
  lead)): settled while building D4's lessons 4-6 (spec:
  docs/08-roadmap.md "Tutorial (D4)").
  - **Boards and lines are D4's**, unchanged; each demo line was
    replayed (4a: the move into the lock opens it and steps in, one
    action). Ghost lanes avoid the player: 4b and 5b drag in column 3,
    6 in column 2.
  - **Captions:** D4's, with a caption for each step that needed one
    ("You carry the key now.", "Back to the lock.", "Step onto the
    plate: the gate opens.", "Step under the gap.", "The way is
    clear.", "Step onto the stairs."). 4a's try reads "Pick up the key,
    open the lock and reach the stairs." (the goal is the exit, not the
    lock). The Mite caption says when it bites ("Once it's next to you,
    it bites on its next turn"), since waiting next to one is safe for
    a turn; the Wait caption drops D4's "(Space, or the Wait button)",
    which the how lines already say. 4b's thickness caption names the
    shape ("see the stacked edges") and is a caption on its own after
    the gate's, so the fold step keeps its own words; it says "a full
    stack" rather than "thick card", since Card is a material now.
  - **`wait` need:** the demo line with its waits taken out gets bitten
    and misses the goal (D4's wording). A stronger "no unhurt line
    without waiting" doesn't hold (a side step also lets the Mite come
    to you) and isn't the lesson's point.
  - **Unhurt parts end the try at the first hit** (`goalMissed`), with
    "Not quite: Ouch: that cost HP" and Try again, rather than letting
    the player walk on to a "Close!" at the stairs.
  - **The ghost hand enters on the board** (fading in, from below and
    right of its target) instead of from under the board, where it
    slid over the caption bar in portrait.
  - **TU1's known issue (short landscape) settled:** at max-height
    500px the lesson's controls sit in one row (a label may wrap inside
    its 44 px button) with tighter type, so 640x360 and 844x390 show
    every step's caption and both how lines unscrolled (checked for all
    six lessons). Smaller screens (568x320) still scroll the words; the
    controls stay in view, as TU1 designed.
  - **Hint lists** follow D4's mapping: keys gets key-lock, plate-gate,
    thick-stack; mites gets mite-bump, pin, pinned-self, fold-enemies;
    drop gets brute-heavy. Lesson 6's done panel suggests the Puzzles
    and says more lessons are coming until TU3.
- Tutorial engine (TU1) (PR 100, 2026-12-05, Claude's choice (creative
  lead)): settled while building D4's engine and lessons 1-3 (spec:
  docs/08-roadmap.md "Tutorial (D4)").
  - **Step kinds:** a preview and its cancel are two steps (`preview`,
    then `cancel`), so each has its own caption and Step stops between
    them; a step with no `code` is a caption on its own (read time
    scales with its length). Lesson 2's pinned-self caption reads as a
    lead-in ("Fold paper onto yourself and you're pinned under it")
    because captions show before their input; each lesson also gets a
    caption for its last move where D4 had none ("Step onto the
    stairs.").
  - **The ghost's drag** grabs the farthest folding-side cell whose
    landing is on the board (the paper metaphor: pull the far side
    over), in a lane the step names (`lane`) so the hand avoids the
    player and the stairs read as the thing moved; the hand lifts away
    after every release, so the turn plays in full view. A tap on Undo
    or Wait lights the HUD button (ink ring) instead of drawing a hand
    over the DOM. Key demos show caps over the board's top edge (above it
    when there's room); `keysFor` prefers repeats ("↓ ↓" over "↑ ↓").
  - **How lines** are prefixed with the input ("Touch:", "Mouse:",
    "Keys:"); the pointer fold line says "Drag the side that folds over
    to where it lands" (D4's "across the dashed line" didn't match the
    solid preview line). While trying, both lines give the general
    controls (step, and fold when the part has charges).
  - **Bar height:** in portrait the caption bar keeps its tallest step's
    height (measured on mount and on resize) so the board doesn't jump;
    in landscape the words scroll inside the bar, the controls stay in
    view, and the lesson's HUD actions sit in one row. (Updated in TU2,
    PR 101: short landscape now fits without the scroll; see "Lessons
    4-6 (TU2)".)
  - **Ending:** a lost try shows "Torn ... It's only a lesson" with Try
    again (counts in `tries`), Watch again and Lessons; a demo's end shows
    "That's how it's done. Now you try." with Your turn and Replay. The
    pause menu in a lesson: Resume, Reset (while trying), Watch again,
    How to Play, Send feedback, Settings, Lessons, Quit to Title.
  - **Lesson 3's done panel** suggests the Puzzles; with lesson 4 not
    built yet it says more lessons are coming. The Tutorial list shows
    lessons 4-10 as "Coming soon" (disabled) until TU2 / TU3.
  - **Hints seen on passing** (TU3's checklist) waits for TU3 with Show
    me; the lessons' `hints` lists are in place now.
- Long Fold (3.0.0) (PR 99, 2026-12-05, Claude's choice (creative
  lead)): settled while making the acts mode a real mode (spec:
  docs/08-roadmap.md "Acts (D3)").
  - **Unlock:** open once the stats show a Crane win (`crane`, counted
    since PR 48) or any won run (`won`, since 7e: every won run beat
    the Crane), so players who beat it before 3.0.0 have it at once;
    Long Fold runs keep it open. Wins from before 7e (only `meta.runs`
    counts them) can't be told from losses, so those players need one
    more win. A run that first opens it says "Now open" on its summary.
  - **Hidden until open:** the row isn't shown locked; How to Play and
    the Stats screen say how to open it, so a new player's title screen
    stays short.
  - **Row placement and names:** Long Fold sits right after New Run,
    which keeps its label and id; once Long Fold shows, New Run's note
    reads "Short Run: 9 floors and the Great Crane".
  - **Daily and challenges stay Short Runs:** a challenge link or a
    daily is never Long Fold, so a Long Fold summary has no Challenge
    a friend button; its New run and Retry this seed stay Long Fold.
    `?mode=long` is kept as a dev shortcut that forces it.
  - **Stats:** `long: { runs, won, best }`, best the furthest act
    reached (a win counts in `won` and shows as "All 3 acts (won)");
    RunRecords of Long Fold runs carry `act`, so recent runs read "Torn
    on act 2, floor 3". Best run, spirits and totals count Long Fold
    runs as before (out of 21 floors).
  - **Telemetry:** `run.start` dv 2 adds `mode` (`short` | `long`);
    `run.end` dv 3 adds `mode` and `act` (`{ act, bosses }` or null).
    Other events keep their shapes: `floor.start` already carries `act`,
    and the run id ties the rest to its `run.start`.
  - **How to Play:** a "Ways to play" list after the hint cards (Short
    Run, Daily Seed, Keep folding, Long Fold, Puzzles).
  - **Version scheme:** a major bump is a roadmap stage's headline
    release only (2.0.0, 3.0.0); `3.<m>.<p>` after it, as 1.x and 2.x.

- Tutorial (D4, PR 98, 2026-12-05, Claude's choice (creative lead)): the
  user asked for a tutorial mode that shows how to do things, with the
  visuals and words to match; the direction (title button, first-launch
  offer, Show me on hint cards, watch-then-try lessons on real boards
  with a ghost hand) was agreed with them. Spec: docs/08-roadmap.md
  "Tutorial (D4)". Decided here:
  - **Ten lessons, fifteen parts:** walking; first fold (preview,
    cancel, pinned self, undo, bridging); ride and lift; keys, plates
    and gates; Mites (bump, pin); void drop (Brute); ink and tacks; foil
    and card; the Great Crane (dodge its fold, drop a void on it); the
    Grand Mantis. Every lesson is open from the start (How to Play
    already shows the boss cards). Strand, key-fold and the newer
    creatures get no lesson: their cards explain them well enough.
  - **Boards are map rows** (core/maps.js letters, plus `under` and an
    `on` option for parseMap), not level codes: levels can't hold the
    bosses, and rows are reviewable. Each board, demo line and goal was
    replayed in D4 with a scratch breadth-first search (goals: exit,
    unhurt, dodge, hit); none copies a campaign level (lesson 3 shares
    LIFT THE FLAP's idea on another board, riding the lifted flap back).
  - **Pass by goal, not by moves;** goals are state checks
    (`LESSON_GOALS`). The solver gets an optional `goal` so tests can
    prove each part; parts carry `needs` (fold, lift, tack, wait) proven
    like floor needs.
  - **It plays on the floor screen** in an outside-run lesson mode (like
    test play), with `ui/lessonPlayer.js` driving it through a few hooks;
    demos go through the real `dispatch`, so rules, clips, sounds and
    refusals are the game's own. Not a separate screen: the floor screen
    already has the HUD, input, preview and playback a lesson needs.
  - **Ghost hand** is a renderer pass; drags come from `dragFor` (the
    inverse of `creaseFromDrag`) and keys from `keysFor` (search over
    `stepCrease`), both round-trip tested. The how-to line is generated
    per input source, with the other input's line always shown small.
    Reduced motion: still frames with arrows, advanced by Step.
  - **Progress** in `foldwork.lessons` (done ids, offered), kept through
    Reset progress like hints; passing a lesson marks its hints seen.
  - **Hint button in a lesson replays the demo** (the step search only
    knows "reach the exit").
  - **Telemetry:** `lesson.end` and `lesson.offer` only; floor events
    stay quiet in lessons.
  - **Split:** TU1 (3.1.0) engine, player, ghost, Tutorial screen and
    title row, lessons 1-3; TU2 (3.2.0) lessons 4-6; TU3 (3.3.0)
    lessons 7-10, Show me links, the first-launch offer. After 3.0.0
    Long Fold, before fold verbs.
- Foil-only layouts (A3b, PR 97, 2026-12-04, Claude's choice (creative
  lead)): the foil layouts A3 deferred.
  - **The bar:** as paper, the shortest 1 HP line lifts a flap back (a
    test replays it on foil and wants it refused); on foil another line
    wins (checkFloor); no win without a fold. Not required: that paper
    can't also play the foil line (it always can: foil only takes moves
    away), so "foil changes the answer" means the shortest answer moves.
  - **How they were found:** hand edits of the lift layouts went nowhere
    again (f5-sink has no foil win even with 4 charges; f7-garden with 3
    wins without a lift as paper too; every foil win among ~2,300 random
    1-3 cell f4-lift edits also won with no fold). A scratch random generator (6x6, a void row, a thick
    exit, key and lock, walls and voids, 2-3 charges) kept boards whose
    paper line lifts and whose foil line is different; a few dozen in
    tens of thousands passed, most of them a ride-and-lift-back shortcut
    with the same idea on foil. Two of them carry an idea worth a floor; trimmed of
    decoys (a key and lock in the perch did nothing) and proven.
  - **f4-perch (floor 4):** the thick exit sits in a corner behind voids
    and a thick wall. Its lesson is the thick-stack rule (thick card folds
    only onto an empty cell): emptying two rows lets the exit fold down
    to you. Paper rides up, lifts back, then folds a column over.
  - **f5-hem (floor 5):** folding the two-row bank up lays its bottom row
    over the key; hemming the bottom row first makes a bridge that stops
    at the void row. Paper rides over and lifts the flap off the key.
    `needs` is only 'fold': with diagonal creases, three folds carry the
    thick lock and exit to you (a Frog or diagonal-relic answer, fine).
  - **Enemy-free:** a Mite on the perch's far bank made paper's lift line
    unsafe, so paper took the foil line too; both stay puzzles of folding.
  - **Pools:** they are foil templates of their own (no `layout`), so they
    count toward Layouts found and join the Puzzle of the Day (as foil
    levels; par table re-run). Act 2 draws them at tiers 4 and 5.
  - **Not now:** more of them (the generator script was scratch; the
    method is above), and card-only layouts.
- Grand Mantis (B1, PR 96, 2026-12-04, Claude's choice (creative lead)):
  settled while building B0's spec (docs/08-roadmap.md "Act 3 boss (B0)").
  The spec held up everywhere; these are the details it left open.
  - **Plans and events:** its wake is a plan of its own (`rest`, turn.js
    counts `wake` down), so ENEMY_AI stays plan-only. Events: `mark` with
    `line` / `smooth` (`tagged`, `quick` flags for the hints), `cut` (with
    the touched `cells`), `smooth` (`cap: true` when a fourth cut heals the
    oldest), `tear` (a fold along its cut landed on it: the cut is spent,
    the `tear` sound), `parry`, and `rise` with `slice: true`.
  - **What threatens it** (phase 2's smooth): a whole fold along the cut,
    either side, valid now (pocket folds and charges aside), that moves
    paper onto its cell. The line it marks in the same beat is never the
    one it smooths. In phase 3 the tag comes with the re-mark right after a
    cut, so a fresh cut that reaches it lasts exactly one action.
  - **The slash** is a hit on the top layer only, so a player pinned under
    paper is safe (the general rule; the hall's stored line uses it), and
    the Sharp Teeth twist's extra damage applies, as to the Crane's swat.
  - **Slicing onto a wall:** a landing whose top is a wall still lifts it on
    top (it never walks, so nothing else changes).
  - **Live scores** (`liveScores`, core/turn.js): a floor state records
    `cutter` at setup, so floors without a cutting boss never scan the
    board (the solver's hot path). The renderer keeps `scene.scores` for
    the arena's dashed lines and draws cuts and the mark in a pass of its
    own (`drawSlashMarks`); the fold gesture reads the live scores.
  - **Arenas:** `f9-mantis` (open hall, scores v1 v6 h6) and `f9-thicket`
    (wall pillars and a wall row over your nook, scores v1 v6 h1). Stored
    lines are the solver's shortest 1 HP lines (breadth-first, ~35 s each,
    about 120-160k states): 13 turns / 6 charges and 19 turns / all 7. Map
    letter `N`. The twist table has rows for them (endless never draws
    them).
  - **Act screen:** act 3 says "At the end: the Grand Mantis."; acts 1-2
    keep their text. ACT_DEFS name each act's boss.
  - **Stats:** "Grand Mantis beaten" shows once it is at least 1; a Long
    Fold run counts at most two Crane wins (acts 1-2).
  - **No LOGIC_VERSION bump:** for every floor without the Mantis the
    rules are unchanged (bossDrop became bossHit with the same steps).
- Act 3 boss (B0, PR 95, 2026-12-04, Claude's choice (creative lead)):
  the parked second boss, for act 3 (card) of Long Fold. Spec:
  docs/08-roadmap.md "Act 3 boss (B0)".
  - **The Grand Mantis, a card mantis that cuts score lines:** it never
    folds the floor (the Crane's whole idea), so the two fights don't
    rhyme. Card's rule (only scored lines fold) becomes the fight: its
    slash scores a new line, and only a fold along one of its own cuts
    hurts it. The arena's scores are never touched; it only smooths its
    own cuts.
  - **Its slash tracks you:** it marks the crease bordering your cell on
    its side (the axis where you are farther apart; ties `h`) and cuts it
    on its next beat: 1 damage to anything touching the line, then the
    line is a cut. One step away dodges, and the dodge is what hands you
    the weapon. A slash that tracks the player is readable in one
    sentence ("the line between you and it") and needs no search.
  - **Damage: a fold along a cut that lands paper on it, 2 HP; the cut is
    spent and it flees** (fleeSpot, as the Crane). Other landings: it
    slices through onto the top (no pin), so the arena's scores are for
    moving, not hurting. A rider landing on it pins it, as today. No
    voids in its arenas, so the void drop never applies.
  - **Bump: a parry** (no damage, no flight): the Crane's bump-to-place
    trick doesn't carry over; it moves only when hit.
  - **Same size as the Crane:** 6 HP, three phases of 2, three hits, 7
    charges, a 7x7 arena, fresh sheet on each phase (cuts heal too).
    Phase 2 smooths the oldest cut that threatens it (one action's
    warning, drawn as a wave); phase 3 cuts every turn instead of every
    other. No minions and no double marks: escalation by tempo and by
    taking weapons away, not by more pieces.
  - **Wake of 2 enemy phases** before its first mark: the slash follows
    the player, so without it every waiting line would be hit on turn 2
    and no arena could pass FAIR_OPENINGS.
  - **At most 3 cuts** (the oldest heals): an all-scored board would undo
    card.
  - **Cuts are scores on every material:** on card they join
    `rules.scores` for every reader through one helper; on paper (tests,
    dev) they only mark the weapon. The Mantis appears only in act 3.
  - **Two card arenas** (`f9-mantis`, `f9-thicket`), new templates (no
    paper layout to copy), proven by the Crane's arena tests made
    boss-generic. They count toward Layouts found; not in the Puzzle of
    the Day.
  - **No LOGIC_VERSION bump, no save code change, no new telemetry:**
    nothing existing changes; its fields are primitives rebuilt from the
    action log; floor events already carry the template id. Stats gain
    a `mantis` count (act 3 wins), the act 1-2 bosses stay Crane wins.
  - **B1 is one PR (2.15.0):** the checklist is in the spec. Order after
    it: A3b foil-only templates, then 3.0.0 Long Fold.
- Card act (A4, PR 94, 2026-12-04, Claude's choice (creative lead)):
  settled while building it.
  - **Act 3 draws F5-F8, not F3-F8:** D3's "acts 2 and 3: F3-F8" was a
    loose summary; its own formula `min(8, j + 2(k-1))` (core/acts.js
    `actTier`) gives act 3 tiers 5, 6, 7, 8, 8, 8. So card copies are made
    for F5-F8 only; F3-F4 card copies would never be drawn.
  - **Card copies:** `<id>-card` entries made by `materialCopy` (core/
    floors.js; `foilCopy` is now its foil case) from `CARD_COPIES` (paper
    id → scores), `layout` the paper id, as A3's foil copies (Layouts
    found counts the layout once; the Puzzle of the Day skips them).
  - **Which layouts:** every F5-F8 layout with a fair opening and a tip
    line: 18 copies (F5 3, F6 5, F7 6, F8 4), so act 3's floors never fall
    back to paper. Left out: f5-sweep, f5-press, f8-crossing, f8-jaws
    (unfair openings, as for foil). f5-sink and f7-garden, which foil
    leaves out, are in: a scored line folds from either side, so their
    lifts still work.
  - **How scores are picked** (`tools/score-template.js`, `pickScores`):
    the creases of the tip's line (so every tip stays true on card), then
    any creases a variant's 1 HP paper line needs where the scored ones
    can't win it (mapped back to the rows as drawn), then up to two decoys:
    unscored straight lines that fold somewhere on the way (the opening or
    a board along the shortest card line), nearest a scored line first,
    kept only if no variant's shortest card line gets shorter. Diagonals
    are never scored (no paper line uses one). Scores only narrow paper,
    so every lesson (`needs`) still holds; the tests re-prove all of it.
  - **Thin scores are fine:** thick card already pins most of these
    layouts to a few lines, so several copies score just 2 lines, and four
    have no decoy (no other line folds on the way, or each one shortcuts:
    f5-sink, f6-gauntlet, f8-roll; f5-crossfire has one). Card reads as
    the act where the answer's lines are given and the order is the
    puzzle. Card-only layouts (card changes the answer) can come later,
    as A3b does for foil.
  - **Act 3's boss stays a paper Crane arena until B1:** the Crane's folds
    don't read `rules.scores` (`chooseCrease` tries every crease), so a
    card arena would need the Crane bound to scores and new stored lines,
    work B1's new boss replaces. The plan's `paper` is `[7]` for act 3;
    the act screen says "The boss arena is still plain paper."
  - **Twist table:** re-run for the card ids (endless never draws them;
    the table must cover every template). Par table unchanged (copies are
    out of the Puzzle of the Day).
- Foil act (A3, PR 93, 2026-12-04, Claude's choice (creative lead)):
  settled while building it.
  - **Foil copies:** `<id>-foil` entries made by `foilCopy` (core/floors.js)
    with `layout` naming the paper template. Layouts found counts a copy
    as its paper layout (seeing either finds it; the total doesn't grow),
    and the Puzzle of the Day leaves copies out (the paper layout is in
    its pool already; the par table is unchanged).
  - **Which layouts:** the F3-F8 templates the twist table proves on foil,
    held to the bar every template since 9h meets: a fair opening (no hit
    in the first 3 turns) and a tip line. Six older layouts fail the fair
    opening (f3-ferry, f4-gatehouse, f5-sweep, f5-press, f8-crossing,
    f8-jaws) and stay paper only; f4-lift, f5-sink and f7-garden need a
    lift. That leaves 21 copies, at least two per tier (F4 and F5 have
    two), so act 2 never falls back to paper. Copies of layouts older
    than TIP_LINES (f3-vault, f3-brute, f4-relay, f6-drop, f6-twin,
    f7-pocket) get a tip line of their own (the foil solver's 1 HP line,
    which follows the tip).
  - **The Crane on foil:** its folds obey foil. It never marks a crease
    that would lift a flap back (yours or its own), and a marked crease
    that has become a lift when due (you folded its line from the other
    side) fizzles, as an invalid one does. The ↺ lift tags aren't drawn
    on foil, and foil arenas drop the `crane-lift` hint. No LOGIC_VERSION
    bump: a Crane never met `noLifts` before (levels can't hold one, and
    endless's Foil twist is off on every arena), so no stored line or
    replay changes.
  - **Foil arenas:** D3's "no current arena wins without lifts" came from
    the twist table's capped search. A breadth-first boss search (the
    test's `quickBossWin` pruning, no lifts) finds lift-free clean wins
    for f9-crane (8 turns) and f9-roost (9 turns), none for f9-rift and
    f9-screen within 12. So act 2's arenas are `f9-crane-foil` and
    `f9-roost-foil`: copies with their own stored line, tip and hints,
    held to every arena test (no clean win in 6 turns, 5 with
    diagonals, the spirits' lines, fair opening, tip line).
  - **New foil-only layouts deferred (A3b):** chapter 5's bar (as paper
    the solver's line lifts; on foil another line wins) is easy to meet
    and hard to meet well: a scaled-up NO TAKE-BACKS passed it but was
    won by one plain bridging fold, and no single-cell edit of f5-sink
    gave a clean foil win. Act 2 is complete without them, so they get
    their own design pass (A3b) rather than shipping weak floors.
  - **Older dev saves:** a `?mode=long` run saved mid-act-2 before 2.13.0
    gets act 2's new plan on Continue (the floor no longer matches, so
    it restarts, as any template change does). Long Fold is behind the
    dev param, so no migration.
- Template materials (A2, PR 92, 2026-12-04, Claude's choice (creative lead)):
  settled while building it.
  - **A material template is its own entry:** `material` / `scores` on a
    `FLOOR_TEMPLATES` entry make that template foil or card everywhere
    (no per-template list of "also proven as" materials). A3 / A4 add
    foil and card entries (copies of foil-proven paper layouts included,
    under their own ids), so each is proven once, under its material,
    by the existing per-template tests.
  - **Rules ride on the built floor:** `buildFloor` adds the material's
    `rules` (paper floors still have none, so nothing paper changes:
    the twist and par tables come out the same), so `checkFloor`, NEEDS,
    FAIR_OPENINGS, TIP_LINES, the twist table and `quickBossWin` read it
    with no list of their own. `floorSetupFor` keeps a setup's own rules
    over relics (`applyRelics` used to drop them); spirits and twists
    still apply on top.
  - **Score keys map by the board's geometry:** flipH v i → v (w-i),
    d i ↔ a (w+h-2-i); flipV h i → h (h-i), d i ↔ a i (same index);
    rot180 both. The roadmap's "d ↔ a" only names the axes; the test
    checks every key folds the mirrored cells.
  - **Pools:** Short Runs, endless and act 1 draw only paper templates
    (`templatesFor` defaults to paper; `null` lists all). An act draws
    its material's templates per tier; a tier with none falls back to
    its paper ones, played as paper, and the plan lists those floors in
    `paper`. The act screen says "for now this act folds like paper"
    only while the whole act is fallback, else the material's line (and
    "A few floors are still plain paper." when mixed).
  - **Puzzle of the Day:** a material template's variants become levels
    of that material (`variantLevel`), so a foil or card template can be
    a day's puzzle once the par table proves it.
- Acts engine (A1, PR 91, 2026-12-04, Claude's choice (creative lead)):
  settled while building it.
  - **Floors count within the act:** `run.floor` 1-7, `run.lastFloor` 7
    (floor 7 is the boss), the act in `run.act = { act, gate? }`, as
    endless keeps its loop: the save code's 4-bit floor fields still fit,
    and `cleared` stays the run total (derived in codes:
    `clearedBefore(act, floor)`).
  - **Between acts:** the boss win itself heals +2 HP (after the clean
    heal) and rolls the relic offer (no rest; stream
    `act-<k>-offers-7` of the act just done); the offer comes first,
    then the act screen ("Act 2 of 3: Foil", Begin act 2). The run waits
    with `act.gate` through both, so a save code or Continue lands back
    on the right one.
  - **Act streams:** floors `act-<k>` / `act-<k>-floor-<j>`, offers
    `act-<k>-offers-<j>`, act 1 included (Long Fold is new, so it shares
    nothing with Short Run's streams). Boss arenas avoid earlier acts'
    arenas too, by their weight; floors weight 1, as endless.
  - **`?mode=long` is not a dev-run param:** its runs save, continue and
    bank scraps like any run, so the mode can be played through before
    3.0.0. It makes every new non-daily run a Long Fold run.
  - **Scraps, stats, summary:** the boss bonus per act boss beaten ("Act
    bosses"); stats count each as a Crane win until B1 adds the act 3
    boss; the summary and recent runs read floors out of 21. Hint counts
    stay keyed by the act's floor (they only sum).
  - **No new telemetry yet:** floor.start carries `act` (optional, like
    `loop`); `run.start` / `run.end` with the mode wait for 3.0.0 (dv bump
    and Privacy page then).
  - **Save code version 8:** one act bit (+ act 2, gate 1); older codes
    read as Short Runs.
  - **Materials are recorded, not applied:** `actPlan` and `info.material`
    carry the act's material; the act screen says foil and card rules
    arrive later. A2 applies them.
- Acts (D3, PR 90, 2026-12-03, Claude's choice (creative lead)): settles
  the roadmap's "Act length" question. Spec: docs/08-roadmap.md "Acts (D3)".
  - **A new mode, Long Fold, beside Short Run:** the 10-15 minute run is
    the game's core and the daily seed's; acts don't change it.
  - **6 floors and a boss per act, 21 floors:** about 35-45 minutes.
    Three 9-floor acts would be 27 floors and use up the pool; 4-floor
    acts leave no room for a ramp. Act 1 draws F1-F6, acts 2-3 F3-F8.
  - **Paper, Foil, Card in that order:** card removes the most choices.
  - **Foil reuses proven templates:** the twist table already shows 38 of
    42 win on foil; new foil templates add the ones where foil matters.
  - **Card templates are tool-scored:** scores come from proven lines
    plus decoys, then proven; flips map score keys.
  - **Between acts +2 HP, not a full heal:** HP stays a run-long
    resource, as rests are.
  - **Bosses:** the Crane for acts 1-2 (foil arenas for act 2), a new
    boss for act 3; Long Fold ships as 3.0.0 only with it (the second
    boss, parked since PR 64, is unparked here).
  - **Endless stays Short Run's:** Long Fold ends at its act 3 boss.
- Chapter 5 details (X2, PR 89, 2026-12-03, Claude's choice (creative
  lead)): settled while building it.
  - **Four card levels, two foil:** card has more to teach (a score on
    your side, a scored diagonal, scores that move creatures, two scores);
    foil's one rule is taught twice, each a chapter 1-2 board players
    know (LIFT THE FLAP, KEY KEEPER) with a new answer.
  - **A material level must need its material:** the same board as paper
    can't be won, or wins by a line the material refuses (an unscored
    crease, a lift). `tests/puzzleCampaign.test.js` checks it; the
    campaign tool prints each level's paper proof while designing.
  - **Strictness as chapter 4:** FAR ROW's Mite can be bumped rather than
    pinned; its par line shows the pin.
  - **Levels only:** templates still carry no material (acts, D3).
- Materials engine (X1) (PR 88, 2026-12-01, Claude's choice (creative
  lead)): settled while building it.
  - **A scored diagonal folds without diagonal creases unlocked:** the
    score is the paper saying where it bends; unscored diagonals stay
    locked as ever. Scores ignore the side: either half folds.
  - **Card with no scores doesn't lint** ("score at least one"); foil
    and paper ignore any scores a level keeps (they stay for a switch
    back to card, but don't go in the code).
  - **Editor:** material and scores live in the Board sheet (the bar's
    Size button, now "Board", shows "Card 6×6"): a seventh bar button
    would break the 6/3-column bar. Scores are toggle buttons per line,
    grouped by direction (keyboard and screen-reader friendly); the
    board behind draws them.
  - **Drawing:** dashed ink lines with a notch at each end, drawn every
    frame over the tiles (not in the board cache), so they show by shape.
  - **Templates don't carry a material yet:** no floor uses one; acts
    (D3) decide where materials enter runs. Levels only for now.
  - **No LOGIC_VERSION bump:** paper rules are unchanged, and older codes
    read as paper.
- H3 health check (PR 87, 2026-12-01, Claude's choice (creative lead)):
  - **No test speed work:** the full suite is 67 s on 4 cores (74 s at H2
    with 120 fewer tests); the slowest test is the f4-relay proof (13 s).
  - **No solver work:** a Hint from the start of every template variant
    finds a line in under 0.9 s on desktop (worst f7-pocket, 12012 of
    the 40000 states), off the main thread in `ui/hintWorker.js`.
  - **The 05 module tree stays the original plan:** `sw.js` `SHELL` is
    the full module list (tested), so 05 points there rather than list
    92 modules by hand.
  - Spec docs 03/04/05 brought up to date with 2.x (charges, floor
    intros, Echo Fold and Crease Trap as built, spirits for sale, title
    rows, pause menu, H and R keys, storage keys, the service worker).
    The rarity and scrap-rate entries in OPEN-QUESTIONS stay open for 9c.
- F2 details (PR 86, 2026-12-01, Claude's choice (creative lead)):
  - **f8-roll** reuses chapter 4's finale (OVER AND OVER) as a floor-8
    template, grown to the 7x7 a floor needs and given a second Moth: a
    roguelike player meets the roll-over idea without having played
    Puzzles. Floors must be square, so the far bank is three thick rows.
  - `needs: ['fold', 'key']` only: a 1 HP Moth can be bumped, so no
    `pin` need (as f7-moat); the tip line asserts both pins.
  - No relic for Moths: the 2.x relic slots went to ink (F1).
- Chapter 4 details (C4, PR 85, 2026-12-01, Claude's choice (creative
  lead)): settled while building it.
  - **Ideas changed from D2's list where the rules made a better one:**
    "a moth and a Mite side by side" became FALL AND RISE (one holed fold
    drops the Mite and only lifts the Moth); "a tacked moth" became LEFT
    BEHIND (a Moth won't stay on a tack: it flies off, so the tack holds
    a thick corner and the Mite instead); the finale (OVER AND OVER)
    calls back ROLL IT OVER with a key and a Moth.
  - **Moths make few levels strict:** a lone 1 HP Moth can always be
    bumped, so a level can't force the pin (as f7-moat). Each par line
    shows its idea's events instead (fall + rise, soak death + pin, pin,
    the tack fold, two folds), and LEFT BEHIND's other fold is refused
    by its thick corner.
  - **FALL AND RISE is a 2-turn level** (like FIRST FOLD): it shows both
    rules in one fold, so it opens the chapter's run after IN MID-AIR.
- After 2.x direction (D2, PR 84, 2026-12-01, Claude's choice (creative
  lead)): what follows 2.6.0. Spec: docs/08-roadmap.md "After 2.x (D2)".
  - **Finish 2.x first:** chapter 4 has 1 of 6 levels and the Moth has
    one floor; finishing them is cheap (the tools exist) and leaves no
    half-built chapter on the Puzzles screen. Then H3.
  - **Stage 3 starts with materials, not acts.** Acts change the run's
    structure and need a boss per act; materials are plain rule data
    that the editor and solver can prove one level at a time. Building
    them puzzle-first (levels, then a campaign chapter) tests each
    material before a run depends on it.
  - **Materials list (settles the roadmap question's first half):**
    Paper, Foil, Card. Washi changes no rule, so it isn't a material.
    Silk is parked for Stage 4 (it is a fold verb more than a material).
  - **Foil keeps free undo:** undo is the preview's safety net and the
    accessibility promise; "permanent creases" means no lifts, as the
    endless twist already plays.
  - **Card's scored lines are level data**, any crease (diagonals too);
    an unscored crease can't be folded by anyone (player or boss).
  - **Versions:** materials ship as 2.9 and on; 3.0.0 is the stage's
    headline, when acts land. Act length stays open until D3.
- Moth details (M1, PR 83, 2026-12-01, Claude's choice (creative
  lead)): settled while building it.
  - **Def:** `moth`, 1 HP, attack 1, `ai: 'chase'`, def flag `fly`. Art
    is two pairs of spread wings on a thin body (shape, not tone).
  - **Footing:** any walkable tile, voids and ink included (`flyFooting`,
    its own reach field). Walls, locks and closed gates still stop it.
    Ink never hurts it and makes no `ink` event; paper it rides onto ink
    still soaks.
  - **Empty cells** (paper folded away, drawn like voids): it glides over
    a run of them in one move to the next sheet (`flyStep`), since a
    creature must ride a layer; never onto the player that way, so it
    can't bite across a gap.
  - **A void folded onto it:** it rises onto the void (`rise` event, the
    preview's ↑ badge), no fall, no fold kill, no refund. Under a void
    that carries a creature it is pinned. Plain paper pins it; a bump
    kills it.
  - **Stranded** for a flyer means no path on its own field (walls,
    gates, locks, edges). No new per-creature state; no `LOGIC_VERSION`
    bump; `relaxedFloor` unchanged (moths don't help the player).
  - **Level codes:** version 2 with 4-bit creatures; `encodeLevel` writes
    the oldest version that holds the level (`codeVersionFor`), so every
    moth-free level keeps its exact code and `puzzleKey` (stars).
  - **Hints:** `CREATURE_HINTS = { moth: 'moth-fly' }`, like
    `TILE_HINTS`, for newer creatures only.
  - **f7-moat** (floor 7): two moths across a void moat; pin both in
    mid-air with the fold that carries you over. `needs: ['fold']` only:
    a lone 1 HP chaser can always be bumped, so a `pin` need never held;
    the tip line asserts the two pins (as f7-pocket and f7-orchard).
  - **Campaign chapter 4 "Paper Moths"** starts with one level, c4-1 IN
    MID-AIR (1 fold, 7 turns), rather than stretching chapter 3 or
    replacing a level. The last chapter may hold 1-6 levels while it
    fills; earlier ones hold 6.
 2026-12-01, Claude's choice
  (creative lead)): settled while building it (`core/potdStreak.js`).
  - **What counts:** a win at the Puzzle of the Day opened on its own
    UTC day. A play that crosses midnight still counts (the floor screen
    checks the date when it opens); Play again re-checks, so a replay
    after midnight doesn't. A past day earns stars only.
  - **Stored small:** `meta.potd = { last, run, best, days }`, not a
    list of days (a list grows forever). A day older than `last` is
    never counted. The streak stays alive through the day after `last`
    (like the daily seed's streak in Stats).
  - **Where:** the title row's note adds "Streak: N days" while one is
    alive; Puzzles shows the streak and best under Today (and a nudge to
    clear today's to keep it); Stats & History gets a "Puzzle of the
    Day" section once a day has counted (days, current, best). The win
    panel says the streak, and "Your best yet!" when a new best (2+).
  - **The last 7 days:** the 7 days before today, newest first, in a
    section after the chapters (so the campaign isn't pushed down), each
    with its spirit, stars and par. A past day is this version's pick
    for that date. No telemetry for puzzles (they stay quiet).
  - **No `META_VERSION` bump:** `potd` is a new field; parseMeta fills it.
 2026-12-01, Claude's choice (creative lead)):
  settled while building it.
  - **Four floors:** `f5-blot` (one fold drops a Wasp and a Mite onto
    the ink below them), `f6-tacked` (the lock, exit and walls are thick
    card; a tacked strip holds the cells that would land on them, so the
    crossing fold goes ahead), `f7-inkwell` (an ink row with one gap:
    line up and ride into it; a Bloom's Mite riding along soaks),
    `f8-raft` (f6's strip plus a plate you ride over to a thick gate).
    f8 reuses f6's idea on purpose: floor 8 is "everything at once".
  - **`tack` is a need, `ink` isn't:** with every tack plain floor, f6
    and f8 can't be won (proven with diagonals and as each spirit). An
    `ink` need (ink as floor, 1 HP) never held: wherever a fold can soak
    an enemy, another fold can pin it. The ink floors' tip lines assert
    the soak kills instead, and f7's clean line is the one into the gap.
  - **Tacks only as bare tiles in templates:** `parseMap` can't put a
    creature or key on a tack (the top layer is floor), so templates use
    tacks the way f6/f8 do; a creature on a tack stays a level-editor
    thing.
  - **Corner voids** on f6/f8's far row stop a diagonal crease from
    bridging the gap without the tacks (the Frog found that line).
  - **Relics:** Blotting Paper (common, defense) and Wet Ink (uncommon,
    utility) are shop relics, not starters, so no existing run's offers
    change until a player buys one. Blotting Paper still emits the `ink`
    event (`blotted: true`) with no damage.
  - **Found how:** by hand with the solver, helped by a scratch mutation
    search over sketches (kept when the clean line soaks an enemy or the
    tack need holds, and every proof passes), then tidied by hand.

- Chapter 3 details (C3, PR 80, 2026-12-01, Claude's choice (creative
  lead)): settled while building it.
  - **Levels:** FIRST BLOT (fold the exit over three rows of ink),
    SOAKED (fold a Mite onto ink), COVER UP (ride a plate over ink to a
    gate), TACKED DOWN (a Mite on its tack stays behind), TACKED KEY (the
    key is tacked: take the lock to it and lift the flap back), HOLD FAST
    (soak the Mite, then a tack keeps paper off the exit). New 2-3 SLIDE
    RULE: a vertical crease slides the Creaseling onto the plate.
  - **"A tacked exit row" dropped:** an exit can't sit on a tack in a
    level code (lower layers are plain floor), so an exit row of tacks
    still lets the exit itself move; TACKED KEY teaches the same "the
    held side can't come to you" idea with a key.
  - **HOLD FAST was found by a search** (random boards, kept when the
    proof line soak-kills a Mite and a tack holds a cell, and the level is
    fair and needs folds), then tidied by hand.
  - **Open levels:** a level already cleared stays open even if the one
    before it isn't (`isOpen`), so players who cleared the old 2-3 keep
    2-4 on; the old 2-3's stars stay in the meta but no longer count.
  - **Fair openings ignore ink steps** (the player's own doing, like a
    void step).
  - **Tile hints for levels:** a level's ink or tacks show their How to
    Play card on first sight (`boardHints`), since Puzzle mode is where
    most players meet them first.
  - **Builder:** `tools/puzzle-campaign.js` takes `i` and `h`, and `on`
    rows for the tile under a creature or key.

- Tack details (T2, PR 79, 2026-12-01, Claude's choice (creative lead)):
  settled while building it.
  - **A tile, not a layer mark:** `tack` is a tile like ink; a tacked
    cell is plain floor otherwise. Paper landing on it buries it but it
    still holds everything from itself down (`heldCount`: the top tack).
  - **Lifts:** whether a fold lifts a flap is decided as before (any flap
    on the folding side); the tack only caps what leaves each cell. A
    tack can never sit above a hinged layer (it never moves, and folds
    land on top), so in practice it holds whole folds, not flaps.
  - **Every fold, the Crane's too:** the cap is in `foldMoves`, so boss
    folds, the preview, the fold animation and the solver all follow.
    No arenas have tacks, so no stored line changes; no `LOGIC_VERSION`
    bump.
  - **Key `h`, not `t`:** the editor's `t` is Test play, so the map
    letter and editor key is `h` ("holds").
  - **Preview:** a fully held cell is `CELL.HELD` (solid outline and a
    tack badge, by shape); a cell with paper on a tack shows the paper
    leaving as usual and the tack staying.
  - **No roguelike floors with tacks yet** (F1), as with ink.

- Ink details (T1, PR 78, 2026-11-30, Claude's choice (creative lead)):
  settled while building it.
  - **Not a hit:** ink damage skips Laminate and Folded Shield (like a
    Soft Landing's fall), so a ward can't make ink free; Blotting Paper
    (F1) is the relic for that. The Great Crane never takes it.
  - **Walking off:** an enemy a fold leaves on ink may step off it (its
    distance is one more than its best neighbour's); it never steps back
    on. An enemy with ink as its only way counts as stranded.
  - **Only stepping and soaking hurt:** a swat, a slide or a fall-back
    that ends on ink doesn't (none of them can happen today: arenas have
    no ink, slides stop before it).
  - **No roguelike floors with ink yet:** the tile is in the editor and
    level codes now; templates (and their first-sight hint) come in F1,
    so runs and the Puzzle of the Day pool are unchanged.
  - Fix found on the way: the pause menu's How to Play (floor screen)
    lost its panel in PR 76's split; the layout audit now opens it.

- 2.x content design (D1, PR 77, 2026-11-30, Claude's choice (creative
  lead)): what 2.x adds after the editor, and in what order. Spec:
  docs/08-roadmap.md "2.x content (D1)".
  - **Ink, not just another void:** a hazard plain paper can't cover
    (it soaks through floor; walls, plates and the rest cover it), 1
    damage on stepping or soaking onto it, and enemies never walk onto
    it, so it hurts them only through folds. Options weighed: a spike
    tile (covered like a void: nothing new) or ink that blocks like a
    wall (no fold play).
  - **Tack instead of mirror tiles:** the roadmap's mirror tile would
    only have redirected Wasp lanes, a rule about one enemy; a tack
    (holds its sheet and everything under it in place in every fold)
    changes folding itself, which is the game's pillar, and foreshadows
    Stage 3's material rules.
  - **One enemy, the Paper Moth** (flies: voids and ink don't touch it),
    because void drops are the strongest answer in the game and a flier
    is the cleanest counter; it needs a level code version (creatures
    are full at 3 bits), so it goes last.
  - **Relics that only help** (Blotting Paper, Wet Ink), so no floor
    proof can break; relics that change fold rules wait for Stage 4.
  - **Campaign:** chapter 3 on ink and tacks; 2-3 (a second void drop)
    becomes a Creaseling level. **Puzzle of the Day:** streaks and the
    last 7 days, as the L5 note promised.
  - **Order:** T1 Ink, T2 Tack, C3, F1 floors and relics, P1 streaks,
    M1 Moth (2.1.0-2.6.0).

- Puzzle of the Day details (L5, PR 75, 2026-11-30, Claude's choice
  (creative lead)): settled while building it (`core/potd.js`,
  `core/parTable.js`, `tools/par-table.js`).
  - **Pool:** every floor 1-8 template variant a level can hold
    (`levelFromBuilt`: 102 of 110; the rest have non-floor lower layers)
    × every spirit (no spirit-less days: the spirit is the day's twist),
    keeping only pairs the solver proves within `PAR_CAPS` (100000
    states, 40 turns; a little wider than the editor's so the Frog's
    diagonal searches fit). The pick is `pick(createRng('potd-<date>'),
    pool)`, UTC date as the daily seed. Adding a template or spirit
    reshuffles future days; that is fine (every device on a version
    agrees, and a past day isn't replayed).
  - **Par from the table, not a stored line:** the floor is built from
    its template at play time, so the table stores only [folds, turns]
    (the solver's shortest-turn line). `tests/potd.test.js` re-proves a
    sample of days and checks the table covers exactly the pool's
    variants, so a template or rule change says to re-run the tool.
  - **Stars** are the campaign's (`core/puzzles.js`), keyed by the level
    (template variant + spirit), so the same pair on another day keeps
    its stars. HP is the spirit's (no run HP). No streaks or day history
    yet: a later idea, not needed for 2.0.
  - **Where:** a title row right after Daily Seed (note: date, spirit,
    stars), and a "Today" section at the top of the Puzzles screen with
    the par. A win offers Play again and Puzzles (no Next).
  - **Version:** this PR is 2.0.0; later releases follow `2.<m>.<p>` by
    the 1.x rule (changelog header).
- Puzzle mode details (L4, PR 74, 2026-11-30, Claude's choice (creative
  lead)): settled while building Puzzle mode (`core/puzzles.js`,
  `core/puzzleCampaign.js`, `ui/puzzles.js`, the floor screen's
  `params.puzzle`).
  - **Stars are three separate goals, kept as a mask:** ★ cleared, ★ folds
    ≤ par, ★ turns ≤ par. A win under the fold par and another under the
    turn par make three stars; the record also keeps the fewest folds and
    turns of any win. Separate goals let a player chase one bar at a time;
    the par line meets both at once, so all three in one play is possible.
  - **Folds counted** are fold actions played (lifting a flap is a fold),
    turns are the floor's turn count at the win, matching `checkLine`'s
    par.
  - **Key:** `p` + FNV-1a 32 of the level's code with the line and
    LOGIC_VERSION left out, so a level keeps its stars when re-proven
    under newer rules (and the same level shared twice shares stars).
  - **Order:** each campaign level opens the next once cleared; the first
    is open. Locked rows stay in the list, disabled, saying "🔒 Clear 1-2
    to open" in words.
  - **Par shown up front:** a puzzle opens with "Par: 2 folds, 9 turns" in
    the HUD note, and the pause menu repeats it. The win panel lists each
    goal ✓ or ✗ in words with the marks (★★☆), the best so far, and Next
    (campaign), Play again, Puzzles. A loss: Retry, Puzzles. Pause: Quit
    to Puzzles.
  - **Shared links play in Puzzle mode:** same stars and meta record; their
    buttons stay as in L3 (Open in editor, Title). A level whose par
    can't be read earns only the clear star.
  - **Quiet telemetry** as for test play (no new event, no Privacy change);
    dev-param runs save no stars, as with layouts.
  - **Hints stay on** in Puzzle mode (the Hint button's search works on any
    level); they don't cost stars. Revisit if playtests say stars feel
    cheap.
- Prove and share details (L3, PR 73, 2026-11-30, Claude's choice (creative
  lead)): settled while building Prove & share (`core/prove.js`,
  `ui/proveSearch.js`, `ui/proveWorker.js`, `ui/levelLink.js`).
  - **Progress is a bar of positions checked** (out of the 40000 cap) with
    the seconds so far: `solve` gained an `onProgress` option called every
    1000 states, which costs nothing measurable. Cancel (or Esc, or Back)
    terminates the worker; the solver can't be interrupted from inside.
  - **Prove & share is never `disabled`:** while the level doesn't lint it
    reads as off (`aria-disabled`, faded and dashed) and a tap says why in
    the status line ("Can't prove yet: ..."). `P` proves from the
    keyboard. The button reads "Prove" over "Share" (its name for screen
    readers is "Prove & share"), two short lines like its neighbours, so
    six bar buttons fit a 320 px phone with large text; in landscape the
    bar is two rows of three.
  - **A proof is not an undo step:** it is stored in place on the level
    (line, logic) and saved; any edit but the title clears it, as before.
    A proven level's status line gives the par. The proven sheet shows
    the par, the code in a box, Share link (system share sheet, else the
    link is copied) and Copy code (the bare code).
  - **A line is only kept if the code can carry it:** encode, strict
    decode, and `checkLine` must win; otherwise it counts as "No way to
    win yet". Never expected (levels have no relics), but a code is never
    shared that doesn't replay.
  - **`?level=` links** open the level straight on the floor screen as a
    "shared level" (the test-play path, `shared: true`): the HUD shows the
    level's title (shortened with "…" when long), no run is touched,
    telemetry is quiet. Win: the turns and folds against the par, Play
    again, Open in editor, Title. Loss: Retry, Open in editor, Title. The
    pause menu has Open in editor and Quit to Title. Open in editor saves
    it as a new level (or opens it unsaved at 50, saying so). The param
    is dropped from the address bar when the player leaves the level, so
    a reload mid-play still has it. Puzzle mode (L4) takes over playing
    them; a dev `?screen=` wins over a level link.
  - **Re-proving:** a level whose stored line claims an older
    LOGIC_VERSION is replayed first; still winning, it is re-stamped with
    this version (same line and par). Otherwise links show a "Shared level"
    screen that proves it (progress, Cancel), then plays it, or says "Made
    for an older version of Foldwork" with Open in editor (the old line
    dropped) and Title. Links to an unproven code are proven the same way
    and fail with the proof's own words. The editor does the same when a
    saved proven level opens: re-stamp, or drop the proof and prove again
    at once. A line that claims this version and doesn't win reads as
    "This level code doesn't read".
  - **Menu > Open a code** pastes a code (Enter or Open), with the same
    words as links ("This level code doesn't read", "Made for a newer
    Foldwork"), and opens it as a new saved level.
  - **A newer code is told from stray text by its CRC:** L1 read any code
    whose first character gave a version above 1 as "made by a newer
    Foldwork", so most mistyped text said that. Now the bits must still
    end in a sound CRC-10 (every future level code version keeps it
    last; `endsWithCrc`), else it is a typo ('check').
  - **No new telemetry:** sharing a level isn't tracked (the challenge's
    `share` event is unchanged), so the Privacy page is unchanged.
  - `copyText` and `codeField` moved from `ui/screens.js` to
    `ui/share.js` so the editor shares them.

- Level editor details (L2, PR 72, 2026-11-30, Claude's choice (creative
  lead)): settled while building the editor (`core/editor.js`,
  `ui/editor.js`, `ui/levelStore.js`).
  - **The latest paint wins.** Painting never refuses: a creature or key
    put on a wall, void, lock or gate turns it into floor (the player on
    the exit too); a wall, void, lock or gate painted under a creature or
    key clears them; the exit clears the player. So painting can't
    create a footing lint problem, only the "one player / an exit / a
    gate's plate" ones. One player: placing it moves it.
  - **Tap again:** a plate or gate cycles its link (1-3, a-c) and new
    ones get the link last chosen (keys 1-3, a-c pick it too); a key,
    the player or an enemy of the same kind comes off. A drag paints
    each cell it crosses once and never cycles or takes off. Thicker /
    Thinner step the height by one, clamped to 1-3.
  - **History:** 50 undo steps; a drag is one step, a burst of title
    typing is one step, each Size / Charges / Spirit change is one.
    Every change but the title clears the proof (`line`).
  - **Resize** keeps the top-left cells; if the player is cut off it
    comes back bottom-centre (on floor), so a level never loses it.
  - **Saved levels autosave as you edit** (no Save button): the first
    edit of a new level takes a slot. An entry is `{ id, at, code }` when
    the level lints, else `{ id, at, draft }` (the level object: an
    unfinished level can't have a code but must not be lost). At 50 a
    new level isn't saved (the status line says so) until one is
    deleted (Menu > Levels, with a second tap to confirm). The editor
    opens the level from this session, else the newest saved one.
  - **Drafts draw on the game board as they are** (`previewBoard`: the
    level's own tiles and creatures, two players or a mite on a wall
    included), so a problem shows where it is; the lint says it in words
    under the board.
  - **Test play** is the floor screen with `params.level`: no run is
    started or touched, nothing saved, no relics, offers or scraps, and
    its telemetry is dropped (a test play isn't a game floor). The HUD
    reads "Test play"; win, loss, the pause menu and Back lead back to
    the editor with the level and its undo history as they were.
  - **Keys:** case-forgiving where it is free (`e`, `w`, `s`, `j`, `l`,
    `X` work without or with Shift; `c` stays gate c and `C`
    Creaseling); `=` and `_` for `+` and `-`; Ctrl/Cmd+Z, Ctrl+Y and
    Ctrl+Shift+Z undo and redo too. Prove & share (L3) isn't in the bar
    yet rather than shown disabled.

- Level model details (L1, PR 71, 2026-11-30, Claude's choice (creative
  lead)): settled while building `core/level.js`.
  - **Two more lint rules:** the player can't start on the exit, and a
    key must lie on footing (not on a wall, lock, gate or void). Both
    would make a level that can't be played as drawn.
  - **Levels carry `logic`:** the LOGIC_VERSION their line was proven
    under, so re-encoding an old level never claims a newer proof (L3
    re-proves from it). A code from a newer LOGIC_VERSION reads as
    'version' ("made by a newer Foldwork").
  - **Lower layers are always plain floor** (as designed), so 3 templates
    (`f5-sink`, `f5-crossfire`, `f6-keyhole`: void on void, walls on
    walls) aren't levels. Fine: Puzzle of the Day plays templates
    directly, not as levels.
  - **The cap's code is 261 characters**, not the ~200 the D0 estimate
    said (11 bits per special cell, 10 per fold). Kept: only a level at
    every cap reaches it, and typical ones are 20-60.
  - **Shared code helpers** (alphabet, grouping, forgiving read, CRC-10)
    moved to `core/codeBits.js`; save codes are unchanged bit for bit.

- Level editor design (D0, PR 70, 2026-11-30, Claude's choice (creative
  lead)): the 2.0 design, written up in docs/08-roadmap.md "2.0 design
  (D0)". The choices:
  - **Level model:** 4-7 by 4-7 cells, each a height 1-3, a top tile, an
    optional key and creature; charges 0-9 and an optional spirit; no
    Great Crane and no relics (the boss is arena-only; relics are run
    content). A short title from a fixed character set, so links never
    carry arbitrary text.
  - **Codes store the proof line**: a level opens by replaying it
    (instant on a phone) instead of re-solving; it is also the par and
    the hint source. Prefix `FL-`, the save codes' alphabet and CRC.
  - **Saved levels capped at 50** in `localStorage` (about 15 KB).
  - **Proofs run in the hint worker** with 40000 states / 40 turns
    (the floor proofs' caps); capped means not shareable.
  - **Stars:** cleared, folds ≤ par, turns ≤ par (both pars from the
    proof line). No "no damage" star: not every level has a clean line.
  - **Puzzle of the Day** reuses the 114 proven template variants with
    a date-picked spirit and a precomputed par table, so it needs no new
    authoring and no runtime solve.
  - **Campaign:** 12 hand-made levels in 2.0, chapters of 6, linear.
  - **Order:** L1 model and codes, L2 editor, L3 prove and share, L4
    Puzzle mode, L5 Puzzle of the Day and 2.0.0. New-to-play chunks bump
    the minor version until 2.0.0 (L2 1.5.0, L3 1.6.0, L4 1.7.0).
- Checked twists (E4, PR 68, 2026-11-30, Claude's choice (creative
  lead)): how Swarm and Foil are checked and applied.
  - **Proven up front, not at floor start.** A failed 3000-state search
    took up to ~3 s on a desktop (more on a phone), and many deep
    floors only prove with the proof caps. `tools/twist-table.js` solves
    every variant (114) with each twist and both (40000 states, 1 HP) and
    writes `core/twistTable.js`; the full suite re-proves every "on"
    entry; a fast test fails when a template changes without a re-run.
    Floor start is a table lookup, the same on every device.
  - The check uses the built floor without relics or spirit perks (they
    only add ways to win, as every floor proof assumes). Foil is never
    offered to the Crab.
  - **Swarm's Mite** stands on the first empty `?` anchor that keeps a
    clean win; a variant with none uses plain empty floor at least 4
    steps from the start (farthest first); up to 3 spots tried. Result:
    Swarm on for 113 of 114 variants, Foil for 102 (off on f4-lift,
    f5-sink, f7-pocket, f7-garden and the Crane arenas, whose stored
    lines lift flaps). Crane arenas are checked by replaying the stored
    line with the twist on.
  - **Both held:** both on where a spot works with Foil too; else the
    twist taken first stays on (if it can), the other is off.
  - The HUD tag says "Swarm off here" / "Foil off here" (with "New
    layout" when both apply) until the first action; the tray marks the
    twist "off this floor". Refused lifts say "Foil: folded flaps can't
    be lifted back".
  - Floor loadouts carry `checked { swarm, foil, off }` (optional, no dv
    bump, as `twists`); `tools/replay-check.js` applies it. No existing
    rule changed: `noLifts` defaults off, no LOGIC_VERSION bump. Adding
    two twists reshuffles twist offers for loops not yet begun.
  - New twists to play: version 1.4.0.
- Endless records (E3, PR 67, 2026-11-29, Claude's choice (creative
  lead)): how an endless end counts in Stats & History.
  - Not a run, win or loss (the Crane win already counted), but its
    floors, fold kills and Cranes since the win join the totals (Great
    Crane beaten counts every Crane), and "Endless runs" counts them.
  - **Deepest** compares loop, then floor; a loss counts the floor it
    was lost on, End here the last loop's floor 9. Kept overall (with
    spirit, twists held and date) and per spirit (By spirit row).
  - Endless ends go in Recent runs (outcome `endless`). Abandoning an
    endless run still records nothing.
  - `run.end` dv 2 adds `endless` (null or `{ loop, floor, twists }`);
    the Privacy page says how far each run got is sent. `session.start`'s
    meta summary is unchanged.
  - A records feature counts as new to play: version 1.3.0.
- Endless twists build (E2, PR 66, 2026-11-29, Claude's choice
  (creative lead)): what the E0 spec left open.
  - **Taking a twist is how a loop begins** while any are left (no
    skipping; End here is the way out). Choices are TWIST_DEFS shuffled
    by `twists-<L>`, minus those held.
  - **Sharp Teeth** adds 1 to every enemy hit on the player: bumps,
    shots and the Crane's swat (not falls, spikes or Soft Landing
    catches). The four Crane arenas' stored lines still win at 1 HP
    with it (tested).
  - **Quiet Spirits** removes the Hint button and its H key (rule field
    `noHints`, UI only). Lean Offers applies after relics (Origami Luck's
    4 becomes 3).
  - Twist scraps are tracked as `run.endless.twistFloors` (floors
    cleared times twists held then), saved in the code (v7, capped at
    1023) rather than derived. Telemetry: `twist.pick`, and
    `loadout.twists` on floor events (optional field, like `spirit`
    once was: no dv bump).
- Endless build details (E1, PR 65, 2026-11-29, Claude's choice
  (creative lead)): what the E0 spec left open.
  - **A loop screen before every loop**, loop 2 included (Begin loop L,
    End here, Menu; the run is saved there and Continue returns to it).
    It is where E2's twist pick goes. **End here only from loop 3**: at
    loop 2 nothing has been earned since the win.
  - **No relic offer after an endless Crane** (as in loop 1: nothing
    after floor 9). Offers past loop 1 use `loop-<L>-offers-<k>`.
  - **Abandoning an endless run earns nothing** (as any abandon). E1
    records no stats for an endless end (the win was already counted);
    E3 adds the endless records. `run.end` reports `outcome: 'endless'`
    with no new fields until E3's dv bump; Keep folding sends
    `run.endless` under the won run's id.
  - **A window that runs dry allows a repeat** rather than failing
    (possible only for floor 8 deep in a loop, when floors 1-7 took
    every F8 layout).
  - Save codes v6 store the loop, the gate, and the win's cleared and
    fold kills; the run's total cleared is derived.
- Post-1.0 direction (direction round, PR 64, 2026-11-29, Claude's
  choice (creative lead)): what comes after 1.0.0, and in what order.
  Options were endless first (1.x backlog), the 2.0 editor first, or
  materials and acts first. Chosen order: **1.1 endless** (E1-E4: it
  reuses the 36 proven layouts and was the next promised drop), then
  **solver speed** (H1: `reachField` and the key proofs, PR 58 audit,
  since the editor runs the solver on phones), then **2.0 level editor
  and Puzzle mode** (its own design round D0), then 2.x tiles (ink,
  mirror), relics and enemies, then materials and acts, then fold verbs.
  Ink and mirror tiles move after the editor because each new tile needs
  new templates, and the editor makes those cheaper to author and prove.
  A second boss and leaderboards are parked. 9c's balance pass is done
  whenever playtest data arrives, in any slot. docs/08-roadmap.md "After
  1.0: the plan".
- Endless design (E0, PR 64, 2026-11-29, Claude's choice (creative
  lead)): the twist list and the curve past the Crane (pick 1 of 3
  twists at each loop and floors from the whole pool were settled in
  "Content push"). Rule: no floor may become unwinnable, so pressure goes
  on HP economy, offers, information and enemy hits, never on charges
  or layouts (every template is proven at 1 HP with no damage). Chosen:
  - **Entering:** the Crane win is banked as today; the win summary
    offers Keep folding, which reopens the run as loop 2. Daily runs end
    at the Crane; normal and challenge runs may continue.
  - **Curve:** floor k of loop L draws from floors k..min(8, k + L - 1),
    no template twice in a loop, floor 8 always F8, the Crane arena never
    the last loop's; picks from the seed (`loop-<L>`) for the whole loop.
    Loop 1 is unchanged. Enemy HP, charges and the boss unchanged.
  - **Twists** (burdens, +2 scraps per floor per twist held; picked at
    each loop, offered from `twists-<L>`, with End here on the same
    screen): Brittle Paper (no clean-floor heal), No Rest, Glass Heart
    (max HP -1), Lean Offers (one fewer relic), Sharp Teeth (enemy hits
    +1), Quiet Spirits (no Hint button); later, solver-checked per floor:
    Swarm (+1 Scrap Mite) and Foil (no lifting; not for the Crab).
  - **Ending:** a loss or End here records an endless result (not a
    second win, not a loss); Stats adds the deepest loop and floor;
    `run.end` gains `endless` (dv bump, Privacy page).
  - **Considered, dropped:** fewer fold charges or more enemy HP per
    loop (would break proven lessons); a generated-floor endless (no
    generator yet; Stage 3 may feed it later); endless for daily runs
    (would split the day's single comparable result).
  Spec: docs/08-roadmap.md "Endless mode (1.1)".
- 2.0 headline (PR 64, 2026-11-29, Claude's choice (creative lead)):
  **level editor and Puzzle mode**, as the roadmap recommended. It turns
  the solver, replays and text codes into a feature and makes content the
  game doesn't have to author; materials and acts change every rule and
  would need new proofs for all 36 layouts first.
- Editor levels in the template pool (PR 64, 2026-11-29, Claude's
  choice (creative lead)): **kept to Puzzle mode and level links.** The
  roguelike pool only grows through templates added in a PR with the
  usual proofs (`needs`, fair openings, tip lines), which may start from
  a good editor level. There is no server to review or collect levels,
  and the pool's proofs are stricter than the editor's "solver says
  winnable".
- Backend for leaderboards (PR 64, 2026-11-29, Claude's choice (creative
  lead)): **none planned; Stage 5 is parked.** A backend means accounts,
  moderation and running costs for a single-player game with no player
  base asking for it. The "no leaderboards" line in docs/01 stays, and
  telemetry stays on the Sheets collector. Revisit if that changes.
- LOGIC_VERSION policy (PR 64, 2026-11-29, Claude's choice (creative
  lead)): for shared levels (2.0), **re-prove on load** rather than keep
  old rule versions runnable. A level code carries the `LOGIC_VERSION` it
  was made under; under a newer one the game runs the solver on it: still
  winnable, it plays (par from the new proof); not, it shows "made for
  an older version" and doesn't open. Saves and challenge links keep
  today's behaviour. Keeping old rules runnable would freeze every rule
  module.
- Storage for levels and replays (PR 64, 2026-11-29, Claude's choice
  (creative lead)): **stay on `localStorage` for 2.0.** Levels are short
  text codes (like save codes), with a cap on saved levels set in D0;
  IndexedDB only if a measured budget says so. No replays are stored
  beyond today's (leaderboards are parked).
- 1.0 checklist (9k, PR 63, 2026-11-29, Claude's choice (creative
  lead)): roadmap Stage 0 item 5 asked for telemetry consent, feedback
  live, minimum templates, device sign-off and a 9c balance pass. Chosen:
  the launch bar is what a container can check (tests and floor proofs,
  content minimum of 4 templates per floor plus the Crane arenas, offline
  check, storage blocked, no external assets, input parity, the layout
  and contrast audits, perf audit without errors, consent decided,
  feedback live, version). Device sign-off, the Apps Script redeploy,
  playtests and 9c wait on the user and don't hold 1.0 ("Release
  order"): 9c's balance becomes a 1.x release once there is data. One
  gap found and fixed (pause menu clipped on a 320x568 phone; now
  scrolls), none blocking, so 1.0.0 launched. List: docs/08-roadmap.md
  "1.0 checklist".
- Telemetry consent at launch (9k, PR 63, 2026-11-29, Claude's choice
  (creative lead)): options were keep on by default, a first-run prompt,
  or opt-in for some regions. Chosen: **keep on by default**, with the
  "Share play data" switch (Settings › Data) and the Privacy page. The
  data is anonymous play events (random ids in the browser only, no
  accounts, names, emails or IP-derived data); a region check would need
  a lookup the game doesn't make, and a prompt on first launch gets in
  the way of a game that starts in one tap. The 1.0.0 What's New entry
  tells players where the switch is. Revisit if telemetry moves off
  Sheets to a database, or with leaderboards (roadmap Stage 5).
- Versions after 1.0 (9k, PR 63, 2026-11-29, Claude's choice (creative
  lead)): still one changelog entry per merged PR. `1.<m>.<p>`: a PR that
  adds something new to play (a mode, spirit, relic, enemy, floors, a
  feature) bumps m and resets p (1.1.0); any other PR (fixes, balance,
  polish, docs) bumps p (1.0.1). 2.0.0 is the roadmap's 2.0 headline.
  Header of `src/core/changelog.js`.
- Heron rework (S2, PR 62, 2026-11-29, Claude's choice (creative lead)):
  the planned Heron (Pocket Fold from the start, 2 HP) fails the "New
  spirits" proof rule. With `pocket: true`, 9 of 32 lessons broke outright
  (key on f3-brute, f3-vault, f6-drop, f6-keyhole; plate on f2-raft,
  f4-pen; pin on f5-crossfire, f5-sink, f6-gauntlet), mostly with a single
  one-lane fold, and 11 more ran past the proof caps. Restricted forms
  were tried with the real proofs: one fold per floor through your own
  row or column broke 7; through a lane you're not in, once per floor,
  broke 4; unlimited, 13. A one-lane fold lifts a strip over a lock or a
  wall, which is what the lessons' thick stacks are built against, so
  every form needs floor retrofits that change the game for everyone.
  Options: retrofit 4-9 floors; prove nothing for the Heron (lessons
  skippable all run long); or a different perk. Chosen: **a different
  perk: an enemy your fold pins takes 1 damage** (rules.pinDamage, as
  Sharp Edge, which it covers), **3 HP** (a common relic's power, so no
  HP discount), cost 80 and glyph ∥ kept. It still changes how you fold
  (you aim folds at enemies) and adds no fold power, so all 32 lessons
  hold (~1 s of proofs) and the boss arenas' stored lines still win.
  Pocket Fold stays a rare relic, unproven like other relic combos.
- New spirits (S0, PR 61, 2026-11-29, Claude's choice (creative lead)):
  the two spirits after Fox, Frog and Turtle. Spirits are variety, not
  power, and each should change how you fold. Concepts drafted:
  **Crab** (3 HP): lifting a flap back along its crease is instant
  (enemies don't get a turn), so a fold can be a short-lived cover (pin,
  bridge or shield, then snap it off before they move). **Heron** (2 HP): Pocket Fold's one-lane folds from
  the start (covers Pocket Fold; a rare relic, so the low HP). **Rabbit**
  (3 HP): the first step on each floor takes no turn. **Koi** (3 HP): see
  enemies' next moves while previewing a fold. Chosen: **Crab (S1, cost
  60) and Heron (S2, cost 80).** (Settled in PR 62: the Heron's Pocket
  Fold perk broke lessons and became pin damage; see "Heron rework".) Rabbit is Echo Fold for steps and
  changes no fold; Koi is Scout's Eye, information only. Both stay ideas
  for later. Proof rule: every floor's `needs` must still hold with the
  spirit's own rules on (diagonals only for a spirit that has them).
  Relic combos are not proven, as Echo Fold never was: the Crab with
  Diagonal Crease can skip f5-sink's pin. The Crab's first draft made
  lifts free of charge; that is extra fold budget, and it broke or
  capped 13 of 32 lessons (f5-crossfire's pin for real), with ~11 min of
  proofs, so lifts kept their cost and became instant instead (all 32
  hold, 3 s). A lift is no new fold kind, so the Hint search needs
  nothing new.
- Creative lead (2026-11-29, user's choice): the user is stepping back
  and gives Claude creative freedom over Foldwork's direction and scope,
  including decisions the docs had left to the user. Claude decides, logs
  each here as "Claude's choice (creative lead)", and keeps replies to the
  user short and plain. Autonomous mode (up to 3 PRs per conversation,
  self-merged on green) is unchanged. See CLAUDE.md.
- Release order (PR 60, 2026-11-29, Claude's choice (creative lead)):
  where 9k (1.0) falls relative to the content push. Options: 1.0 first,
  between the drops, or after both. Chosen: **S0-S2 (two new spirits),
  then 9k and 1.0.0, then E0-E2 (endless) as 1.x.** The spirits are small
  and contained (each one re-proves every floor) and give 1.0 more
  variety; endless is the larger system, and the roadmap notes it is
  better after a floor generator, so it waits for a direction round after
  1.0. User-only checks (device checks, telemetry setup, playtests) go on
  the 1.0 checklist as waiting items and don't hold the launch.
- Great Crane vs diagonal folds (9h4 follow-up, PR 58, 2026-11-29,
  Claude's choice in autonomous mode): the Frog beat f9-crane in 3 turns
  (`fd3b fv1b fv1b`). Options were leave it, reshape the arenas, or a new
  rule (diagonal creases don't drop voids on bosses). Chosen: Crane rules
  unchanged; the four arenas were reshaped so that, with diagonal creases,
  no clean win exists in 5 turns (f9-rift: 4) and, with straight folds
  only, none in 6. Any void on a row, column or diagonal through where the
  Crane stands or flees gives a one-fold drop, so the arenas hold fewer
  voids: f9-crane keeps 4 edge voids and starts behind a wall (now also a
  fair opening), f9-roost's voids move to the far edge, f9-screen's Crane
  starts on the top edge, and f9-rift's middle-column voids move to rows
  1-2 and 5-6. f9-rift is held to 4 because every diagonal crosses its
  middle column: no layout searched had both a 5-turn bound and a stored
  line. Guarded in tests/floors.test.js by an exact pruned search
  (`quickBossWin`, ~8 s; `DIAGONAL_TURNS`).
- Great Crane arenas (9h4, 2026-11-29, Claude's choices in autonomous
  mode, following "Content push"): three new floor-9 arenas, same rules,
  floor/void/wall pieces only, 7 charges each (as f9-crane), one variant
  each with a stored line found by a beam search; an exact search finds no
  clean win in 6 turns on any of them (f9-crane's shortest is 7). Unlike
  f9-crane, each has a fair opening (no hit in 3 move/wait turns), so they
  go in `FAIR_OPENINGS`.
  - **`f9-rift`:** the voids run down the middle seam, none on the Crane's
    lines. Spoil its first crease (it would fold the far edge away) by
    folding the seam over, bump it from below so it flies to the far
    corner, and fold the seam onto it (8 turns, 4 folds).
  - **`f9-screen`:** a wall row with one gap splits the hall, so the walls
    decide where it flies. Ride the near rows up over the screen (the paper
    pins it), lift the flap back, bump it from above: it flies round into
    the pocket under a void; fold that row down on it (9 turns, 5 folds).
  - **`f9-roost`:** it starts in a walled pen, corner voids. Let its first
    crease carry you over the wall, fold the far edge in so it can't perch
    there, bump it, and fold the voids its crease carried onto it (7 turns,
    4 folds).
  - **Pick weight:** all four arenas weight 1 (about 25% each). Floor 9's
    pick is its own RNG fork, so floors 1-8 of every seed are unchanged;
    a given seed's boss arena may change, and a save made mid-boss on a
    seed that now rolls another arena restarts the boss floor
    (`resumeFloor` template check).
  - **Considered, dropped:** a thick post at the centre (no crease can
    cross it, but that leaves the Crane only empty edge strips: it never
    threatens); a void moat (folds of the moat reach it from turn 1, a 4
    turn kill); voids on its row or column (3-turn kills).
  - **Found, not changed:** with diagonal creases (the Frog) every arena
    has a quick line: f9-crane in 3 turns (`fd3b fv1b fv1b`), roost 3,
    rift 4, screen 5 (beam search). The new arenas are no easier than the
    old one for her; whether the Crane should answer diagonals is a
    balance question (OPEN-QUESTIONS "Great Crane vs diagonal folds").
- Template depth, F8 (9h4, 2026-11-29, Claude's choices in autonomous
  mode, following "Content push" below). Two layouts from existing pieces;
  both existing F8 layouts have you hold the plate yourself, so both new
  ones make an enemy do it, each a different way:
  - **`f8-twofold`** (one fold, two jobs): the key is a Lockjaw's, on the
    void's far edge (f6-drop), and the plate is in the Creaseling's pen
    (f4-pen). Standing on the plate's side of the bottom row, folding the
    void row up drops the Lockjaw and slides the Creaseling onto the plate
    in the same move; from further over it doesn't slide (test). Two
    charges, as the other F8s: the spare can mend a fold from the wrong
    column. A Mite waits on the far bank (two anchors). The top three rows
    are all thick, so no crease, diagonals included, can move the pen, the
    plate, the lock or the exit; no stack search was needed.
  - **`f8-paperweight`** (the Brute holds the plate): the plate is on the
    Card Brute's path along the top row, three tiles from the gate, so you
    can't hold it and get through. It sets off once the void is bridged,
    so the lesson is timing: bridge late and land by the gate (bottom row
    up, then ride the doubled row to the top of the far bank), step into
    the gate while it's on the plate. The one-fold bridge lands you too
    far off and loses at 1 HP (test). Thick card: the exit row (where the
    Brute starts) and the wall under it, leaving only the gap at the gate.
  - **Tried and dropped:** a Brute dropped through a hole on your side
    (`f8-sinkhole`): the Brute never mattered and the lock was reachable
    round the exit; a Brute stranded on the plate (no map symbol puts a
    creature on a plate, and the rule is that no new symbols are added);
    a Mite on `f8-paperweight`'s far bank (the bridge always pinned it, and
    it doubled the proof time); a Wasp on `f8-twofold`'s far bank (its
    column reaches your start corner in 3 moves, failing the fair opening);
    one charge on `f8-twofold` (works, but the F8s keep 2).
  - **What's proven:** as 9h1 (every variant, `needs` with diagonals, a
    1 HP line, fair openings, the tip's line, plus one test each for what
    the tip claims).
- Template depth, F3 to F5 (9h3, 2026-11-28, Claude's choices in
  autonomous mode, following "Content push" below). Five layouts from
  existing pieces, each a lesson its floor's others don't give:
  - **F3:** `f3-locks` (two locks, one key each: the key on your side opens
    the room, the key inside opens the exit). The Card Brute waits where
    the bridge lands; at 1 HP you land away from it. Either key alone
    can't win (test).
  - **F4:** `f4-pen` (the plate is in the Creaseling's pen, out of reach:
    any level fold made from the gate's column slides it onto the plate,
    and penned, it holds the gate for good) and `f4-lift` (the only fold
    that brings the key lays a flap over the plate; lift the flap back to
    clear it). `f4-lift` uses a Mite, not a Creaseling: a Creaseling
    rides over with the key and its slide puts it beside you on that small
    near side, so no clean line existed. F4 keeps its Creaseling lesson in
    `f4-pen`, `f4-relay` and `f4-gatehouse`.
  - **F5** (`needs: pin`): `f5-sink` (a Wasp holds the only gap; fold the
    edge column so its void drops the Wasp, lift the flap back to close
    the hole, then bridge: 3 charges) and `f5-crossfire` (two Wasps watch
    the far row from both ends; the deep ride pins both). The Card Brute
    can't carry a `pin` lesson: it is slow enough to beat by bumping at
    1 HP, so "you must drop it" can't be proven; and Mites leave any gap
    they start in.
  - **New hint** `lift-flap` (on start, on `f4-lift` and `f5-sink`): the
    only lift hint was the Crane's.
  - **Thick card by search:** the diagonal bypasses were closed with the
    fewest extra sheets a search over stack heights found (a doubled tile
    below the gate on `f4-pen`, doubled edge tiles on `f5-sink`, a doubled
    void in the corner of `f5-crossfire`), each kept only if the tip's
    line still wins at 1 HP.
  - **What's proven:** as 9h1 (every variant, `needs` with diagonals, a
    1 HP line, fair openings, the tip's line). Stats shows "Layouts
    found: n / 31".
- Template depth, F1 and F2 (9h2, 2026-11-28, Claude's choices in
  autonomous mode, following "Content push" below). Five gentle layouts,
  one mechanic each, from existing pieces:
  - **F1** (folding and bridging): `f1-river` (the void is a column, so
    the crease runs sideways; you ride across), `f1-ferry` (tiles ride
    the paper: fold the exit down to you over a two-row void) and
    `f1-squash` (the crossing fold lands on the Mite's row and pins it).
    `f1-squash`'s exit is thick card so the ferry fold can't shortcut the
    lesson; it lists the `thick-stack` hint for that, after `fold-drag`.
  - **F2** (plates): `f2-raft` (a plate rides a fold to its gate, still
    pressed under you) and `f2-marks` (two plates, two gates: the marks
    say which plate opens which).
  - **Mites, not Wasps**, in all five: the Wasp's other disarms (a screen,
    folding it out of line) needed fiddly boards and couldn't pass a fair
    opening on 5x5 (its lines cross the void), so the Wasp stays in
    `f2-wasp`, now 1 of 4 F2 layouts. Weights stay 1.
  - **Hints:** every F1 layout lists `fold-drag` first (shown once per
    player, at the start of whichever floor 1 comes up), then the bridge,
    pin, bump and undo hints it can trigger. The lessons that can't be a
    `needs` (riding, the exit or plate riding along, the pin) are in
    `TIP_LINES` and a ride test.
  - **What's proven:** as 9h1 (every variant, `needs` with diagonals, a
    1 HP line, fair openings, the tip's line). Stats shows "Layouts
    found: n / 26".
- Template depth, F6 and F7 (9h1, 2026-11-28, Claude's choices in
  autonomous mode, following "Content push" below). Five layouts, each a
  lesson the floor's other templates don't give, from existing pieces:
  - **F6:** `f6-keyhole` (fold the lock onto a walled-in Lockjaw: its
    key opens the lock as they meet; the other use docs/03 gives a
    Lockjaw) and `f6-gauntlet` (pin the Lockjaw in a wall's only gap and
    walk over it; `needs: pin`, so a bite is the only other way).
  - **F7:** `f7-garden` (a Bloom's Mite holds the plate: fold its garden
    over, let a Mite step on the plate, lift the flap back and it stays
    there, stranded), `f7-sink` (drop the Bloom through a void before
    crossing) and `f7-orchard` (two Blooms sprout together on turn 3:
    pin both with the crossing fold before then).
  - **What's proven:** every variant solvable, a 1 HP line, `needs` with
    diagonals, a fair opening (all five are in `FAIR_OPENINGS`), and each
    tip's own line replayed at 1 HP with the events it promises. The
    Bloom lessons themselves aren't `needs`: a Bloom that can reach you
    can always be outrun or bumped, so "you must pin/drop it" can't be
    proven; the tips and the tip-line tests carry them (as `f7-pocket`
    does). `f7-orchard` claims only `fold`: its plate falls to a diagonal
    swing of the thick corner, as `f7-pocket`'s does.
  - **Layouts found for pre-9g players:** the "every layout counts as
    found" rule (below) now uses the 16 layouts 9g shipped
    (`LAYOUTS_9G`), so a pre-9g player who updates now still gets the
    tag on the five new ones. Stats shows "Layouts found: n / 21".
- Frog-proof floors (9g, 2026-11-28, Claude's choices in autonomous
  mode, following "Content push" below):
  - **Diagonal proofs** run on a relaxed floor first (no enemies; gates
    open while any plate is left; locks open while any key is left),
    since the full diagonal search ran past the caps on 7 templates.
    It only ever gives the player more, so it can prove a lesson but
    never wrongly pass one; the full floor is searched when it can't.
    `pin` checks always use the full floor.
  - **Retrofits:** every template that lost a lesson with diagonals was
    fixed, not only the three named ones: `f3-vault`, `f3-brute`,
    `f3-ferry` (thick exit row; ferry's lock too), `f5-sweep`, `f5-press`
    (far row thick but the exit column; press also gets thick pillars).
    **`f4-gatehouse` keeps its layout:** it was flagged for a turn count
    (Frog 11 turns vs 18-20), but its Frog line still takes the key,
    opens the lock, then holds the plate; a diagonal just fetches the key
    in one fold. Using diagonals well is the Frog's perk, so a Frog line
    that is shorter but keeps every lesson is fine; only a skipped
    lesson counts as a shortcut.
  - **Fair opening, measured:** no enemy can hit the player in the first
    3 turns of any move/wait line (falls into a void aside), on every
    variant. The logged losses couldn't be fetched (no read key in the
    session), so each floor was read from its layout and the turn
    engine; see PROGRESS-LOG PR 53 for what each change answers.
- Layouts found: existing players (9g, 2026-11-28, Claude's choice): a
  meta from before 9g has no record of the layouts seen. If it has a
  banked run, every layout in that build counts as found (9h1: the 16
  that 9g shipped, a frozen list), so the "New
  layout" tag marks content added from then on (9h) rather than floors
  already played; a new player starts at 0. The tag sits on the HUD's
  message line ("✦ New layout") until the floor's first action, so it
  never crowds the meters on a phone. Dev runs don't save it.
- Send Feedback / Report a Bug (9j, 2026-10-18, user's choices of the
  recommended options; was Open since P3 "About", deferred to the
  telemetry setup). Built on the same collector and offline queue, sent
  with "Share play data" off too (settled 2026-10-16, entry below):
  - **Where:** a "Send feedback" row in Settings › About (title and
    in-run Settings) and a "Send feedback" entry in the pause menu. Not a
    title row.
  - **Form:** a kind (Bug, Idea, Something else) and one message box,
    up to 1,000 characters. Attached on its own: game version, screen
    size and input type, and from a floor its floor, layout and spirit.
  - **No contact field:** anonymous, no reply; the note asks for no
    personal details and email addresses are removed before sending.
  - **Install id:** only while "Share play data" is on (so a bug matches
    the floor's events); off, none.
  - **After Send:** the form becomes "Thanks! Your note is on its way."
    (offline: "... it will send by itself next time you're online.") and
    one Back button.
  - **Privacy page:** an in-game screen from Settings › Data (a sheet in
    a run), like How to Play; not a separate HTML page.
  - **Sheet:** feedback rows also copied to a readable `feedback` tab;
    and, in the same paste, the `READ_KEY`-protected read (from the
    2026-10-16 review's owner step) so sessions can fetch events.
- Content push (2026-10-18, user's choices after a telemetry review;
  plan in docs/PROGRESS.md "Content push"). Why: a player beat the Great
  Crane and wants more variety. The Sheet (Oct 15-18, 1,237 events)
  showed her install playing 15 runs / 111 floors on a phone in
  portrait, with one `f2-plate` variant 11 times, the only F7 template
  every run, and the Crane (one arena) 11 times; she picked the Frog in
  11 of 15 runs. Her losses: the Crane 4 times (all falls), `f6-twin`
  3, and quick deaths as the 2-HP Frog on `f3-vault` (turn 3, three
  times) and `f4-relay` (turn 4, twice). Also seen, not acted on yet:
  no one has ever picked Compass (Spring Crease and Soft Landing rarely);
  she set music to 0; she never played the Daily; hints on 12 of 111
  floors. Decided:
  - **Headline: template depth**, 4 per floor on F1-8 (32 total, 17
    new), F7 first. Built from **existing pieces only** (no tile or rule
    changes, so saves, replays and challenge links stay valid).
  - **Diagonal shortcuts** (was Open, Phase 9 balance): **prove with
    diagonals too.** A template's `needs` must hold with diagonal creases
    allowed, since the Frog is her main spirit. The three shortcut
    floors (`f5-press`, `f3-ferry`, `f4-gatehouse`) are **retrofitted**
    (thick card, moved walls) and re-proven, not retired.
  - **Fair openings:** replay her losses on `f3-vault`, `f4-relay` and
    `f6-twin`; no hit before the player's first real choice. Difficulty
    otherwise stays.
  - **Crane:** 2-3 new arenas, same rules, each with a stored line.
    A second boss is not planned.
  - **Seeing new content:** a "New layout" tag on a template's first
    sight, and "Layouts found: n / total" in Stats & History (both
    recommended by Claude, the user agreed).
  - **After the layouts: two new spirits**, then **endless with
    twists** (beat the Crane, keep going; at each loop pick 1 of 3
    run-wide twists on the offer screen; floors from the whole pool,
    harder each loop; deepest reached in Stats). Spirits: Claude drafts
    3-4 fresh concepts (Rabbit/Koi not assumed; Koi overlaps Scout's
    Eye) and the user picks two. Twists and the curve get their own
    design round.
  - **Cadence:** small drops, one PR each, something playable in each.
  - **Send Feedback first** (9j stays Next up). The player is not
    involved in design or testing ("surprise her"); she finds new
    content in the game.
- Offline: does feedback follow "Share play data"? (2026-10-16, user's
  choice, in a cross-project data review): **no, feedback can always be
  sent.** The player writes it on purpose each time; the switch covers
  only automatic play data. Same review, also the user's choices:
  `session.start` stops sending `device.ua` and `device.tzOffset` (no
  analysis uses them; only collect what's useful), and Foldwork gets its
  own privacy page, linked from Settings (one page per project, like
  Animal Mail Route's).
- Offline: queue size (9i, roadmap's proposed default, user's
  instruction to take it): measured with `tools/queue-size.js` (a full
  run about 65 events / 30 KB), sized for about a week of daily play at
  3 runs a day (about 1,400 events / 640 KB) with headroom: `maxQueue`
  2,000 events and `maxBytes` 1 MB. Over a cap, low-value events go
  first by the data-driven `TRIM_TIERS` (`session.hide`, `screen.view`,
  `hint.dismiss` first; `floor.end` and `run.end` last; `feedback` never).
  Also chosen in 9i without a roadmap question: no service worker on
  localhost unless `?sw=1`; a waiting update is taken at the next launch
  (one reload while the title is the first screen), not mid-session;
  failed sends back off 15 s doubling to 10 min, reset by `online`.
- Great Crane stacking (9d, playtest; user's choice of the recommended
  pair): letting its folds land piled the arena up to the stack limit (3),
  after which most of the player's folds overflowed (about half refused
  after its first fold, 60% after its fourth; a damaging fold existed in
  ~2% of positions). Options weighed: raise the arena's stack limit, its
  strips vanish instead of stacking, free Pocket Fold, covering it hurts,
  it lifts its own oldest flap, slower folds, a guaranteed Thick Paper.
  Chosen:
  - **Lift tags:** lifting a flap (playtest round 2) already undoes its
    folds; now each of its creases still down is drawn with a **↺** tag
    (core/boss.js bossFlaps: hinges on the board that aren't the player's
    folds in effect), with a hint after its first fold (`crane-lift`).
    Lifting costs a charge as usual.
  - **Fresh sheet** (def `boss.sheet`): a void drop that takes it into a
    new phase lays the arena flat (the floor as it began, `state.sheet`)
    once that fold has landed. Every creature, pinned ones too, stands on
    its own cell, or the nearest free footing when that is a void or
    taken (player first). Crease Traps are cleared. Then it flees and
    calls its phase-entry Mite (`sheet` event, hint `crane-sheet`).
  - Stack limit stays 3; charges stay 7. New stored line (solver, ~100 s):
    4 folds, 7 turns, no hit taken.
- Telemetry consent for playtests (9b, user's choice): **on by default**,
  with the "Share play data" switch (Settings > Data) and a short note
  under it saying what is sent. Off deletes unsent events. Collection goes
  to the Google Sheets collector (docs/07). Launch consent stays open.
- Telemetry start (settled in 9b, PR 42): the plan was to keep collection
  off (`TELEMETRY.collect: false`) until the first playtests had been
  watched, then deploy the Sheets collector and switch it on (docs/07).
  Done: the collector is live and `collect` is true.
- Version and What's new (8f, user's choices; after launch see "Versions
  after 1.0"). **Version:**
  `0.<phase>.<n>`: the build-plan phase in progress and that phase's
  nth release (one per merged PR); 1.0.0 is the launch. The newest
  `core/changelog.js` entry is the version, so every PR adds an entry.
  History was backfilled from PR 1 (0.0.1) to PR 38 (0.8.5); playtest
  round 1 counts under Phase 6, when it happened. **Page:** tap the
  version in Settings > About (title or pause menu). **Unseen update:**
  a What's New title row (note: the newest version and title) shows
  until the page is opened, instead of a dot (a word and a row, not only
  a mark). New players start with everything seen. **Music:** the loop
  was playing but inaudible on phone speakers (pads at 130-330 Hz, about
  -37 dBFS there); the pads moved up an octave (plucks keep their
  pitch) and gains doubled, about +11 dB on a phone-speaker band; still under
  the effects.
- Visual polish (8d, user's choices). **Grain:** faint, about 3%
  contrast with a few paper fibres, on tile faces and the board sheet;
  each palette scales it (`grain`: High Contrast 0.5, Kraft 1.2). **Shadows:**
  soft: a short blurred shadow under the board, a thin contact shadow
  under each raised layer, a stack's shadow on the paper beside it
  (longer when taller) and a soft shadow under a folding sheet that
  widens as it flies. **Screen shake** (decided in 8c): on, subtle,
  a Settings > Display row; never under reduced motion.
- Playtest round 2 (8c, user's choices). **Refolding a crease:** folding
  the same line back from the other side lifts the flap back (docs/02
  "Lifting a flap") instead of folding the whole side, so the paper
  underneath, and a player pinned there, stays put. Costs a charge and a
  turn like any fold. **Wasp sight:** a player on a taller stack is in
  sight; only taller stacks in between block (f2-wasp loses the anchor
  beside the way up; f8-crossing gets a thick block beside the Wasp).
  **Scope:** 8c fixes these and the HUD clipping; visual polish moves to
  8d (screen shake: on, subtle, never under reduced motion, a Settings
  toggle; on player hurt, boss swat and void drops), the alignment audit
  to 8e.
- Ambient loop (8b, user's choices). **Where:** from the first tap on,
  on the title and every screen, one continuous loop. **Boss floor:** a
  darker variant (lower, a dark pentatonic, a little quicker), back to
  calm after. **Menus over a floor:** the loop ducks (about half) and
  comes back on resume.
- Phase 8 plan and audio (8a, user's choices). **Chunks:** 8a audio
  engine, sound effects and Settings > Audio; 8b the generative ambient
  loop; 8c visual polish (paper grain, shadows, fold polish, screen
  shake); 8d the alignment audit and the accessibility checklist.
  **Sounds:** the full docs/04 list (fold swish/crinkle, bump, pin,
  door, key, fall, relic chosen, boss telegraph, victory, defeat) plus a
  soft button tap; also unfold, hit, block, an enemy tear and a gate
  latch so each of those events has its own cue. Moves and waits stay
  silent. **Settings > Audio:** Master volume, Music, Effects as
  5-step rows (Off, 25, 50, 75, 100%), then Mute (On/Off). Defaults:
  master 75%, music 50%, effects 75%, mute off. **Default:** audio on;
  it starts after the first tap or key press (browser autoplay rules).
- Stats & History and Reset progress (7e, user's choices). **Stats:**
  totals (runs, won with a percentage, torn, given up, floors cleared,
  fold kills, Great Crane wins, paper scraps earned), the best run (most
  floors cleared; the first to reach it), runs by spirit (runs, wins,
  best floors) and the last 20 runs. Given-up runs count (decided while
  building) so abandoning a bad run can't polish the win rate; dev runs
  never count. Stats start in 7e: older metas' earlier runs aren't in
  them, and the screen says how many. **Daily history:** every day
  played, newest first, with days played and the current and best
  streaks (consecutive UTC days with a scored run, any result; today
  unplayed doesn't break the streak yet). **Reset progress** (Settings >
  Data, title screen only; it asks first, naming what goes): paper
  scraps, unlocks, stats, daily history and the saved run. Settings,
  tutorial hints and the install id stay; a palette no longer owned
  shows the default.
- Daily seed (7d, user's choices). **Name and day:** the UTC date,
  `YYYY-MM-DD`, is both the day and the run's seed (docs/05), so the whole
  world shares one run and it rolls over at UTC midnight; the game shows
  it as "Daily · Oct 14" (English month names, the same on every
  device). **Attempts:** the first daily run started on a day is the
  scored one; its result is the day's (won, lost, or "given up" when
  another run is started over it, so restarting can't fish for a better
  start). Later daily runs that day are practice: the same run, no paper
  scraps. **Spirits and relics:** every spirit and every relic is open on
  daily runs, owned or not. The meta keeps one record per day played
  (`meta.daily`, for Stats in 7e). A daily run's save code (version 5)
  carries its day and practice flag; loaded on a device that already
  played that day, it becomes practice. Daily runs have no Challenge a
  friend link (the daily is everyone's run already); Retry this seed
  starts a practice daily.
- Unlocks shop (7b, user's choices). **Starter relics (12):** Extra
  Crease, Spring Crease, Paper Heart, Laminate, Mender, Master Key, Paper
  Cut, Wax Coat, Soft Landing, Folded Shield, and (when built, 7c) Sharp
  Edge, Compass. **Shop relics (12):** Diagonal Crease, Thick Paper,
  Recycled Crease, Heavy Stamp, Origami Luck, and (7c) Echo Fold, Crease
  Trap, Pocket Fold, Sticky Tape, Scout's Eye, Lucky Scrap, Rewind Charm.
  **Palettes:** Paper, Night Ink, High Contrast free; Kraft and Blueprint
  50 each. **Pools:** a run offers the relics the player owned when it
  started; challenge runs (and retries of one) offer every relic, so
  everyone on a seed draws from the same pool (7d's daily seed should do
  the same). Buying takes two presses; nothing is refunded. **Growth
  rules** (user's ask: many updates to come): new content is for sale
  unless marked `unlock: 'starter'`; never turn a starter into a shop
  item; ids are forever; the meta keeps what it doesn't know.
- Paper scraps (7a, user's choices): **earn** 5 per floor cleared, 2 per
  enemy killed by the player's own fold (dropped into a void or killed
  by the fold's effects; not the boss, not a bump, not the Crane's
  folds), 25 for beating the Great Crane. Lucky Scrap +50% (when that
  relic is built). A **lost run keeps everything** it earned; an
  abandoned run (a new run started over it) earns nothing (decided while
  building: it shows no summary). Dev-param runs show what they'd earn
  but never bank. **Costs** (7b): relics by rarity, common 40 /
  uncommon 70 / rare 120; palettes 50 each, High Contrast always free;
  **Frog 30 and Turtle 50** become shop unlocks (a saved run using one
  keeps working). A full win earns about 85; everything costs roughly
  10-12 full wins.
- Back to Projects (P3, user's choice): links to
  `https://avatar-coco-love.github.io/` (in `src/config.js`).
- Hint button (P2, decided while building): the step search tries a line
  that loses no HP first (solver `noDamage`, also the faster search),
  then any line, saying when every line costs HP. Caps are the floor
  proofs' (40000 states, 40 turns), in a module Web Worker; the search
  starts when the tip shows, so the step is usually ready. "Can't be won
  from here" only when the search finished; if it hit the caps it says no
  line turned up. Restart Floor asks first (it can't be undone); keys H
  and R (R outside keyboard fold mode). The floor's hint count survives
  Restart Floor and saves, and lands on the run as `run.hints`.
- Menu redesign (user's proposal, reviewed against the code; built in
  P3, PR 21). Changes from the proposal are marked. Left-handed layout
  moves only the landscape side panel (portrait has no side to swap).
  Credits (user's wording): "Made by Cody Joshua Clements, built with
  Claude."
  - **Title**: Continue Run (only with a save), New Run, How to Play,
    Settings. Later phases add rows: Daily Seed, Unlocks (the proposal's
    "Collection"), Stats & History (Phase 7). Corner icon buttons, no
    visible words (aria-label, 44px): top-left **Back to Projects**,
    top-right **Share**. Palette, Animation, Reduced motion and Share play
    data leave the title for Settings.
  - **Rows are data**: a `TITLE_ROWS` table (`{id, label, show(ctx),
    go}`) and Settings groups of rows built from the option tables already
    in `ui/settings.js`, so a later phase adds a row, not mount code.
  - **Share**: it already sends title, text and url. Chrome on Android
    joins text + url into one text share, so the sheet says "Sharing
    text" with a generic mail icon, and the page has no icon
    (`<link rel="icon" href="data:,">`). Fix: share only `{title, url}`
    (link previews take the blurb from `og:description`) and draw a
    favicon in code (inline SVG data URI, no file). Desktop keeps the
    copy-link fallback, with a short "Link copied" toast by the icon.
  - **Pause menu**: the HUD Menu button opens it instead of leaving the
    floor. Resume, Restart Floor (P2), How to Play, Settings, Abandon Run
    (confirm), Save & Quit to Title. The run already autosaves after
    every action (P1), so Save & Quit just leaves. Board input pauses
    while it is open; Esc cancels a fold preview first, else toggles the
    menu. Back to Projects is on the title only.
  - **Settings screen** (from the title or the pause menu; Back returns
    to where it was opened):
    - Display: Palette, Text size (new: Normal / Large), Animation
      speed, Reduced motion, Left-handed layout (in docs/04 already;
      `layout.js` supports it).
    - Gameplay: Tap to confirm folds (P4), Show tutorial hints again.
    - Data: Share play data (when offered). Later: save code export /
      import (P6), reset progress (Phase 7).
    - Audio: Phase 8 (master, music, effects, mute).
    - About: version (`APP_VERSION`), credits, Send Feedback, Report a
      Bug.
  - **Dropped from the proposal**: an Undo on/off setting (every fold
    is reversible by design, CLAUDE.md; undo is a rule, not an option);
    a separate colorblind toggle (every palette is colorblind-safe and
    never relies on color alone, hard rule 8; High Contrast is the
    stronger choice); a changelog screen (the version is enough for now;
    revisit in Phase 9).
  - **Why P3**: P2 adds Restart Floor and Hint to an already full HUD;
    the pause menu gives them room. P4's tap-to-confirm and P6's save
    code need a Settings screen to live in.
- Playtest round 1 (user's choices, before Phase 6b). Feedback: Lockjaws
  felt unbeatable (fighting one costs 2 HP: it bites on arrival and
  again after the first hit; two cost 4, max HP is 2-4); floor 2's void
  crossing (riding your own row's fold, then stepping off the plate into
  the open gate) wasn't discoverable; folds were hard to read back or
  unwind after a wrong drag; runs ended on Menu. Every floor is already
  proven winnable with no damage, so the fixes are mostly about teaching.
  Decided, built in order P1-P6 (docs/PROGRESS.md; P3 menus was added
  later, see "Menu redesign"):
  - Saves: **one autosave slot** (no save-scumming), after every action.
    Plus a save code to move a run between devices (P6).
  - Share button on the title; later a Challenge-a-friend seed link (P6).
  - Hints: **free and unlimited**, three levels (written nudge, next step
    from the solver, "can't be won from here"); the count shows in the run
    summary.
  - **Restart Floor always available** (hints say when a floor can't be
    won from where you are).
  - Lockjaw: a visible **bite warning** (jaws open when you step next to
    it; it bites only if you're still adjacent next turn) and a tip that
    says to drop it into a void. HP: rest heals 2, +1 HP for a floor
    cleared without damage.
  - Fold history (P4, user confirmed all four parts, split P4a / P4b):
    each fold leaves a numbered crease mark on the paper; a history strip
    lists the folds; tapping one shows the board as it was before it
    and the paper it moved; "Rewind to here" replays the floor's log up
    to it (no new power: Restart Floor plus the same moves does the
    same). A tap-to-confirm fold setting for players who mis-drag.
    Decided while building P4a: marks are the player's folds only (a
    boss's fold isn't numbered); an undone fold loses its mark and the
    next fold takes its number; the mark stays where the crease was
    made. Tap-to-confirm holds only a valid drag (an invalid one is
    refused at once, as before); Fold or Enter plays it, and Cancel,
    Esc, Back or a tap on the board drops it (the tap doesn't move).
    Keyboard fold mode already confirms with Enter, so it is unchanged.
    Decided for P4b (user's choices): the list is a "Fold history" row
    in the pause menu (between How to Play and Settings), opening a
    full-screen sheet, not an always-visible strip, so it takes no room
    in play. It lists the folds still in effect, numbered like the
    square crease tags, each row a big touch target with a text
    description (number in a square tag, text, never color alone); with
    none it says "No folds yet". Tapping a row peeks: the board as it was
    just before that fold, with the fold preview showing the paper it
    moved (the title and buttons cover only the HUD). "Rewind to here"
    replays the floor's log up to that fold (`core/foldHistory.js`
    `rewindTo`). Back, Esc and the phone Back button go peek → list →
    pause menu. A rewind is **free**, keeps the Hint count, and is not a
    restart: the floor goes on as one attempt, with a `floor.rewind`
    event and an `x<n>` code in the telemetry log so replays stay exact.
    The saved log is cut to the rewind point.
    Decided while building P5: the warning is the Lockjaw's own state
    (`jaws`, def flag `warn`), set in the enemy phase, so a Lockjaw that
    a fold carries next to you also warns first. Open jaws stay open
    while you stay (it bites every turn, as before), and shut when you
    aren't next to it or when it's pinned. A pinned player counts as not
    next to it. Shown as an open-mouth pose plus a "!" tag (shape, not
    color). A fight now costs one bite. "Cleared without damage" means
    the player's HP at the win is not below the floor's start HP (no
    in-floor healing exists; blocked hits don't count as damage); the
    heal is capped at max HP and comes before Mender. Every template
    still proves (needs and no-damage lines) with the new rules.
  - P6 save code and challenge link (user's choices): the save code is
    **short and holds the run at the start of its floor** (seed, spirit,
    HP, relics, floor, a waiting offer, hint counts; ~17 characters, ~5
    more per 4 relics, e.g. FW-27CQ-KD0J-69K0-003K-C). Moves on the floor
    aren't in it, so it starts over there (as Restart Floor: no new
    power). Crockford base32 with a CRC-10 check (every single typo and
    neighbour swap is caught). Codes **can be loaded again**, even after
    the run ends (single-player, offline; it can't be enforced across
    devices anyway); loading over a saved run asks first. Loading is on
    the title's Settings only (in a run the Save code sheet shows the
    code and says so). The challenge link carries **the seed only**: the
    friend picks their own spirit. **Challenge a friend** is a pause-menu
    row (the run summary gets one in 6c); the link opens a "You've been
    challenged" card first on the title (Accept / Not now).
    Decided while building: a code drops the Hint presses on the floor
    in progress (the run keeps floors already won); the loaded run is a
    new telemetry run (`run.load`).
- Run summary (6c, user's choices): one **summary screen for both a won
  and a lost run**. Rows: result (title + one line: how and where it
  ended), spirit, floors cleared (n / last floor), HP, relics, seed.
  Run totals, a per-floor breakdown and scraps were left out (scraps and
  unlocks join in Phase 7). Buttons: **New run**, **Retry this seed**
  (spirit select on the same seed; Back returns to the summary),
  **Challenge a friend** (the P6 sheet), **Menu**. Decided while
  building: the run's last floor first shows a short panel over the
  final board (title, line, "Run summary") so the ending stays visible.
- Great Crane phases 2-3 (6b, user's choices; docs/03 left them open):
  - **Phase 2 on:** every fold it carries out (not a fizzle, not one that
    pins or hurts it) spawns **1 Scrap Mite** on the free footing of the
    landed strip closest to the player (Manhattan, ties row-major; no
    RNG), **at most 2** of its Mites alive (pinned ones count). Spawns
    act from next turn. "Its folds carry minions" needed no rule: anything
    on a folded strip already rides it. Phase 3 keeps spawning.
  - **Phase entry:** a hit that takes it into phase 2 or 3 also spawns a
    Mite at once, on its free neighbour (after it flees) closest to the
    player by walking distance (the Spore Bloom rule). Found while
    building: two drops in a row (6 -> 4 -> 2) skipped phase 2 and every
    Mite with it.
  - **Phase 3:** it marks **two creases at once**, the second chosen on
    the board as the first will leave it (applyFold only; pins and swats
    aren't simulated), same aim rules, and **both must move paper** (its
    aim prefers the fewest cells moved, so it often marked an empty
    strip first). Both fold in order on the next beat; a pin or a hit
    from the first stops the second. The player takes swat damage **at
    most once per beat** (a second swat only moves them). Telegraph:
    numbered badges 1 and 2.
  - **Shrinking arena:** emergent from strip folds (twice per beat in
    phase 3); no fold-under rule.
  - **Charges:** 6 -> **7**. Beam searches (widths 3000, 4000 and 10000)
    found no 6-charge line at 1 HP; 7 wins in 10 turns.
  - Decided while building: an enemy pinned or dropped by a boss fold
    earlier in the same enemy phase doesn't act (before, a dropped one
    crashed the turn).
- Great Crane bumps (6a part 2, user's choice after a solver check): on
  the draft arena a no-fold search won at 1 HP (dodge every marked strip,
  bump 6 times; its own folds pile the paper to full stacks, then it has
  no valid crease). Skipping empty creases, measuring strips against the
  paper left, or 1-2 row strips didn't change that. Now a bump deals **no
  damage** and only makes it flee (def `boss.bump: 0`); only void drops
  hurt it (3 drops). Arena `f9-crane` gets **6 charges**: a beam search
  found no line with 5 or fewer (it stalled at two drops). Decided while
  building: a fold that wins the floor stops resolving its other landings,
  so a void that kills the Crane and another landing on the player in the
  same fold is a win (before, the floor was "won" with the player gone).
- Great Crane core rules (6a, user's choice after a solver check): a
  1-tile crane, **6 HP in 3 phases of 2**, not Heavy, never walks or bumps.
  Its only attack is its own fold, on a fixed two-beat cycle: it **marks** a
  crease in one enemy phase and **folds** it in the next, so the player
  always gets one action in between.
  - **Aim** (no RNG): straight creases only, and only a **strip** (the
    smaller side, at most half the rows or columns). It rides the strip
    (not clipped, never landing on the player's cell) or folds it from
    elsewhere, but never onto itself. It prefers covering the player,
    then ending closest to the player, then moving the fewest cells, then
    a fixed order (v before h, index ascending, before before after).
  - The mark is **locked**: if the board changed, it folds whatever is on
    that side now (it can pin or void-drop itself). Invalid when due, it
    **fizzles**. Pinned, its mark is cleared.
  - Its fold landing on the player is a **swat**: 1 damage (blockable)
    and the player moves to the nearest free footing (the new top of its
    cell if that is footing). Never a pin or an instant fall.
  - A **void drop deals 2** instead of killing it. **Every hit** (bump or
    drop) makes it **flee** to the free footing farthest from the player
    by walking distance (ties row-major), mark cleared.
  - Why strips and fleeing: with the first draft ("always ride its own
    half", perch on phase loss) its first fold collapsed the 7x7 to a
    3-row strip and the solver won in 8 turns by bumping, no folds. With
    strips + flee the solver's best line used a pre-emptive fold
    (fizzle), a bump and two void drops (10 turns, 3 folds); a hand line
    with no folds died in 6 turns.
  - Proof: a full solver search of the boss took ~170 s, so the arena
    template stores a winning line and the test replays it (exact, fast).
- F5 "pinning and stranding as the intended solution" (5d, decided while
  building): proven by a `pin` need. At 1 HP, with every fold that pins,
  strands or void-drops an enemy forbidden, the floor must be unwinnable.
  A line that takes hits without pinning is allowed (the lesson is the
  clean line). F5 and F8 use only enemies introduced earlier (no Lockjaw
  or Bloom on F5; F8 uses all but the Bloom, to keep proofs cheap).
- Run length while floors are missing (5c, user's choice): `runLength()`
  stops at the **first gap** in templated floors, so F6/F7 built before F5
  don't make a run reach an untemplated floor. Later floors stay reachable
  via dev `?floor=`. 5c stays ahead of 5d.
- Lockjaw key (5c, user's choice): on death the key drops on Lockjaw's
  cell (top layer; if it died pinned, on the layer covering it). If it
  **falls** into a void, the key lands on the **nearest free walkable
  top-layer tile** (BFS from where it fell, ties in the fixed `board.js`
  step order), so the floor stays winnable.
- Spore Bloom strand (5c, user's choice): a Bloom counts as stranded when
  there is **no walkable path from it to the player**; while stranded (or
  pinned) its spawn counter doesn't fire. Spawning resumes once the path
  reopens. (`fixed` still keeps it out of the walk-based strand event.)
- Spore Bloom spawn tile (5c, user's choice): the free adjacent tile
  **closest to the player**, ties broken in the fixed step order. No RNG,
  so the preview and solver can predict it.
- Lockjaw and Spore Bloom details (5c, decided while building): the
  Lockjaw bites only orthogonal neighbours, like every bump. Its key is a
  creature field (`item`, from the def's `carry`), so a fold that stacks
  the Lockjaw's sheet and a lock directly (either on top) delivers it like
  a key on paper. Nothing in the game damages a pinned creature yet, so
  "dies pinned" can't happen; if it does later, the key goes to the top
  layer of its cell. The Bloom's `sprout` starts at 3 and ticks in the
  enemy phase, so its first Mite comes at the end of turn 3; with no free
  neighbour it stays ready and spawns as soon as one frees up. A spawned
  Mite acts from the next turn. The Bloom never attacks. Stranding a
  Bloom is not a `strand` event (no Recycled Crease refund): `fixed`
  enemies still never strand.
- F7 `needs` (5c): only `fold` is proven. Proving the plate essential
  means searching every line while Mites keep spawning, which doesn't
  finish within the solver caps; the 3-high exit, gate and wall keep the
  gate in place by construction.
- Creaseling slide (5b, chosen from options): on a turn the player
  folds, it slides **instead of** its step, in its normal enemy-phase
  slot. It moves in its own lane **parallel to the crease** (vertical
  crease: up/down; horizontal: left/right; diagonal: diagonally), the way
  that gets closer to the player, up to 3 tiles. Level with the player
  along that lane, or unable to move even 1 tile, it steps like a Mite
  instead. It **stops before** the board edge, walls, locks, shut gates,
  voids, empty cells, any creature and the player's cell (even a pinned
  player's); stacks are climbed freely. The slide **never hits**: ending
  next to you, it bites next turn. Chosen over "slide at fold time plus
  a step" (too strong), "onto the crease, then along it" (hard to read)
  and "slides into holes" (breaks "enemies never step into voids").
- Creaseling details (5b): the slide is geometry only, so a stranded
  Creaseling still slides (it may un-strand itself; the fold still
  counted as a strand for Recycled Crease). A pinned one doesn't act. One
  riding the folded sheet slides from where it lands. The fold preview
  shows each slide as a dashed arrow and a dashed ring on the landing
  cell, computed by playing the real turn, so it's exact even when other
  enemies move first. A slide doesn't pick up items (enemies never do).
- Card Brute vs folds (5a): **Heavy.** A fold may not land anything on
  the Brute's cell; the fold is refused (no turn, no charge), and the
  preview marks the cell with a cross and a "!" badge ("Too heavy"). The
  one exception is a landing stack whose top is a hole: that drops it, as
  docs/03 says. A Brute riding a sheet lands on top as usual and pins what
  it covers (the player too). It can still be stranded. Pin effects
  (Recycled Crease; later Sharp Edge, Sticky Tape) never apply to it.
  Chosen over "climbs on top", "shoved aside" and "brief pin", which all
  need new placement rules. If playtests find it too strong, relax it
  then.
- Card Brute pace (5a): it sits out its first enemy phase, then acts every
  other turn (a per-creature `rest` counter, shown as a "z"). The counter
  ticks every enemy phase, stranded or not.
- Paper Wasp line of fire (5a): it stings for 1 when the player stands on
  a top layer in its row or column within 4 tiles. The shot is stopped by
  a solid top tile (wall, lock, shut gate), by any creature (no friendly
  fire), and by a stack taller than the Wasp's own (docs/03's "layer
  stacked over its line of sight"). It flies over voids and empty cells.
  It stings every turn it has a line. A pinned Wasp can't sting; a pinned
  player can't be stung. A Wasp never moves, so it is never "stranded"
  (no strand event, no Recycled Crease refund). Its lanes are drawn as
  dashed lines ending in a bar.
- Wax Coat (5a): a sting on the player is blocked before Folded Shield or
  Laminate, so it doesn't use them up. Common (provisional).
- Mixed enemy kinds in one template (5a): variants hand each group its
  own anchor set, so which kind stands where is part of the variant and
  every split is proven.
- Relic offers (4b): after every floor won except the last, pick 1 of 3
  (4 with Origami Luck), weighted by rarity, never a relic you own, never
  a repeat in one offer; seeded per floor (`offers-<n>`). There is no skip:
  a choice is required, unless the pool is empty. Rest (after floors 4
  and 7) heals 1 and can be taken at full HP (it says so on the card).
- Laminate / Folded Shield (4b): both negate a whole hit on the player.
  Folded Shield's guard lasts until the end of the turn the fold was made
  (the enemy phase right after it) and is used first; Laminate's ward is
  per floor. Undo restores both, like everything else.
- Soft Landing (4b): only a step into a void or empty cell is caught
  (stay put, 1 damage that can't be blocked; it can still tear you at 1
  HP). Being void-dropped by a fold isn't caught: there's no previous tile,
  and the fold preview already warns. One use per run, carried as
  `run.landings`.
- Master Key (4b): "opens automatically" means the first lock you walk
  into on each floor opens without a key. A carried key is used first.
  Fold delivery is unaffected.
- Mender (4b): heals 1 after every 2nd floor cleared (run.cleared even),
  before the offer.
- Paper Cut (4b): "stacked tile" = the target's cell has 2+ layers. Only
  the player's bumps.
- Heavy Stamp (4b): the plate stays pressed the turn you step off and the
  next 2 (3 turns in all). A creature standing on it keeps it topped up.
- The last 9 relics (7c, user's choices; rarities under Open "Relic
  rarities"). Sharp Edge and Compass are starters, the rest shop relics.
  - **Sharp Edge:** an enemy the player's fold pins takes 1 damage at
    once (a Mite is crushed: a fold kill). Not the Crane (void drops only),
    never the player, not pins by the Crane's folds.
  - **Sticky Tape:** folds move whole stacks, so a pinned enemy is never
    uncovered by a later fold; only undo unpins. So: undoing a fold that
    pinned enemies leaves them stuck for their next 2 turns (no move,
    attack, bite or spawn count; they can be bumped), and that undo keeps
    the fold's charge spent (else fold + undo stuns forever for free).
  - **Crease Trap:** the player's fold spikes the line of cells beside
    the crease on the side that stays (the hinge cells for a diagonal)
    for this turn's and next turn's enemy phases. An enemy that steps or
    slides onto a spiked cell takes 1 damage, once per enemy per trap.
    Never the player.
  - **Echo Fold:** automatic. The first fold on each floor takes no turn:
    enemies don't act and the player acts again.
  - **Pocket Fold:** a toggle (HUD button, key P). With it on, only the
    single row (vertical crease) or column (horizontal crease) where the
    drag starts folds over the line. Straight creases only; one charge.
  - **Scout's Eye:** while a fold is previewed, each enemy's next action
    after that fold is drawn.
  - **Compass:** the exit is drawn even when buried under layers.
  - **Lucky Scrap:** +50% paper scraps at the end of a run (rounded down),
    as its own line on the summary.
  - **Rewind Charm:** once per run, take back the last full turn (enemy
    phase included), from the pause menu, or from the defeat panel to
    undo the move that lost the floor. Decided while building: the
    take-back drops the free undo (that undo's state still holds the
    use), and a loss it can take back is saved as in play.
  - Decided while building: Scout's Eye shows nothing for an Echo Fold
    (no enemy turn follows it); Crease Trap kills count as fold kills.
- Telemetry hosting (4a): Google Sheets via an Apps Script web app for
  playtests (`tools/telemetry-sheets/`); a real database before launch.
- Run rules (4a, provisional, playtest them): HP carries between floors;
  healing comes from Paper Heart, Mender and rest (4b). Defeat ends the run
  (no more same-floor retry). Leaving mid-floor ends the run as
  `abandoned` until Phase 7 can save and resume runs.
- Spirits (4c, provisional): HP and perk per docs/03; all three can be
  picked until Phase 7 adds scrap unlock costs. Turtle's perk is Spring
  Crease's rule (undo 2 folds); Frog's is Diagonal Crease's. A relic the
  spirit already has is left out of its offers, so it never wastes a card.
  Fox's +1 charge stacks with Extra Crease. Dev runs (`?screen=floor`)
  start with no spirit (3 HP, no perk) unless `?spirit=` names one.
- Diagonal input (4c): a drag within 22.5° of a diagonal gives a diagonal
  crease (only when unlocked); the crease is still the drag's perpendicular
  bisector, snapped to the nearest line through cell centres. Keyboard: R
  turns the crease v → h → d → a; arrows push it. Hinge cells (on the
  line) can't start a drag-fold. Diagonal Crease relic: uncommon
  (provisional).
- Spring Crease (4a): undo unwinds up to 2 consecutive folds, one per
  press; any other action ends the chain (docs/02's undo window).
- Recycled Crease (4a): refunds 1 charge per fold (not per enemy) when it
  pins, strands or void-drops an enemy. Pinning yourself doesn't count.
- Thick Paper (4a): max stack 4, which also lets folds land on templates'
  3-high "thick card". That's the relic's power; floors stay solvable,
  since more legal folds never remove a solution.
- Mite tuning (decided in 3b): stats unchanged (1 HP, bites for 1). Floors
  control the pressure instead: 1 Mite on F1, 2 on F2, 1–2 on F3, on
  template anchors (mostly across the void, so they reach you only after a
  fold). The solver proves every variant winnable with its Mites.
- Template "thick card" (3b): a 3-high stack is a full stack, so nothing
  can land on it and it can only fold onto an empty cell. Templates use it
  to keep an exit, gate or wall row in place so the floor teaches what it
  is meant to (e.g. F2's gate can't be folded over). It follows from the
  existing stack limit; no new rule.
- Tutorial hints (3b): one card at a time, shown once per player (saved),
  never blocking play. A hint from a newer event replaces the card on
  screen. How to Play lists all of them and can re-arm them.
- Floor progression before Phase 4: clearing a floor offers the next one;
  after floor 3 the run ends with a "Run complete" panel. Defeat offers a
  retry of the same floor (same seed) until Phase 4 adds run loss.
- Telemetry design (3b): fixed envelope with opaque `data`, and floors
  record their full action log so new questions are answered by replay,
  not by new events or backend changes (`docs/07-telemetry.md`).
- Void drop (confirmed in 3a): a fold that lands a stack whose top layer is
  a void on a creature's cell drops it (it falls; the player too, which is
  defeat). Any other landing pins. This is the docs/02 "enemy left on a void
  cell" case, since creatures otherwise ride their layer.
- Touch swipe to move (decided in 3a): dropped. On the board a drag is
  always a fold, so tap an adjacent tile to move (docs/04 updated). This
  keeps the fold gesture unambiguous and a short drag (under half a cell)
  already counts as a tap.
- Diagonal creases (decided in 3a, built with the relic in Phase 4): boards
  are always square (docs/02), so diagonals work on every board. A diagonal
  crease runs through cell centres (col - row = k, or col + row = k). Cells
  on the line are the hinge: they stay put and are not covered. Off-line
  cells mirror across it; any that land off-board are clipped, as usual.
- Keys are items on a layer (`layer.item`), not a tile, so they ride folds
  and anything (e.g. Lockjaw) can drop one. Walking onto a key picks it up.
  Keys are per floor and do not carry over.
- Walking into a lock with a key uses the key, opens the lock (it becomes an
  open door) and steps in, all in one turn. Without a key the move is
  refused and takes no turn.
- Fold delivery: a fold that stacks a key's layer and a lock directly on
  each other, in either order, opens the lock and uses the key. The fold
  preview shows a key badge and the HUD says "Ready: opens a lock".
- Plates press while a creature (player or enemy) stands on their top layer.
  A covered plate is never pressed. Plates power gates with the same link
  (shown by a matching shape: dot, triangle, square). Gates update in the
  environment phase, after enemies, so stepping on a plate opens its gate
  at the end of that turn. A gate can't close on a creature.
- Reaching the exit wins at once: enemies don't get a last turn. Only the
  top layer counts, so an exit buried under a fold is inactive.
- Enemies don't pick up keys, but they do press plates. Locks and closed
  gates block them like walls.
- A player covered by a fold is pinned (kept, decided in 2b): can't move,
  but can wait, fold or undo. Enemies can't attack a pinned player.
- A fold that leads to defeat (e.g. a void dropped on the player) can't be
  undone: defeat ends the floor at once (decided in 2b).
- Empty (vacated) cells are void for enemies too: an enemy stepping into one
  falls. Enemy AI never steps into a void or empty cell on its own.
- Strand = an enemy with no walkable path to the player (walls, voids and
  empty cells block; stack heights don't). It waits. A fold that cuts an
  enemy off emits a `strand` event (for relics like Recycled Crease).
- Stack order when folding: the moved stack keeps its internal order (bottom
  stays bottom) and goes on top of the destination. There is no paper-style
  flip. (Tech doc: "preserving internal order".)
- Clipped tiles (mirror lands off-board) stay on their own source cell,
  unfolded and still active.
- Cells emptied by a fold (`layers: []`) behave as void, and are drawn as void.
- Drag-to-fold: the crease is the midpoint of the drag (paper-like), snapped to
  the nearest grid line. Keyboard fold mode: F again flips the folding side.
- Free undo refunds the fold charge, since it restores the exact prior state.
  This is implemented with charges in Phase 2a.
- Undo restores the whole floor state from before the fold (board, charges,
  and anything enemies did after it), not only the board.
- The player walking into an empty (vacated) cell falls, the same as a void
  tile. Walking into a void on purpose is allowed (docs/02: instant defeat).
- Walls and the board edge refuse a move without using the turn. Bumping a
  creature uses the turn.
