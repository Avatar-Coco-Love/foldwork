// What's new: every release, newest first, as plain data. The newest entry
// is the game's version (config.js APP_VERSION reads it), so adding an
// entry is the version bump. One entry per merged PR.
//
// Version scheme (OPEN-QUESTIONS "Version and What's new", and "Versions
// after 1.0" for the 1.x rule):
//   0.<phase>.<n>   before launch: phase is the build-plan phase in
//                   progress (docs/06); n that phase's nth release.
//   1.0.0           the launch (PR 63).
//   1.<m>.<p>       after launch, still one entry per merged PR: a PR that
//                   adds something new to play (a mode, spirit, relic,
//                   enemy, floors, a feature) bumps m and resets p to 0
//                   (1.1.0); any other PR (fixes, balance, polish, docs)
//                   bumps p (1.0.1). 2.0.0 is the roadmap's 2.0 headline.
//   2.<m>.<p>       after 2.0.0 (PR 75), the same rule as 1.x.
//   3.0.0           Long Fold, the acts mode, on the title screen (PR 99):
//                   a major bump is a roadmap stage's headline release
//                   (docs/08-roadmap.md), never an ordinary PR.
//   3.<m>.<p>       after 3.0.0, the same rule as 1.x.
//
// An entry: { version, date: 'YYYY-MM-DD', pr, title, notes: [string] }.
// Notes are for players: short, plain, what changed for them.
// Also set sw.js VERSION to the new version (it names the offline cache;
// tests/offline.test.js checks).

