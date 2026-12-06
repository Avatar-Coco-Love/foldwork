# Foldwork — Content (Draft 1)

All content is data-driven (plain JS objects). Numbers are starting values for tuning. **[OPEN]** items await design input.

## Run structure
- 8 floors, then the boss floor (9 total).
- Floors 1–2 are gentle (single mechanic each). Complexity ramps each floor.
- After each floor (not the boss): choose 1 of 3 relics. Floors 4 and 7 also offer a rest option (heal 2 HP) as a 4th choice.
- A floor cleared without taking damage heals 1 HP (never over max).
- Board sizes: F1–2: 5x5, F3–5: 6x6, F6–8: 7x7, Boss: 7x7 special arena.
- That is a Short Run. Long Fold (3.0.0, open after the first Great Crane
  win; `core/acts.js`) is three acts of 6 floors and a boss (21 in all): Paper, Foil
  (the Great Crane again) and Card (the Grand Mantis), each drawing the
  templates of its material (docs/02 "Materials"; spec docs/08-roadmap.md
  "Acts (D3)").
- Fold charges per floor: set by the floor template. Most have 2, f5-press and f5-sink have 3, the boss arenas 7 (H3, 2.8.1: was "starts at 3, 2–4", the pre-launch plan). Editor levels default to 3.

## Floor progression (introductions)
| Floor | New element | Enemy introduced |
|---|---|---|
| 1 | Folding basics, bridging a void | Scrap Mite |
| 2 | Pressure plates | Paper Wasp |
| 3 | Keys and locks | Card Brute |
| 4 | Combined plate + key puzzles | Creaseling |
| 5 | Pinning and stranding enemies as the intended solution; ink (f5-blot, 2.4) | (mix) |
| 6 | Guarded keys; tacks (f6-tacked, 2.4) | Lockjaw |
| 7 | Time pressure from spawners; more ink (f7-inkwell) | Spore Bloom; Paper Moth (f7-moat, 2.6) |
| 8 | Everything mixed, tight charges | (mix; a second Moth floor, f8-roll, 2.8) |
| 9 | Boss: The Great Crane | Great Crane |

## Enemies (8: seven at launch, the Paper Moth since 2.6)
| Enemy | HP | Behavior | Fold interaction |
|---|---|---|---|
| Scrap Mite | 1 | Moves 1 tile toward the player each turn; bumps to attack for 1. | Standard. Easily pinned or stranded. |
| Paper Wasp | 1 | Stationary. Hits the player for 1 if in clear line (row/column) within 4 tiles. | A layer stacked over its line of sight (a stack taller than its own, between it and the player), a wall or another creature blocks the shot. Standing on a taller stack doesn't hide the player. Fold it away from line, or pin it, to disarm. |
| Card Brute | 3 | Moves every other turn toward the player (rests first); hits for 1. | **Cannot be pinned** (too heavy): a fold can't land on it, except a void sheet, which drops it. It can still be stranded. |
| Creaseling | 2 | After any fold, it slides along the crease line toward the player (up to 3 tiles): in its own lane, parallel to the crease, stopping before anything it can't stand on, any creature or you. The slide replaces its step and never hits. Otherwise moves like a Mite. | Fold-aware. Counter it by choosing creases that move it away from you; the fold preview shows each slide as a dashed arrow. Pinned, it can't slide. |
| Lockjaw | 2 | Stationary guard. When the player comes next to it (not diagonal) it opens its jaws (a warning, no bite); if the player is still next to it after their next action, it bites for 1, and keeps biting while they stay. Its jaws shut when the player leaves (or it's pinned). Holds a key, dropped where it dies; if it falls, the key lands on the nearest free tile. | Drop it into a void with a fold to take its key without a fight, or fold it and a lock together (either on top) to open the lock with its key. |
| Spore Bloom | 2 | Stationary; never attacks. Spawns a Scrap Mite every 3 turns on the free adjacent tile closest to the player (a countdown on the Bloom; a dashed ring marks the spot). | Stranding (no walkable path to the player) or pinning pauses its countdown. Pressure to solve quickly. |
| Paper Moth (2.6) | 1 | Moves like a Scrap Mite, but **flies**: voids and ink are footing for it (no ink damage), and it crosses a gap of empty cells (paper folded away) in one move to the next sheet, never onto the player. | A void folded onto it can't drop it: it rises onto the void (↑ in the fold preview), unless that void carries a creature, which pins it. Pin it under paper or bump it; walls and the board edge can still strand it. First on floor 7 (f7-moat) and Puzzle chapter 4. |

## Boss: The Great Crane (floor 9)
A giant paper crane that refolds the arena itself. The player must out-fold it.
- 6 HP total, 3 phases (2 HP each). 7x7 arena with voids at the edges.
- **Telegraphed crease:** every 2 turns the Crane marks a crease line on the board (visible warning). On the next beat it executes the fold, stacking one side onto the other.
- The player can pre-empt by folding first to change what the Crane's fold does, or to pin the Crane under a layer.
- Damage comes only from folds that drop a void onto it (2 each). A bump deals no damage; it only startles the Crane, which flies off (6a, user's choice: with bump damage, dodging its telegraphed folds and bumping won without a single fold).
- **Phase 1:** single telegraphed folds, no minions.
- **Phase 2:** spawns Scrap Mites on its fold; its folds carry minions with them. (6b: 1 Mite per fold on the landed strip, at most 2 alive, plus 1 on entering phases 2 and 3; minions ride its strips like any creature.)
- **Phase 3:** telegraphs two creases at once; the arena shrinks as edges fold under. (6b: both fold in order on the next beat, numbered 1 and 2; at most 1 swat damage per beat; the shrinking comes from the strips themselves.)
- **Lifting its flaps** (9d): each crease it folded that is still down shows a ↺ tag; folding that line from the other side lifts its flap back (the general flap-lifting rule), so its folds never have to pile the arena up.
- **Fresh sheet** (9d): each hit that starts a new phase lays the arena flat again, as it began; creatures stay on their tiles (or the nearest open one).
- **[OPEN]** Further balance and arena templates; to be tuned in playtests (arena: 7 fold charges since 6b).

## Boss: The Grand Mantis (Long Fold, act 3)
A card mantis that never folds: its blades cut new score lines into the card (B1, 2.15.0; spec docs/08-roadmap.md "Act 3 boss (B0)", decisions OPEN-QUESTIONS "Act 3 boss (B0)" and "Grand Mantis (B1)").
- 6 HP total, 3 phases (2 HP each). Two 7x7 card arenas, `f9-mantis` (the hall) and `f9-thicket` (wall pillars), 7 charges, no voids, no exit; you start in a nook.
- **Wake:** it rests for its first 2 enemy phases.
- **Mark and cut:** it marks the straight line between you and it (the crease bordering your cell on its side, along the axis where you are farther apart; ties across rows), drawn as a sawtooth with teeth on every tile it touches. Next beat it cuts it: 1 damage (a blockable hit) to everything on top of a tile touching the line. One step away dodges it.
- **Cuts are scores:** a cut folds like a scored line (either side), at most 3 at once (a fourth heals the oldest). Drawn solid, with a slit at each end.
- **Damage:** only a fold along one of its own cuts that lands paper on it (2 each); the cut tears through (spent) and it leaps away to the free tile farthest from you. Other folds landing on it: it slices through and stands on top. A rider landing on it pins it. Bumps are parried (no damage, no flight).
- **Phase 2:** on each mark it tags the oldest cut that could reach it (a wave at both ends) and smooths it away on the cut beat: one action to use it.
- **Phase 3:** it cuts every turn (cut, then mark the next line at once).
- **Fresh sheet:** each hit that starts a new phase lays the card flat as it began, and every cut heals.
- Sounds: `whet` (mark), `slit` (cut), `parry`, `smooth`; the hit is `tear`. Stats: "Grand Mantis beaten".

## Spirits (starting characters)
| Spirit | HP | Perk |
|---|---|---|
| Fox | 3 | Starts each floor with +1 fold charge. |
| Frog | 2 | Diagonal creases unlocked from the start. |
| Turtle | 4 | Can undo the last two folds for free instead of one. |
| Crab | 3 | Lifting a flap back is instant: enemies don't get a turn (S1). |
| Heron | 3 | An enemy your fold pins takes 1 damage (S2; OPEN-QUESTIONS "Heron rework"). |

- Fox is available from the start; Frog and Turtle unlock early using paper scraps (cheap).
- Crab (60 scraps) and Heron (80) are the two new spirits (S0, OPEN-QUESTIONS "New spirits"); Rabbit (free first step) and Koi (Scout's Eye) stay ideas.

## Fold verbs (D5; 3.4.0-3.6.0)
Picked with the spirit (any spirit, one verb or Plain), once per floor at a charge and a turn. Rules in docs/02 "Fold verbs"; data in `core/verbs.js`. (H5: added.)

| Verb | Cost | Perk |
|---|---|---|
| Tuck ⤓ | 40 | The folding side slides under the other side: nothing is covered, riders are pinned beneath. Off on f3-vault, f4-relay, f4-gatehouse, f6-drop (and their copies). |
| Flip ⇅ | 50 | Each moved stack lands upside down: buried paper comes to the top. |
| Pleat ⇶ | 60 | The side shifts one step across the crease instead of mirroring (straight creases). |

Tutorial lesson 11 lends each verb in turn.

## Relics (26)
**Fold relics (10)**
1. Extra Crease: +1 fold charge per floor.
2. Diagonal Crease: diagonal creases unlocked.
3. Sharp Edge: pinned creatures take 1 damage.
4. Thick Paper: max stack height +1.
5. Echo Fold: your first fold on each floor takes no turn (enemies don't act). (Built this way in 7c; the plan was "fold twice in a turn".)
6. Recycled Crease: refund 1 charge when a fold pins, strands, or kills an enemy.
7. Crease Trap: creases spike the cells beside them for 2 turns; enemies stepping on take 1 damage.
8. Pocket Fold: fold only a single row or column strip.
9. Spring Crease: free undo works on the last 2 folds.
10. Sticky Tape: pinned enemies stay pinned 2 extra turns after unfolding.

**Defense relics (7)**
11. Paper Heart: +1 max HP and heal 1.
12. Laminate: ignore the first hit each floor.
13. Soft Landing: once per run, survive a fall into a void (return to previous tile, take 1 damage).
14. Folded Shield: after a fold, the next hit this turn cycle is negated.
15. Mender: heal 1 HP after every 2 floors.
16. Wax Coat: ranged attacks (Wasp) deal no damage to you.
- Blotting Paper (2.4, F1): ink never hurts you (common).

**Utility relics (9)**
17. Scout's Eye: after previewing a fold, enemy next moves are shown.
18. Master Key: the first lock on each floor opens automatically.
19. Lucky Scrap: +50% paper scraps at the end of a run.
20. Compass: shows the exit tile even when buried under layers.
21. Paper Cut: bump attacks deal +1 damage against enemies on stacked tiles.
22. Rewind Charm: once per run, undo one full turn.
23. Heavy Stamp: a pressure plate you step off stays triggered for 3 turns.
24. Origami Luck: relic choices show 4 options instead of 3.
- Wet Ink (2.4, F1): an enemy hurt by ink takes 1 more damage (uncommon).

- Rarity: common/uncommon/rare (12/8/4; 13/9/4 with F1's two). Rarity affects offer weights, not raw power. Assignments (7c, provisional until Phase 9 playtests) are in OPEN-QUESTIONS "Relic rarities"; how the 7c relics play (Sticky Tape works on undo, Pocket Fold is a mode, and so on) is in OPEN-QUESTIONS "The last 9 relics".
- Unlocks: 12 relics available at the start; 12 unlock with paper scraps (14 since F1: the ink relics are bought too) (lists: OPEN-QUESTIONS "Unlocks shop").

## Tiles and twists (2.x)
- Ink (2.1) and Tack (2.2) tiles: rules in `docs/02-core-mechanics.md`,
  data in `core/tiles.js`. Floors that use them are in the table above.
- Materials (2.9): Paper, Foil and Card (docs/02). Puzzle chapter 5 and
  the Long Fold acts use them; templates carry `material` and `scores`
  (`core/floors.js`, `core/materials.js`).
- Endless twists (1.x, 8 of them) are data in `core/twists.js`; their
  design is in `docs/08-roadmap.md` (endless) and OPEN-QUESTIONS-RESOLVED.

## Meta-progression: paper scraps
- Earn scraps per run: per floor cleared, per enemy defeated by fold (bonus), and a boss-clear bonus.
- Spend on: unlocking relics, spirits (Frog, Turtle, Crab, Heron), and cosmetic palette variants.
- No permanent stat upgrades. Unlocks add variety only.
- Earn (7a): 5 per floor cleared, 2 per enemy killed by a fold, 25 for the boss. Lost runs keep their scraps. Endless adds 2 per floor per twist and a bonus for beating the Great Crane again (`core/scraps.js`).
- Costs (7b): relics common 40 / uncommon 70 / rare 120; palettes 50 (Paper, Night Ink, High Contrast free; Kraft and Blueprint in the shop); Frog 30, Turtle 50, Crab 60, Heron 80. Tune in Phase 9.
- A run offers only relics the player owned when it started; challenge (and daily) runs offer every relic.