export const CHANGELOG = Object.freeze([
  {
    version: '3.13.0', date: '2026-12-10', pr: 118,
    title: 'Grades',
    notes: [
      'After your first Great Crane win, New Run has a Grade row: step it up with − and + (or the arrow keys) to start a Short Run at grade 1 to 8. Each grade adds one burden and pays +2 paper scraps a floor for each.',
      'A graded run shows its grade by the floor ("G3") and lists its burdens with your relics. Win at your highest grade and the run summary says the next grade is open.',
      'Challenge links and Retry this seed keep the run\'s grade. Play data now records a run\'s grade (see Privacy).',
    ],
  },
  {
    version: '3.12.0', date: '2026-12-10', pr: 117,
    title: 'Grades, behind the scenes',
    notes: [
      'The rules for grades are in: a Short Run at grade 1 to 8 carries that many burdens from endless mode, and each burden pays +2 paper scraps per floor.',
      'Your first Great Crane win opens grade 1, and each win at a grade opens the next. Choosing a grade arrives in the next update; challenge links will carry their grade.',
    ],
  },
  {
    version: '3.11.2', date: '2026-12-10', pr: 116,
    title: 'Planning grades',
    notes: [
      'No change to play yet: this update plans grades, a ladder of harder Short Runs for after you beat the Great Crane.',
      'Each of eight grades adds one burden from endless mode and pays more paper scraps; win at a grade to open the next. They arrive over the next three updates.',
    ],
  },
  {
    version: '3.11.1', date: '2026-12-07', pr: 115,
    title: 'Health check',
    notes: [
      'On wider screens, such as a phone held sideways, the Fold Book\'s four page tabs now sit in one row, leaving more room for the pages.',
      'Small fixes behind the scenes.',
    ],
  },
  {
    version: '3.11.0', date: '2026-12-07', pr: 114,
    title: 'Fold Book tallies',
    notes: [
      'Each creature\'s page in the Fold Book now counts how many your folds have finished off in runs.',
      'The bosses\' pages count your wins against them.',
    ],
  },
  {
    version: '3.10.0', date: '2026-12-07', pr: 113,
    title: 'The Fold Book',
    notes: [
      'A new Fold Book on the title screen: every creature, tile, material and fold verb you have met, each drawn on its own page with what it does and a Show me link.',
      'Ones you haven\'t met yet say where to find them.',
      'If you\'ve played before, what you\'ve already met is filled in.',
    ],
  },
  {
    version: '3.9.0', date: '2026-12-07', pr: 112,
    title: 'Puzzles chapter 6: Fold verbs',
    notes: [
      'Six new puzzles in Puzzles chapter 6, two each for Tuck, Flip and Pleat. Each one lends you its fold verb, so you don\'t need to own it, and none can be solved without it.',
    ],
  },
  {
    version: '3.8.0', date: '2026-12-07', pr: 111,
    title: 'Fold verbs in the level editor',
    notes: [
      'A level can now lend the player a fold verb: in the editor, open Spirit and pick Tuck, Flip or Pleat under Fold verb. Every verb is there to build with, bought or not.',
      'Prove & share proves the level with its verb, and its code carries it, so a friend who opens the link plays it the same way.',
    ],
  },
  {
    version: '3.7.1', date: '2026-12-07', pr: 110,
    title: 'Planning verb puzzles and the Fold Book',
    notes: [
      'No change to play yet: this update plans what comes next. The level editor will let a puzzle carry a fold verb, and a new Puzzles chapter will be built around Tuck, Flip and Pleat.',
      'A Fold Book is coming too: every creature, tile, material and fold verb you have met, drawn on its own page.',
    ],
  },
  {
    version: '3.7.0', date: '2026-12-06', pr: 109,
    title: 'Two new foil floors',
    notes: [
      'Two new floors made for foil, in the Long Fold\'s foil act and as Puzzles of the Day. On one, the bridge you fold boxes you in, so make a way around. On the other, the key is walled off, so bring the lock to it.',
    ],
  },
  {
    version: '3.6.1', date: '2026-12-06', pr: 108,
    title: 'Health check',
    notes: [
      'With both Pocket Fold and a fold verb, the buttons under the board now wrap to two rows on narrow phones instead of squeezing their labels.',
      'The Pleat part of the Fold verbs lesson has a new, shorter board that stays readable on small phones.',
    ],
  },
  {
    version: '3.6.0', date: '2026-12-06', pr: 107,
    title: 'The fold verbs lesson',
    notes: [
      'A new Tutorial lesson, Fold verbs, shows Tuck, Flip and Pleat in three short parts, and lets you try each one before you buy it.',
      'The Show me button on a fold verb\'s hint card now opens that lesson.',
    ],
  },
  {
    version: '3.5.0', date: '2026-12-06', pr: 106,
    title: 'Fold verbs',
    notes: [
      'Three fold verbs are in Unlocks: Tuck (40 scraps) slides the side you fold under the other side, so nothing there gets covered and anyone riding it is pinned beneath. Flip (50) lands each stack upside down, bringing buried paper to the top. Pleat (60) shifts a side one step across the crease instead of turning it over.',
      'Once you own one, pick it above the spirits when you start a run; the game remembers your last pick. Daily runs offer every verb.',
      'On a floor, press the verb\'s button (or V), then fold. You get one verb fold per floor, and it costs a charge like any fold. Undo gives it back.',
      'Save codes now carry your fold verb, and the run summary shows it.',
      'Play data now includes which fold verb a run used (see Privacy).',
    ],
  },
  {
    version: '3.4.0', date: '2026-12-06', pr: 105,
    title: 'Fold verbs, under the hood',
    notes: [
      'The three fold verbs now work in the game\'s rules: Tuck, Flip and Pleat each have their own preview marks, animation and sound. You\'ll be able to buy and pick them in the next update.',
      'Every floor was checked with each verb: on four layouts a Tuck would skip the floor\'s lesson, so it stays off there and the floor says so.',
    ],
  },
  {
    version: '3.3.2', date: '2026-12-06', pr: 104,
    title: 'Planning fold verbs',
    notes: [
      'No change to play yet: this update plans fold verbs, new ways to fold taken from real origami. Tuck slides a side under the other instead of on top, Flip lands each stack upside down, and Pleat shifts a side one step across the crease.',
      'You\'ll buy them with paper scraps, pick one with your spirit, and use it once per floor. A new Tutorial lesson will show all three. They arrive over the next three updates.',
    ],
  },
  {
    version: '3.3.1', date: '2026-12-05', pr: 103,
    title: 'Tidy-up after Long Fold and the Tutorial',
    notes: [
      'On narrow phones a lesson\'s name now fits at the top of the screen instead of being cut short.',
      'On big screens the board no longer runs off the top or bottom edge: tall stacks of paper and the board\'s frame stay in view.',
      'On the smallest phones, upright or sideways, lesson captions fit without scrolling and leave the board a sensible size.',
      'The screen between Long Fold acts scrolls on short screens with large text, so its buttons can always be reached.',
      'A paused lesson demo no longer keeps the screen busy while it waits.',
    ],
  },
  {
    version: '3.3.0', date: '2026-12-05', pr: 102,
    title: 'The whole Tutorial',
    notes: [
      'The last four Tutorial lessons are here, so all ten are open. Ink and tacks: cover ink with the stairs, and fold around a Mite standing on a tack. Foil and card: see foil refuse to lift a flap back, then fold card along its only score. The Great Crane: step off its marked crease, then drop a void on it. The Grand Mantis: step away from its cut, then fold over the cut onto it.',
      'Tips in a run now have a Show me button when a lesson shows that idea being done. It opens the lesson, and Back to the run takes you straight back to where you were. Puzzles and test play come back the same way.',
      'How to Play has Show me buttons beside those tips too.',
      'Passing a lesson counts its tips as seen, so a run doesn\'t explain again what you just did.',
      'New players are asked once, on the title screen, whether they\'d like the tutorial. Not now hides it for good; the Tutorial row stays.',
      'Play data now counts whether that first offer was taken (see Privacy).',
    ],
  },
  {
    version: '3.2.0', date: '2026-12-05', pr: 101,
    title: 'More lessons',
    notes: [
      'Three new Tutorial lessons. Keys, plates and gates: pick up a key and open a lock, then ride a plate up to its gate (and see why a thick stack takes no landing). Mites: wait for one to step up, hit it first, then pin one under a fold. Drop through a void: a Card Brute is too heavy to pin, so fold a gap onto it.',
      'In lessons that ask you not to get hurt, a hit now tells you straight away, so you can try again without walking on.',
      'The demo\'s hand fades in on the board instead of sliding up over the caption.',
      'On short phone screens held sideways, the lesson\'s caption, both how-to lines and its buttons now fit without scrolling.',
    ],
  },
  {
    version: '3.1.0', date: '2026-12-05', pr: 100,
    title: 'Tutorial',
    notes: [
      'A new Tutorial on the title screen: short lessons that show you how to play. Watch a hand do it on a small board, with a line saying what happens and why, then try it yourself. Any way that reaches the goal passes.',
      'The first three lessons are here: walking, your first fold (the preview, cancelling, undo, bridging a gap) and riding a flap over and lifting it back. More are coming.',
      'Pause, step through or replay the demo any time. It shows the touch or mouse way, or the keys, whichever you used last, and always tells you the other one too. With reduced motion on, the demo is still pictures you step through.',
      'Play data now counts which lessons are finished, skipped ahead of or retried (see Privacy).',
    ],
  },
  {
    version: '3.0.0', date: '2026-12-05', pr: 99,
    title: 'Long Fold',
    notes: [
      'A new way to play, on the title screen once you have beaten the Great Crane: Long Fold, three acts of six floors and a boss. Paper first, then foil, where a folded flap can\'t be lifted back, then card, where only the scored lines fold. Acts 1 and 2 end with the Great Crane; act 3 ends with the Grand Mantis.',
      'Between acts you heal 2 HP and pick a relic. A full run is 21 floors, about 40 minutes, and it saves as you go, so you can stop and Continue any time. Already beaten the Crane? It\'s open now.',
      'Stats & History shows your Long Fold runs and the furthest act you\'ve reached, and How to Play has a new "Ways to play" list. New Run is still the Short Run: 9 floors and the Crane, unchanged, as are the daily run and endless.',
      'Play data now says whether a run was a Short Run or a Long Fold, and which act a Long Fold run reached (see Privacy).',
    ],
  },
  {
    version: '2.16.1', date: '2026-12-05', pr: 98,
    title: 'Planning a tutorial',
    notes: [
      'No change to play yet: this update plans a Tutorial, ten short lessons that show each part of the game being done on a small board (a hand drags the fold, a caption says why), then let you try it yourself.',
      'It will start from the title screen, be offered once to new players, and every tip card will get a "Show me" link to its lesson. It arrives in three updates after Long Fold.',
    ],
  },
  {
    version: '2.16.0', date: '2026-12-04', pr: 97,
    title: 'Made for foil',
    notes: [
      'Two new floors made for foil, where foil changes the answer: on paper you\'d lift a flap back, on foil you need another idea. In the perch, make room so the thick exit can fold down to you; in the hem, fold your bank twice so the bridge leaves the key clear.',
      'They appear in Long Fold\'s foil act (Long Fold isn\'t on the title screen yet) and can be the Puzzle of the Day. Short Run, the daily run and endless are unchanged.',
    ],
  },
  {
    version: '2.15.0', date: '2026-12-04', pr: 96,
    title: 'The Grand Mantis',
    notes: [
      'Long Fold\'s third act (Long Fold isn\'t on the title screen yet) now ends with its own boss: the Grand Mantis, a card mantis that never folds. It marks the line between you and it, then cuts it next turn, hitting anything touching the line.',
      'Every cut you dodge becomes a scored line, and only a fold along one of its own cuts, landing on it, can hurt it. Hurt, it smooths away cuts that could reach it; badly torn, it cuts every turn. Two new card arenas, the hall and the thicket.',
      'Stats count Grand Mantis wins. Short Run, the daily run, endless and acts 1 and 2 are unchanged.',
    ],
  },
  {
    version: '2.14.1', date: '2026-12-04', pr: 95,
    title: 'Planning the last boss',
    notes: [
      'No change to play. Coming next: the Grand Mantis, Long Fold\'s final boss, a card mantis that cuts new lines into the floor. Only a fold along one of its own cuts can hurt it.',
    ],
  },
  {
    version: '2.14.0', date: '2026-12-04', pr: 94,
    title: 'The Card act',
    notes: [
      'Long Fold\'s third act (Long Fold isn\'t on the title screen yet) is now card: 18 floors you know, rebuilt in card, where only the dashed scored lines fold. Each card floor scores the lines its answer needs, often with a line or two that lead nowhere, and is proven to win without taking a hit.',
      'Act 3\'s boss is still the Great Crane on paper until the act gets its own boss. Short Run, the daily run, endless and acts 1 and 2 are unchanged.',
    ],
  },
  {
    version: '2.13.0', date: '2026-12-04', pr: 93,
    title: 'The Foil act',
    notes: [
      'Long Fold\'s second act (Long Fold isn\'t on the title screen yet) is now foil: 21 floors you know, rebuilt in foil and proven to win without lifting a flap back, so every one of them still has a clean answer.',
      'The Great Crane fights act 2 in two foil arenas, and foil binds its folds too: it can\'t lift your flaps back either. Short Run, the daily run, endless and act 1 are unchanged.',
    ],
  },
  {
    version: '2.12.0', date: '2026-12-04', pr: 92,
    title: 'Floors made of foil and card',
    notes: [
      'Floors can now be made of foil or card, as Puzzles levels already can, for Long Fold\'s Foil and Card acts. Those floors arrive in the next updates; until then those acts still fold like paper, and Short Run, the daily run and endless are unchanged.',
    ],
  },
  {
    version: '2.11.0', date: '2026-12-04', pr: 91,
    title: 'Acts, under the hood',
    notes: [
      'The groundwork for Long Fold: three acts of six floors and a boss, a rest choice after floors 3 and 6, and +2 HP and a relic between acts. It isn\'t on the title screen yet; Short Run, the daily run and endless play exactly as before.',
      'Save codes have a new version that can carry a Long Fold run; older codes still load.',
    ],
  },
  {
    version: '2.10.1', date: '2026-12-03', pr: 90,
    title: 'Planning acts',
    notes: [
      'No change to play. Coming next: Long Fold, a longer mode beside Short Run, with three acts on Paper, Foil and Card and a new final boss.',
    ],
  },
  {
    version: '2.10.0', date: '2026-12-03', pr: 89,
    title: 'Card and Foil chapter',
    notes: [
      'A new Puzzles chapter, Card and Foil: six levels on the new materials, from Dotted Line to Scored Twice.',
      'Card folds only on its dashed lines, so you may have to fold your own side, or use a scored diagonal. Foil won\'t lift back, so two old puzzles come back with new answers.',
    ],
  },
  {
    version: '2.9.0', date: '2026-12-01', pr: 88,
    title: 'Foil and Card',
    notes: [
      'The level editor has materials: in Board, pick Paper, Foil or Card.',
      'Foil keeps its creases: a folded flap can\'t be lifted back (Undo still works).',
      'Card folds only along scored lines, drawn dashed on the board; you choose which lines are scored. A scored diagonal folds even without diagonal creases.',
    ],
  },
  {
    version: '2.8.1', date: '2026-12-01', pr: 87,
    title: 'Health check',
    notes: [
      'Behind the scenes: tests, hint search speed and screen layouts were rechecked, and the game\'s notes were brought up to date. Nothing changes in play.',
    ],
  },
  {
    version: '2.8.0', date: '2026-12-01', pr: 86,
    title: 'Roll over',
    notes: [
      'A new floor 8 layout with two Paper Moths: your bank can\'t fold straight over, so take the key and roll it over twice.',
    ],
  },
  {
    version: '2.7.0', date: '2026-12-01', pr: 85,
    title: 'Paper Moths chapter',
    notes: [
      'The Paper Moths chapter in Puzzles is complete: five new levels after In Mid-Air, from Fall and Rise to Over and Over.',
      'They mix Moths with holes, ink, tacks and a key. A hole folded onto a Moth only lifts it; plain paper pins it.',
    ],
  },
  {
    version: '2.6.1', date: '2026-12-01', pr: 84,
    title: 'Planning what comes next',
    notes: [
      'No change to play. Next up: the rest of the Paper Moths chapter, a second Moth floor, then new paper materials (Foil and Card) for puzzles.',
    ],
  },
  {
    version: '2.6.0', date: '2026-12-01', pr: 83,
    title: 'Paper Moths',
    notes: [
      'A new enemy, the Paper Moth: it steps like a Scrap Mite but flies, so voids and ink can\'t stop or hurt it. Pin it under paper or walk into it.',
      'A new floor 7 layout with a moat that only the Moths can cross.',
      'Puzzles has a fourth chapter, Paper Moths, starting with In Mid-Air. More levels will join it.',
      'The level editor has a Moth tool (key M). Levels with a Moth get a slightly longer code; every other level code stays the same.',
    ],
  },
  {
    version: '2.5.0', date: '2026-12-01', pr: 82,
    title: 'Puzzle of the Day streaks',
    notes: [
      'Clear the Puzzle of the Day on its day to build a streak. It shows on the title screen and in Puzzles, and your best streak is in Stats & History.',
      'Missed a day? Puzzles now lists the last 7 days of puzzles, each playable for stars (only the day itself counts toward the streak).',
    ],
  },
  {
    version: '2.4.0', date: '2026-12-01', pr: 81,
    title: 'Ink and tacks in the dungeon',
    notes: [
      'Four new floors bring ink and tacks into runs: a blot on floor 5, a tacked strip on floor 6, an ink row with one gap on floor 7, and a tacked raft on floor 8.',
      'Two new relics in the unlocks shop: Blotting Paper (ink never hurts you) and Wet Ink (an enemy hurt by ink takes 1 more damage).',
    ],
  },
  {
    version: '2.3.0', date: '2026-12-01', pr: 80,
    title: 'Chapter 3: Ink and tacks',
    notes: [
      'Puzzles has a third chapter: six levels on ink and tacks, from a first blot to a two-fold finale.',
      'Puzzle 2-3 is new: Slide Rule, where you steer a Creaseling\'s slide with your crease. Your stars from the old 2-3 are kept, and the levels after it stay open.',
      'A level with ink or tacks explains them the first time you meet them, in Puzzles, shared levels and test play.',
    ],
  },
  {
    version: '2.2.0', date: '2026-12-01', pr: 79,
    title: 'Tacks',
    notes: [
      'New tile in the Level editor: the tack (key H). It pins its paper to the table: no fold or lift moves it, or anything under it, and whatever stands on it stays put while the rest of the fold goes over.',
      'Paper folded on top of a tack is free to move again later.',
      'The fold preview outlines a tacked cell and marks it with a tack: nothing moves from it.',
    ],
  },
  {
    version: '2.1.0', date: '2026-11-30', pr: 78,
    title: 'Ink',
    notes: [
      'New tile in the Level editor: ink. Stepping onto it costs 1 HP. Plain paper folded onto ink soaks it up and stays ink, so you can\'t just cover it; a wall, plate or other tile does cover it.',
      'Enemies never walk onto ink, but a fold can put them there, and it hurts them too.',
      'The fold preview marks paper that would soak up ink with a droplet.',
      'Level editor on very small phones: the tools sit in three rows that scroll sideways, so the board keeps its size.',
      'Fixed: How to Play from the pause menu opens again.',
    ],
  },
  {
    version: '2.0.2', date: '2026-11-30', pr: 77,
    title: 'What comes next',
    notes: [
      'Planned for the next updates: ink (a hazard paper can\'t cover), tacks (they hold paper in place when you fold), a new enemy, two relics, a third puzzle chapter and Puzzle of the Day streaks.',
    ],
  },
  {
    version: '2.0.1', date: '2026-11-30', pr: 76,
    title: 'Tidy-up after 2.0',
    notes: [
      'Behind the scenes: the game\'s code and notes were tidied after the 2.0 push, and every screen was rechecked on phones, tablets and desktops. Nothing changes in play.',
    ],
  },
  {
    version: '2.0.0', date: '2026-11-30', pr: 75,
    title: 'Foldwork 2.0: Puzzle of the Day',
    notes: [
      'New on the title: Puzzle of the Day. One floor from the game with a spirit, the same for everyone, new each day, with three stars to earn against its par.',
      'With the Level editor, Prove & share and the 12-puzzle campaign, that completes Foldwork 2.0.',
      'The Puzzles screen shows today\'s puzzle above the campaign.',
    ],
  },
  {
    version: '1.7.0', date: '2026-11-30', pr: 74,
    title: 'Puzzle mode',
    notes: [
      'New on the title: Puzzles. Twelve hand-made floors in two chapters (folding and keys, then enemies), outside the run: no relics, no scraps.',
      'Each puzzle has three stars: clear it, use no more folds than par, and take no more turns than par. Clearing one opens the next.',
      'Shared level links now play as puzzles too, with stars to earn.',
    ],
  },
  {
    version: '1.6.0', date: '2026-11-30', pr: 73,
    title: 'Prove & share levels',
    notes: [
      'Level editor: Prove & share asks the solver to find a way through your level. Once it does, you get the par and a link or code to share.',
      'Opening a level link plays it straight away, with the par to beat. Open in editor makes your own copy.',
      'Editor menu: Open a code loads a level someone sent you.',
    ],
  },
  {
    version: '1.5.0', date: '2026-11-30', pr: 72,
    title: 'Level editor',
    notes: [
      'New on the title: Level editor. Paint your own puzzle on the game\'s board (tap, drag or keyboard), with walls, voids, locks, keys, plates, gates, thick paper and every enemy except the Crane.',
      'Pick the size, fold charges and spirit, then Test play it. Your levels save as you go (up to 50).',
      'Sharing levels comes next, once the solver can prove them winnable.',
    ],
  },
  {
    version: '1.4.3', date: '2026-11-30', pr: 71,
    title: 'Groundwork for levels',
    notes: [
      'No change to play yet. Under the hood, levels for the coming editor now exist: a level can be checked, played and written as a short FL- code.',
    ],
  },
  {
    version: '1.4.2', date: '2026-11-30', pr: 70,
    title: 'Plans for 2.0',
    notes: [
      'No change to play. The plan for Foldwork 2.0 is set: a level editor, levels you can share as links once the solver proves them winnable, and a Puzzle mode with stars and a Puzzle of the Day.',
    ],
  },
  {
    version: '1.4.1', date: '2026-11-30', pr: 69,
    title: 'Faster hints',
    notes: [
      'The puzzle solver behind the Hint button runs about a quarter faster, so hints come back sooner on phones.',
    ],
  },
  {
    version: '1.4.0', date: '2026-11-30', pr: 68,
    title: 'Swarm and Foil',
    notes: [
      'Two new endless twists. Swarm adds one more Scrap Mite to each floor. Foil stops you lifting folded flaps back (the Crab never gets it).',
      'Every floor was checked ahead of time with each one on. Where a twist would leave no way to win cleanly, it is off for that floor, and the floor tells you so when it starts.',
    ],
  },
  {
    version: '1.3.0', date: '2026-11-29', pr: 67,
    title: 'Endless records',
    notes: [
      'Stats & History now keeps your deepest endless run: the loop and floor you reached, your spirit and how many twists you held, plus each spirit\'s deepest.',
      'Endless runs show in Recent runs, and their floors, fold kills and Cranes count toward your totals. An endless run never counts as a second win or as a loss.',
    ],
  },
  {
    version: '1.2.0', date: '2026-11-29', pr: 66,
    title: 'Endless twists',
    notes: [
      'Each endless loop now starts with a twist: pick one of three burdens that last the rest of the run. Brittle Paper, No Rest, Glass Heart, Lean Offers, Sharp Teeth and Quiet Spirits.',
      'Every twist you hold earns 2 more paper scraps for each floor you clear, so a deep run with many twists pays well.',
      'Twists show with your relics in the pause menu and on the endless summary. No twist can make a floor impossible.',
    ],
  },
  {
    version: '1.1.0', date: '2026-11-29', pr: 65,
    title: 'Endless: keep folding',
    notes: [
      'Beat the Great Crane and the run summary now offers Keep folding: the same run goes on, loop after loop. Each loop is floors 1 to 9 again, drawn from deeper layouts, with a different Crane arena each time.',
      'Your spirit, relics and HP carry on. Each loop starts on its own screen, where from loop 3 you can End here and keep what you earned.',
      'Endless earns paper scraps for every floor and fold kill after the win, and 25 more for each Crane you beat again. Daily runs still end at the Crane.',
    ],
  },
  {
    version: '1.0.1', date: '2026-11-29', pr: 64,
    title: 'What comes next',
    notes: [
      'No changes to play this time: we planned what comes after 1.0. Next up is Endless: beat the Great Crane and keep folding, deeper each loop, with a new twist to pick every time round.',
    ],
  },
  {
    version: '1.0.0', date: '2026-11-29', pr: 63,
    title: 'Foldwork 1.0',
    notes: [
      'Foldwork is out of testing: this is version 1.0. Nine floors, 36 layouts to find, the Great Crane, five spirits and 24 relics, a daily seed, and play with no connection.',
      'On small phones the pause menu now scrolls, so its top and bottom rows are never cut off.',
      'Play data stays on by default and is anonymous: no accounts, names or emails. You can turn it off any time in Settings > Data, where the Privacy page says what is sent.',
    ],
  },
  {
    version: '0.9.19', date: '2026-11-29', pr: 62,
    title: 'A new spirit: the Heron',
    notes: [
      'Meet the Heron (3 HP, 80 paper scraps in Unlocks): any enemy your fold pins takes 1 damage. Aim your folds at enemies: a pinned Scrap Mite is gone.',
      'Every floor has been checked to still need what it teaches when played as the Heron, and the Great Crane\'s arenas still play fair.',
    ],
  },
  {
    version: '0.9.18', date: '2026-11-29', pr: 61,
    title: 'A new spirit: the Crab',
    notes: [
      'Meet the Crab (3 HP, 60 paper scraps in Unlocks): lifting a flap back along its crease is instant, so enemies don\'t get a turn. Fold over an enemy to pin it, or bridge a gap, then snap the flap back before anyone moves.',
      'Every floor has been checked to still need what it teaches when played as the Crab.',
    ],
  },
  {
    version: '0.9.17', date: '2026-11-29', pr: 60,
    title: 'Planning ahead',
    notes: [
      'No changes to play this time: we set the plan for what comes next. Two new spirits are on the way, then version 1.0.',
    ],
  },
  {
    version: '0.9.16', date: '2026-11-29', pr: 59,
    title: 'Relics list and smarter hints',
    notes: [
      'The pause menu has a Relics page: your spirit and every relic you hold, with what each one does. Handy on a phone, where there is no hover.',
      'The Hint button now considers Pocket Fold\'s one-lane folds, and no longer gets confused by Crease Traps, Folded Shield or Echo Fold when it says a floor can\'t be won.',
    ],
  },
  {
    version: '0.9.15', date: '2026-11-29', pr: 58,
    title: 'A tougher Great Crane for the Frog',
    notes: [
      'Diagonal folds could beat the Great Crane in three turns. All four of its arenas have been reshaped, so it is a real fight with any spirit.',
      'Each arena has an updated hint, and none of them can land a hit on you in your first few moves.',
    ],
  },
  {
    version: '0.9.14', date: '2026-11-29', pr: 57,
    title: 'New floor 8 layouts and Crane arenas',
    notes: [
      'Floor 8 has two new layouts where an enemy holds the plate for you: one fold that drops a Lockjaw and slides a Creaseling onto the plate, and a Card Brute you time your way past.',
      'The Great Crane now fights in one of four arenas: a void seam down the middle, a wall screen that steers where it flies, or a walled roost.',
      'Stats & History now counts 36 layouts to find.',
    ],
  },
  {
    version: '0.9.13', date: '2026-11-28', pr: 56,
    title: 'New layouts for the middle floors',
    notes: [
      'Floor 3 has a new layout with two locks and a key for each, past a Card Brute.',
      'Floor 4 has two: let the Creaseling\'s slide press a plate you can\'t reach, and lift a fold back off a plate it covered.',
      'Floor 5 has two: drop a Paper Wasp through a void and lift the flap to close the hole, and pin two Wasps with the fold that carries you across.',
      'A new hint explains lifting a flap. Stats & History now counts 31 layouts to find.',
    ],
  },
  {
    version: '0.9.12', date: '2026-11-28', pr: 55,
    title: 'More ways into the first floors',
    notes: [
      'Floor 1 has three new layouts: fold sideways across a river, fold the exit over a wide void to you, and pin a Mite with the very fold that carries you across.',
      'Floor 2 has two: ride a plate over the void to its gate, and find your way through two gates, each opened by the plate with its mark.',
      'Each new layout has its own hint, and Stats & History now counts 26 layouts to find.',
    ],
  },
  {
    version: '0.9.11', date: '2026-11-28', pr: 54,
    title: 'Five new floor layouts',
    notes: [
      'Floor 6 has two new layouts: fold a lock onto a walled-in Lockjaw to open it with its own key, and pin a Lockjaw that blocks the only way through, then walk right over it.',
      'Floor 7 has three: let a Spore Bloom\'s Mite hold a plate down for you, drop a Bloom through the void before it can sprout, and beat two Blooms that sprout together.',
      'Each new layout has its own hint, and Stats & History now counts 21 layouts to find.',
    ],
  },
  {
    version: '0.9.10', date: '2026-11-28', pr: 53,
    title: 'Fairer floors, Frog included',
    notes: [
      'Every floor now holds up to diagonal folds: a Frog can\'t skip a floor\'s key, plate or pin with a corner crease any more. A few floors gained thicker card or a moved wall to make that so.',
      'Gentler starts: on the vault with two Mites, the Creaseling relay and the twin Lockjaws, nothing can reach you before you\'ve had a few turns to look around.',
      'A floor layout you haven\'t played before is tagged ✦ New layout when it comes up, and Stats & History counts the layouts you\'ve found.',
    ],
  },
  {
    version: '0.9.9', date: '2026-10-18', pr: 52,
    title: 'Tell us what you think',
    notes: [
      'Send feedback: report a bug or share an idea from Settings › About, or from the pause menu during a floor. It sends even with Share play data off, and waits for a connection if you\'re offline.',
      'New Privacy page in Settings › Data: what Foldwork keeps on your device, what it sends, and what it never collects.',
    ],
  },
  {
    version: '0.9.8', date: '2026-10-16', pr: 50,
    title: 'Less data shared',
    notes: [
      'Play data no longer includes your browser\'s name and version or your time zone. We never used them, so we stopped collecting them.',
    ],
  },
  {
    version: '0.9.7', date: '2026-10-15', pr: 48,
    title: 'Behind the scenes',
    notes: [
      'No changes to play this time: we tidied how Foldwork is built and tested, so updates can come a little faster.',
    ],
  },
  {
    version: '0.9.6', date: '2026-10-15', pr: 47,
    title: 'Play offline',
    notes: [
      'Foldwork now opens and plays with no connection, in the browser or from your home screen, once you\'ve opened it online after this update.',
      'Play data recorded while you\'re offline waits on your device and is sent by itself when you\'re back online. Turning off Settings > Data > Share play data still deletes it.',
      'Updates download in the background and start the next time you open the game.',
    ],
  },
  {
    version: '0.9.5', date: '2026-10-15', pr: 46,
    title: 'The road ahead',
    notes: [
      'No changes to play this time: we wrote down where Foldwork goes after launch, including more floor layouts, a level editor, new paper types and new folds.',
      'Coming soon: Foldwork will open and play with no connection, and send its play data when you\'re back online.',
    ],
  },
  {
    version: '0.9.4', date: '2026-10-15', pr: 45,
    title: 'Out-folding the Crane',
    notes: [
      'The Great Crane\'s folds can be lifted: each of its creases still folded shows a ↺ tag. Fold along it from the other side to lift its flap back off, so the floor doesn\'t pile up until your folds no longer fit.',
      'Each time a void drop tears the Crane into a new phase, the floor unfolds flat again.',
      'Your relics now sit on their own line under your hearts and folds, instead of running off the right edge on phones.',
    ],
  },
  {
    version: '0.9.3', date: '2026-10-15', pr: 44,
    title: 'Smoother folds',
    notes: [
      'The board is drawn once and reused while you drag a fold, watch it fold or see creatures move, so phones and tablets have less to draw each frame.',
    ],
  },
  {
    version: '0.9.2', date: '2026-10-15', pr: 43,
    title: 'Add to your home screen',
    notes: [
      'Foldwork can be added to your home screen or installed as an app, with its own paper icon. It opens full screen, without the browser bar.',
      'Phone and tablet: Share > Add to Home Screen (Safari) or the browser menu > Install app / Add to Home screen (Chrome, Edge).',
    ],
  },
  {
    version: '0.9.1', date: '2026-10-14', pr: 42,
    title: 'Sharing play data',
    notes: [
      'Foldwork now shares anonymous play data (how floors, folds and hints go, and your device type) to help balance the game. No names, accounts or anything you type.',
      'Turn it off any time: Settings > Data > Share play data.',
    ],
  },
  {
    version: '0.9.0', date: '2026-10-14', pr: 41,
    title: 'Hints with diagonal creases',
    notes: [
      'Hint finds a way through again when you can fold diagonally (the Frog, Diagonal Crease). It used to give up on some floors that could still be won.',
      'When Hint does give up, it now says the search ran out, not that there is no way through.',
    ],
  },
  {
    version: '0.8.7', date: '2026-10-14', pr: 40,
    title: 'Restore defaults',
    notes: [
      'Settings > Audio: Restore audio defaults.',
      'Settings > Data: Restore default settings (tap twice). Your runs, progress and play-data choice stay.',
    ],
  },
  {
    version: '0.8.6', date: '2026-10-14', pr: 39,
    title: 'Music you can hear, and this page',
    notes: [
      'The ambient music is louder and its low notes an octave higher, so phone and laptop speakers carry it.',
      'What\'s new: tap the version in Settings to see every update.',
      'The version number now goes up with every update.',
    ],
  },
  {
    version: '0.8.5', date: '2026-10-14', pr: 38,
    title: 'Fits every screen',
    notes: ['Menus and the board line up on phones, tablets and desktops, in both orientations.', 'Hint cards no longer cover the board.', 'Easier-to-read buttons in every palette.'],
  },
  {
    version: '0.8.4', date: '2026-10-14', pr: 37,
    title: 'Paper and shadows',
    notes: ['Paper grain, soft shadows under folds and creatures, and smoother folds.', 'A small screen shake when you are hit (Settings can turn it off).'],
  },
  {
    version: '0.8.3', date: '2026-10-14', pr: 36,
    title: 'Playtest fixes',
    notes: ['Fold a flap back along its crease to lift it.', 'Paper Wasps can see you when you stand higher.', 'The top bar no longer slides under the address bar.'],
  },
  {
    version: '0.8.2', date: '2026-10-14', pr: 35,
    title: 'Ambient music',
    notes: ['A gentle generated soundtrack on every screen, darker on the boss floor.'],
  },
  {
    version: '0.8.1', date: '2026-10-14', pr: 34,
    title: 'Sound effects',
    notes: ['Folds, hits, doors and more make sounds, all made in code.', 'Settings > Audio: master, music and effects volumes, and mute.'],
  },
  {
    version: '0.7.5', date: '2026-10-14', pr: 33,
    title: 'Stats & History',
    notes: ['A record of your runs, wins, best run and dailies.', 'Settings > Data: Reset progress.'],
  },
  {
    version: '0.7.4', date: '2026-10-14', pr: 32,
    title: 'Daily Seed',
    notes: ['The same run for everyone, every day.'],
  },
  {
    version: '0.7.3', date: '2026-10-14', pr: 31,
    title: 'Nine more relics',
    notes: ['24 relics in all, with rarities: pins, tape, traps, the Rewind Charm and more.'],
  },
  {
    version: '0.7.2', date: '2026-10-14', pr: 30,
    title: 'Unlocks',
    notes: ['Spend paper scraps on spirits, relics and palettes.'],
  },
  {
    version: '0.7.1', date: '2026-10-14', pr: 29,
    title: 'Paper scraps',
    notes: ['Every run earns paper scraps, kept between runs.'],
  },
  {
    version: '0.6.12', date: '2026-10-14', pr: 28,
    title: 'Run summary',
    notes: ['A summary at the end of every run, won or lost.'],
  },
  {
    version: '0.6.11', date: '2026-10-14', pr: 27,
    title: 'The Crane fights back',
    notes: ['The Great Crane\'s later phases: minions and double creases.'],
  },
  {
    version: '0.6.10', date: '2026-10-14', pr: 26,
    title: 'Save codes and challenges',
    notes: ['Move a run to another device with a save code.', 'Challenge a friend to your run with a link.'],
  },
  {
    version: '0.6.9', date: '2026-10-14', pr: 25,
    title: 'Fairer fights',
    notes: ['Lockjaw warns before it bites.', 'Resting heals 2 HP, and a floor cleared without damage gives 1.'],
  },
  {
    version: '0.6.8', date: '2026-10-13', pr: 24,
    title: 'Fold history',
    notes: ['A list of your folds in the pause menu: peek at the board before each, or rewind.'],
  },
  {
    version: '0.6.7', date: '2026-10-13', pr: 23,
    title: 'Crease marks',
    notes: ['Numbered marks show where you folded.', 'Optional tap to confirm each fold.'],
  },
  {
    version: '0.6.6', date: '2026-10-13', pr: 22,
    title: 'Back button',
    notes: ['The phone or browser Back button goes back in the game.'],
  },
  {
    version: '0.6.5', date: '2026-10-13', pr: 21,
    title: 'New menus',
    notes: ['A new title screen, a Settings screen and a pause menu.'],
  },
  {
    version: '0.6.4', date: '2026-10-13', pr: 20,
    title: 'Hints and restarts',
    notes: ['A Hint button that nudges, shows a next step, or says when a floor can\'t be won.', 'Restart Floor.'],
  },
  {
    version: '0.6.3', date: '2026-10-12', pr: 19,
    title: 'Continue your run',
    notes: ['Runs save as you play; Continue picks up where you left off.', 'Share Foldwork from the title.'],
  },
  {
    version: '0.6.2', date: '2026-10-12', pr: 18,
    title: 'The boss floor',
    notes: ['Floor 9: the Great Crane\'s arena. It warns where it will crease next.'],
  },
  {
    version: '0.6.1', date: '2026-10-12', pr: 17,
    title: 'The Great Crane',
    notes: ['The boss arrives: it creases the floor in strips.'],
  },
  {
    version: '0.5.5', date: '2026-10-12', pr: 16,
    title: 'Link preview',
    notes: ['Shared links show a Foldwork preview card.'],
  },
  {
    version: '0.5.4', date: '2026-10-12', pr: 15,
    title: 'Floors 5 and 8',
    notes: ['Two floors that mix every enemy and tile so far.'],
  },
  {
    version: '0.5.3', date: '2026-10-12', pr: 14,
    title: 'Lockjaw and Spore Bloom',
    notes: ['Two new enemies, and floors 6 and 7.'],
  },
  {
    version: '0.5.2', date: '2026-10-12', pr: 13,
    title: 'Creaseling',
    notes: ['A new enemy that slides along your creases toward you, and floor 4.'],
  },
  {
    version: '0.5.1', date: '2026-10-12', pr: 12,
    title: 'Wasps and Brutes',
    notes: ['Paper Wasp and Card Brute join the dungeon.', 'The Wax Coat relic.'],
  },
  {
    version: '0.4.3', date: '2026-10-12', pr: 11,
    title: 'Spirits',
    notes: ['Choose a spirit for each run: Fox, Frog or Turtle.', 'Diagonal creases.'],
  },
  {
    version: '0.4.2', date: '2026-10-12', pr: 10,
    title: 'Relic choices',
    notes: ['Pick a relic after each floor: 13 relics to find.'],
  },
  {
    version: '0.4.1', date: '2026-10-12', pr: 9,
    title: 'Runs',
    notes: ['Floors link into a run, and relics change how folds work.'],
  },
  {
    version: '0.3.2', date: '2026-10-12', pr: 8,
    title: 'First floors',
    notes: ['Floors 1 to 3, each one provably solvable.', 'Tutorial hints.'],
  },
  {
    version: '0.3.1', date: '2026-10-12', pr: 7,
    title: 'Puzzles',
    notes: ['Keys, locks, pressure plates, gates and the stairs out.'],
  },
  {
    version: '0.2.2', date: '2026-10-12', pr: 6,
    title: 'Scrap Mites',
    notes: ['The first enemy. Fold paper onto it to pin it, or fold it into the void.'],
  },
  {
    version: '0.2.1', date: '2026-10-12', pr: 5,
    title: 'Turns',
    notes: ['Move, bump and wait; folds cost charges.'],
  },
  {
    version: '0.1.3', date: '2026-10-12', pr: 4,
    title: 'Fold animation',
    notes: ['Folds animate, with animation speed and reduced motion settings.'],
  },
  {
    version: '0.1.2', date: '2026-10-12', pr: 3,
    title: 'Drag to fold',
    notes: ['Drag across the floor to fold it, with a live preview. Keyboard folds too.'],
  },
  {
    version: '0.1.1', date: '2026-10-12', pr: 2,
    title: 'Folding',
    notes: ['The folding rules behind everything.'],
  },
  {
    version: '0.0.1', date: '2026-10-12', pr: 1,
    title: 'First sheet',
    notes: ['A paper board on the screen.'],
  },
]);

/** The game's version: the newest entry's. */
export const LATEST_VERSION = CHANGELOG[0].version;

/** Compare two 'a.b.c' versions: negative, 0 or positive. */
export function compareVersions(a, b) {
  const pa = String(a).split('.').map(Number);
  const pb = String(b).split('.').map(Number);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    const d = (pa[i] || 0) - (pb[i] || 0);
    if (d) return d;
  }
  return 0;
}

/** The entries newer than `seen` (a version, or null: none are new). */
export function newSince(seen) {
  if (!seen) return [];
  return CHANGELOG.filter((e) => compareVersions(e.version, seen) > 0);
}

/**
 * The version a player has seen What's new up to, at startup. `stored` is
 * the saved one (or null); a player with no saved one who has played
 * before (`returning`) predates the page, so the newest entry is new to
 * them. A new player has nothing new.
 */
export function startingSeen(stored, returning) {
  if (typeof stored === 'string' && /^\d+\.\d+\.\d+$/.test(stored)) return stored;
  return returning && CHANGELOG[1] ? CHANGELOG[1].version : LATEST_VERSION;
}

/** '2026-10-14' → 'Oct 14, 2026' (fixed English, no locale or time zone). */
export function dateText(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}
