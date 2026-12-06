// Floor templates and seeded generation (docs/03 floor progression, docs/05
// floor generation). Pure; no DOM.
//
// A template is plain data:
//   {
//     id, floor,      unique id; the floor number it is used on
//     weight,         pick weight among the floor's templates (default 1)
//     charges,        fold charges
//     rows,           parseMap rows (core/maps.js legend): the top layer
//     under,          optional layer grids beneath `rows`, bottom first
//                     (parseMap `under`); 3-high stacks pin the layout down
//     transforms,     MAP_TRANSFORMS ids a variant may use (default ['id'])
//     vary,           { symbol: [symbol, ...] }: each cell with that symbol
//                     becomes one of the choices (seeded, per cell)
//     enemies,        [{ kind, count }]: placed on `?` anchors (seeded);
//                     unused anchors stay plain floor
//     needs,          what the floor teaches, as NEEDS ids: without it the
//                     floor must be unsolvable ('fold', 'key', 'plate',
//                     'pin')
//     checkAtRuntime, solve each rolled variant before showing it (see below)
//     line,           optional stored winning line (core/replay.js codes) for
//                     a floor too big to solve (the boss arena): checkFloor
//                     replays it instead of searching. One variant only.
//     hints,          tutorial hint ids (core/hints.js) shown on this floor
//     tip,            the Hint button's first level: a written nudge for
//                     this floor (core/hintLine.js)
//     material,       optional (absent: 'paper'): a MATERIAL_DEFS id
//                     (core/materials.js; A2). Its rules are part of the
//                     floor (buildFloor), so every proof plays by them.
//                     Only Long Fold acts of that material draw it (actPlan,
//                     core/acts.js): Short Runs, endless and act 1 stay paper
//     scores,         card's scored lines, score keys for `rows` as drawn;
//                     each variant's transform maps them (transformScores)
//     layout,         a material copy's paper template id (A3): the same
//                     layout, so it counts once (core/layouts.js)
//   }
//
// Validation (docs/05: every floor is proven solvable before it is shown).
// Variants are finite (transforms × choices × anchor picks), so the tests
// enumerate every variant of every template with allVariants() and prove
// each solvable and each `needs` essential. That is the "precomputed"
// route: generateFloor() can then hand out any variant without searching,
// which keeps floor start instant on phones. A template whose variants are
// too many to enumerate sets `checkAtRuntime`, and generateFloor() solves
// each roll (capped by RUNTIME_SOLVE) and rerolls up to MAX_ATTEMPTS times,
// falling back to the base layout.

import { parseMap, transformRows, toGrid } from './maps.js';
import { createFloorState } from './turn.js';
import { creatureDef } from './creatures.js';
import { solve } from './solver.js';
import { replay, decodeAction } from './replay.js';
import { TILE, ITEM } from './tiles.js';
import { createRng, fork, pick, pickWeighted, nextInt, shuffle } from './rng.js';
import { DEFAULT_MATERIAL, materialDef, materialRules, transformScores } from './materials.js';
import { materialHints } from './hints.js';

export const MAX_ATTEMPTS = 6;

/** Solver caps for checking a floor while the player waits for it. */
export const RUNTIME_SOLVE = Object.freeze({ maxStates: 3000, maxTurns: 30 });

/** Layers `thick()` adds beneath a marked cell: 1 top + 2 = a 3-high stack. */
const THICK = 2;

// The paper templates (Short Runs, endless, act 1). FLOOR_TEMPLATES below
// adds the foil ones (A3).
const PAPER_TEMPLATES = [
  // Floor 1: folding basics. The void row cuts the board in two: fold one
  // half over it to bridge the gap, or ride the paper across. One Mite
  // waits on the far side.
  {
    id: 'f1-bridge',
    floor: 1,
    charges: 2,
    rows: [
      '? . E . ?',
      '. . . . .',
      'o o o o o',
      '. . . . .',
      '. . @ . .',
    ],
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold'],
    tip: 'The void splits the floor. Drag across the board so one half folds over it: folded paper covers a void, and you can walk across.',
    hints: ['fold-drag', 'fold-bridge', 'mite-bump', 'undo'],
  },
  // Floor 1 (9h2): the river. The void runs top to bottom, so the crease
  // does too: fold your side over sideways and ride it to the far bank.
  {
    id: 'f1-river',
    floor: 1,
    charges: 2,
    rows: [
      '. . o ? E',
      '. . o . .',
      '. . o . .',
      '. . o . ?',
      '@ . o . .',
    ],
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold'],
    tip: 'The void runs top to bottom, so fold sideways. Walk up to the exit\'s row, then drag from your side across the void: the paper you stand on folds over it and carries you to the far bank.',
    hints: ['fold-drag', 'fold-bridge', 'pin', 'mite-bump', 'undo'],
  },
  // Floor 1 (9h2): the ferry. A wide void, two rows deep, keeps the exit
  // away. Folding the exit's side down brings the exit to you: tiles ride
  // the paper too. (Riding your own rows up works as well.)
  {
    id: 'f1-ferry',
    floor: 1,
    charges: 2,
    rows: [
      '? . E . ?',
      'o o o o o',
      'o o o o o',
      '. . . . .',
      '. . @ . .',
    ],
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold'],
    tip: 'You don\'t have to go to the exit: bring it to you. Drag from the exit\'s row down across the void. The top rows fold over it, and the exit rides the paper down to land right in front of you.',
    hints: ['fold-drag', 'fold-bridge', 'mite-bump', 'undo'],
  },
  // Floor 1 (9h2): the squash. The Mite waits across the void, by the
  // exit. Ride your two rows up over the void: they land on the Mite's row
  // and pin it. The exit is thick card, so it can't be folded down to you
  // (that's f1-ferry's lesson).
  {
    id: 'f1-squash',
    floor: 1,
    charges: 2,
    rows: [
      '# . E . #',
      '. ? . ? .',
      'o o o o o',
      '. . . . .',
      '. . @ . .',
    ],
    under: thick([
      '_ _ X _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold'],
    tip: 'Drag from your own tile up across the void\'s edge: your two rows fold over it, carry you across, and land on the Mite\'s row. Paper folded onto a Mite pins it, so it can\'t bite. Then step into the exit.',
    hints: ['fold-drag', 'fold-bridge', 'pin', 'thick-stack', 'mite-bump', 'undo'],
  },
  // Floor 2: pressure plates. The exit and its gate are thick card (3
  // high), so no fold can move them or cover the gate: the way in is
  // through the gate while the plate beside it is held. Cross the void
  // first. Two Mites to pin or squash.
  {
    id: 'f2-plate',
    floor: 2,
    charges: 2,
    rows: [
      'E a 1 . ?',
      '# # . . .',
      '. . . . .',
      'o o o o o',
      '? . @ . .',
    ],
    under: thick([
      'X X _ _ _',
      'X X _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 2 }],
    needs: ['fold', 'plate'],
    tip: 'Cross the void by riding the fold: drag from your own tile up across the void\'s edge. Your row folds over the void and carries you with it. Then step onto the plate and straight into the gate: it can\'t close while you stand in it.',
    hints: ['plate-gate', 'thick-stack', 'pin', 'pinned-self'],
  },
  // Floor 2 (alternate): plates plus the Paper Wasp. The same thick exit
  // and gate, but a Wasp watches the way up from row 2. Walking straight in
  // takes a sting; folding the doubled row on up onto its row pins it and
  // gets you through clean. (No anchor beside the way up since playtest
  // round 2: a Wasp sees you on a taller stack too, and one there can't be
  // passed clean with two charges.)
  {
    id: 'f2-wasp',
    floor: 2,
    charges: 2,
    rows: [
      'E a 1 . .',
      '# # . . .',
      '. . . ? ?',
      'o o o o o',
      '. . @ . .',
    ],
    under: thick([
      'X X _ _ _',
      'X X _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'wasp', count: 1 }],
    needs: ['fold', 'plate'],
    tip: 'Ride your row across the void: drag from your own tile up across its edge. The Wasp watches the way up, so before you climb, fold your row on up onto the Wasp\'s row: paper folded onto it pins it, and a pinned Wasp can\'t sting.',
    hints: ['wasp-sting', 'plate-gate', 'thick-stack'],
  },
  // Floor 2 (9h2): the raft. The plate is on your side, the gate across
  // the void (thick card, with the exit). Stand on the plate and fold its
  // column over the void: you and the plate ride over to the gate together,
  // and it stays pressed under you.
  {
    id: 'f2-raft',
    floor: 2,
    charges: 2,
    rows: [
      '. E a o 1',
      '# # # o .',
      '? . . o .',
      '. . . o .',
      '. ? . o @',
    ],
    under: thick([
      '_ X X _ _',
      'X X X _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
    ]),
    transforms: ['id', 'flipV'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'plate'],
    tip: 'The plate is on your side and the gate is across the void. Stand on the plate, then fold your column over the void: the plate rides along with you, right beside the gate, and stays pressed. Step into the gate, then the exit.',
    hints: ['plate-gate', 'thick-stack', 'mite-bump', 'pin'],
  },
  // Floor 2 (9h2): two marks. Two plates, two gates: each plate opens only
  // the gate with its mark. Plate 2 lets you into the room, plate 1 inside
  // it opens the way to the exit. Everything but the plates is thick card.
  {
    id: 'f2-marks',
    floor: 2,
    charges: 2,
    rows: [
      '. 1 a E #',
      '# b # # #',
      '. 2 . ? ?',
      'o o o o o',
      '. . @ . .',
    ],
    under: thick([
      '_ _ X X X',
      'X X X X X',
      '_ _ _ _ _',
      '_ _ _ _ _',
      '_ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'plate'],
    tip: 'Each plate opens only the gate with the same mark (the shape in its corner). Ride your row over the void, stand on the triangle plate and step into the triangle gate: it can\'t close on you. Inside, the dot plate opens the dot gate to the exit.',
    hints: ['plate-gate', 'thick-stack', 'mite-bump', 'pin'],
  },
  // Floor 3: keys and locks. A thick wall with one lock splits the board.
  // Bridge the void to reach the key, then walk it to the lock. 9g: the
  // exit row is thick card too, so no diagonal crease can carry the exit
  // over the wall; the Mites wait across the void (they used to start
  // beside the key and could hit twice before the first fold).
  {
    id: 'f3-vault',
    floor: 3,
    charges: 2,
    rows: [
      '% . . E . %',
      '# # L # # #',
      '? . . . . ?',
      'o o o o o o',
      '. . k . . .',
      '. . . @ . .',
    ],
    under: thick([
      'X X X X X X',
      'X X _ X X X',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    vary: { '%': ['.', '#'] },
    enemies: [{ kind: 'mite', count: 2 }],
    needs: ['fold', 'key'],
    tip: 'Pick up the key on your side first: the Mites can\'t cross until you bridge. Then ride your row across the void (drag from your tile up across its edge); paper landing on a Mite pins it. Walk the key into the lock.',
    hints: ['key-lock', 'thick-stack'],
  },
  // Floor 3 (alternate): the key is across the void at the top. Fold it
  // over to your side, then carry it down to the lock in the thick wall.
  // 9g: the lock and the exit row are thick card as well, so a diagonal
  // crease can't cover the lock or swing the exit out from behind it.
  {
    id: 'f3-ferry',
    floor: 3,
    charges: 2,
    rows: [
      'k . . . . ?',
      'o o o o o o',
      '. . . . # .',
      '? # . @ . .',
      '# # # # L #',
      '. E . . . .',
    ],
    under: thick([
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ X _ _ _ _',
      'X X X X X X',
      'X X X X X X',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'You don\'t have to cross for the key. Fold the top row down over the void and the key rides along with the paper. Then carry it down to the lock.',
    hints: ['key-lock', 'key-fold', 'thick-stack'],
  },
  // Floor 3 (alternate): the Card Brute waits by the lock across the void.
  // The quick bridge (fold the bottom two rows up) would land on it, and
  // it's too heavy to pin, so the bridge takes two folds; then slip past
  // it while it rests. 9g: thick exit row, as on f3-vault.
  {
    id: 'f3-brute',
    floor: 3,
    charges: 2,
    rows: [
      '. . . E . .',
      '# # L # # #',
      '. ? . . ? .',
      'o o o o o o',
      '. . k . . .',
      '. . . @ . .',
    ],
    under: thick([
      'X X X X X X',
      'X X _ X X X',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'brute', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'The quick bridge would land on the Card Brute, and it\'s too heavy to pin. Bridge in two folds instead: the bottom row up, then the doubled paper over the void. Slip past the Brute while it rests.',
    hints: ['brute-heavy', 'key-lock', 'thick-stack'],
  },
  // Floor 3 (9h3): two locks, a key for each. The key on your side opens
  // the room's lock; the second key waits inside it, for the exit's lock.
  // The Card Brute stands on the far bank where the bridge lands: ride
  // over a little way off from it and slip into the room while it rests.
  // Everything but the room and the far bank is thick card, so no fold
  // can carry the exit, or you, past either lock.
  {
    id: 'f3-locks',
    floor: 3,
    charges: 2,
    rows: [
      '# # # # E #',
      '# k . . L #',
      '# # L # # #',
      '. . . ? . ?',
      'o o o o o o',
      '. @ . k . .',
    ],
    under: thick([
      'X X X X X X',
      'X _ _ _ X X',
      'X X X X X X',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'brute', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'Each key opens one lock. Pick up the key on your side and ride your row over the void, landing away from the Brute. Open the room\'s lock, take the key inside, and carry it to the exit\'s lock.',
    hints: ['key-lock', 'brute-heavy', 'thick-stack'],
  },
  // Floor 4: plate + key, with the Creaseling. The exit row is thick card:
  // exit, lock and gate in a line with the plate beside the gate. Cross
  // the void for the key, then hold the plate, slip through the gate and
  // unlock the exit. Every fold makes the Creaseling slide along the
  // crease toward you, so pick creases that leave it behind. 9g: every
  // anchor is across the void (the one on your side could hit you before
  // your first fold).
  {
    id: 'f4-relay',
    floor: 4,
    charges: 2,
    rows: [
      '? . . k . ?',
      '. . ? . . .',
      'o o o o o o',
      '. . . . . .',
      '# # # . . .',
      'E L a 1 @ .',
    ],
    under: thick([
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      'X X X _ _ _',
      'X X X _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'creaseling', count: 1 }],
    needs: ['fold', 'key', 'plate'],
    tip: 'Bring the key to you: fold the top row down, then fold again so it lands on the void row within reach. Then stand on the plate, step into the gate and unlock the exit. Each fold slides the Creaseling toward you, so watch where it ends up.',
    hints: ['creaseling-slide', 'plate-gate', 'key-lock', 'thick-stack'],
  },
  // Floor 4 (alternate): the order flips. The plate sits behind the lock,
  // so the key comes first: fetch it from the far corner, open the lock,
  // then stand on the plate and step through the gate to the exit.
  {
    id: 'f4-gatehouse',
    floor: 4,
    charges: 2,
    rows: [
      'k . . ? . .',
      '. . . . . ?',
      'o o o o o o',
      '. . ? . . .',
      '# # # # . .',
      'E a 1 L . @',
    ],
    under: thick([
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      'X X X X _ _',
      'X X X X _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'creaseling', count: 1 }],
    needs: ['fold', 'key', 'plate'],
    tip: 'Fold the far rows down over the void, twice, to bring the key within reach. The plate is behind the lock this time: open the lock first, then hold the plate and step into the gate.',
    hints: ['creaseling-slide', 'key-lock', 'plate-gate', 'thick-stack'],
  },
  // Floor 4 (9h3): the pen. The plate is shut in the Creaseling's pen,
  // out of your reach; the gate under it is the only way to the lock.
  // Every fold slides the Creaseling along the crease toward you, so
  // stand in the gate's column and fold a level crease: it slides the
  // length of its pen, onto the plate, and holds the gate open. The
  // doubled tile below the gate stops a diagonal crease from riding you
  // past the wall.
  {
    id: 'f4-pen',
    floor: 4,
    charges: 2,
    rows: [
      '1 . . C # E',
      '# # # # # L',
      '. . . . . .',
      'a # # # # #',
      '. . . . . .',
      '. . . k . @',
    ],
    under: [
      ['_ _ _ _ . .', '. . . . . .', '_ _ _ _ _ _', '. . . . . .', '. _ _ _ _ _', '_ _ _ _ _ _'],
      ['_ _ _ _ . .', '. . . . . .', '_ _ _ _ _ _', '. . . . . .', '_ _ _ _ _ _', '_ _ _ _ _ _'],
    ],
    transforms: ['id', 'flipH'],
    needs: ['fold', 'key', 'plate'],
    tip: 'You can\'t reach the plate, but the Creaseling can. Pick up the key, stand in the gate\'s column at the bottom, and fold your row up: the Creaseling slides along the crease toward you, right onto the plate. Then walk through the gate to the lock.',
    hints: ['creaseling-slide', 'plate-gate', 'key-lock', 'thick-stack'],
  },
  // Floor 4 (9h3): lift the flap. The only fold that brings the key over
  // lays the far rows across your side, plate and all, and a covered
  // plate can't be pressed. Take the key, step off the flap, and fold the
  // same crease from your side: the flap lifts back and the plate is clear.
  // A Mite rides over with the key.
  {
    id: 'f4-lift',
    floor: 4,
    charges: 2,
    rows: [
      '? . . . . ?',
      '. . k . . .',
      'o o o o o o',
      '. . 1 . . .',
      '# # a # . @',
      '# # L E # #',
    ],
    under: thick([
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      'X X X X _ _',
      'X X X X X X',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key', 'plate'],
    tip: 'Fold the far rows down over the void to bring the key across. That covers the plate, and a covered plate can\'t be pressed. Take the key, step off the folded paper, and fold the same crease from your side: the flap lifts back off the plate.',
    hints: ['plate-gate', 'lift-flap', 'key-lock', 'thick-stack', 'mite-bump'],
  },
  // Floor 5: pinning and stranding as the solution. The Wasp watches the
  // bottom row you have to cross, and the Creaseling waits by the bridge.
  // Step down, then fold row 4 onto row 5: you ride it, the paper pins the
  // Wasp, and the emptied row cuts the Creaseling off. Walk the row and
  // bridge the void with what's left. 9g: the far row is thick card but
  // for the exit's column, so a diagonal crease can't ferry you from the
  // corner past both enemies.
  {
    id: 'f5-sweep',
    floor: 5,
    charges: 2,
    rows: [
      'E # # # # #',
      '. . . . . .',
      'o o o o o o',
      '. C . # . @',
      '. . . . . .',
      'W . . . . .',
    ],
    under: thick([
      'X X X X X X',
      '_ X X X X X',
      '_ _ _ _ _ _',
      '_ _ _ X _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'pin'],
    tip: 'Fold, don\'t fight. Step down a row, then fold your row onto the bottom row: you ride it, the paper pins the Wasp, and the empty row strands the Creaseling. Then bridge the void.',
    hints: ['fold-enemies', 'pin', 'strand', 'wasp-sting', 'creaseling-slide', 'thick-stack'],
  },
  // Floor 5 (alternate): a crowd. A Mite and a Creaseling share your row,
  // a Wasp watches your side of the void and a Brute the far side. One
  // fold of row 4 down onto row 5 pins both row-mates, and the doubled
  // paper you ride stands taller than the Wasp, so it can't see you on
  // the walk to the bridge. 9g: the far row is thick card but for the
  // exit's column, and thick pillars end the Wasp's row, so a diagonal
  // crease from your corner can't bridge the void past your row-mates.
  {
    id: 'f5-press',
    floor: 5,
    charges: 3,
    rows: [
      'E # # # # #',
      '. . . . B .',
      'o o o o o o',
      '# . . W . #',
      '. . . . . .',
      '. m . . C @',
    ],
    under: thick([
      'X X X X X X',
      '_ X X X X X',
      '_ _ _ _ _ _',
      'X _ _ _ _ X',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'pin'],
    tip: 'Step up a row, then fold your row down onto the bottom row: it pins both enemies there, and the doubled paper you ride stands taller than the Wasp, so it can\'t see you. Then bridge the void.',
    hints: ['fold-enemies', 'pin', 'brute-heavy', 'thick-stack'],
  },
  // Floor 5 (9h3): the sinkhole. A Wasp holds the only gap in a thick
  // wall and stings anyone who comes up to it. A void sits beside it, at
  // the edge of the board: fold that edge column over and the void lands
  // on the Wasp, which drops through. That leaves a hole in the gap, so
  // lift the flap back, then bridge the void row and walk up. The doubled
  // tiles at the board's edge keep a diagonal crease from carrying you
  // over the wall.
  {
    id: 'f5-sink',
    floor: 5,
    charges: 3,
    rows: [
      '. E . . . .',
      '. . . . . .',
      '. . . . . .',
      '# # # # W o',
      'o o o o o o',
      '@ . . . . .',
    ],
    under: [
      ['_ . _ _ _ _', '_ _ _ _ _ .', '_ _ _ _ _ _', '. . . . _ _', '_ _ _ _ _ o', '_ _ _ _ _ _'],
      ['_ . _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ _', '. . . . _ _', '_ _ _ _ _ _', '_ _ _ _ _ _'],
    ],
    transforms: ['id', 'flipH'],
    needs: ['fold', 'pin'],
    tip: 'The Wasp in the gap stings anything that comes near. Fold the edge column over: the void beside the Wasp lands on it and it drops through. Lift the flap back to close the hole, then bridge the void and walk up through the gap.',
    hints: ['wasp-sting', 'fold-enemies', 'lift-flap', 'thick-stack'],
  },
  // Floor 5 (9h3): crossfire. Two Wasps watch the far bank from both
  // ends, and the only way up crosses their row. The quick bridge leaves
  // you walking into their stings; ride the deeper fold instead, which
  // lays your row down on theirs and pins them both as you land. The
  // doubled void in the corner stops a diagonal crease from riding you
  // around the wall.
  {
    id: 'f5-crossfire',
    floor: 5,
    charges: 2,
    rows: [
      '. . E . . .',
      '# # . # # #',
      'W . . . . W',
      '# . . . . #',
      'o o o o o o',
      '. . . @ . .',
    ],
    under: [
      ['_ _ . _ _ _', '. . _ . . .', '_ _ _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ o', '_ _ _ _ _ _'],
      ['_ _ . _ _ _', '. . _ . . .', '_ _ _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ _'],
    ],
    transforms: ['id', 'flipH'],
    needs: ['fold', 'pin'],
    tip: 'Both Wasps watch the far row, and the way up crosses it. Don\'t bridge and walk: drag from your tile up past the void\'s far edge. Your row flies over the void and lands on the Wasps\' row, pinning them both, right under the gap.',
    hints: ['wasp-sting', 'fold-enemies', 'pin', 'thick-stack'],
  },
  // Floor 5 (2.4, F1): the blot. A Wasp watches the way to the exit and
  // a Mite waits at the far bank's edge, each with ink right below it.
  // Enemies never step onto ink, but a fold can put them there: fold the
  // top two rows down and both ride onto the ink, which their plain paper
  // soaks up, and they're gone; the exit lands on the void at your feet.
  {
    id: 'f5-blot',
    floor: 5,
    charges: 2,
    rows: [
      '. . E . . .',
      '? . W . . ?',
      'i . i . . i',
      'o o o o o o',
      '. . # . . .',
      '. . . . . @',
    ],
    under: thick([
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ X _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold'],
    tip: 'Enemies never step onto ink, but a fold can put them there. Fold the top two rows down: the Wasp and the Mite ride onto the ink below them and it finishes them, and the exit lands on the void right in front of the pillar.',
    hints: ['ink', 'wasp-sting', 'fold-enemies', 'thick-stack'],
  },
  // Floor 6: guarded keys. The only key is the one the Lockjaw holds, and
  // it guards the far edge of the void. Fighting it costs a bite once its
  // jaws open; fold the void row up onto it instead and it drops
  // through, its key landing on the nearest free tile. Line up under it
  // before you fold and you land right by the key.
  {
    id: 'f6-drop',
    floor: 6,
    charges: 2,
    rows: [
      '. . . E . . .',
      '# # # L # # #',
      '? . . . . . ?',
      '. . . . . . .',
      '. J . . . . .',
      'o o o o o o o',
      '. . . . @ . .',
    ],
    under: thick([
      '_ _ _ _ _ _ _',
      'X X X _ X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'Drop the Lockjaw into the void: fold the void row up onto it and it falls through, leaving its key on the nearest free tile. Line up under it before you fold. Fighting it costs a bite: its jaws open when you step next to it.',
    hints: ['lockjaw-guard', 'key-lock', 'thick-stack'],
  },
  // Floor 6 (alternate): two locks in a row, two Lockjaws, two keys. Both
  // guards stand on the void's far edge, so the right bridging fold drops
  // them both; then collect both keys while dealing with the Mite. 9g: the
  // guards stand one tile further in, so their keys land beside you and
  // the Mite arrives after you have them, not as you land.
  {
    id: 'f6-twin',
    floor: 6,
    charges: 2,
    rows: [
      '# # # L E # #',
      '# # # L # # #',
      '? . . . . . ?',
      '. . . . . . .',
      '. . J . J . .',
      'o o o o o o o',
      '. . . @ . . .',
    ],
    under: thick([
      'X X X X X X X',
      'X X X _ X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'Both Lockjaws stand on the void\'s far edge. One fold of the void row up onto them drops them both, and their keys land nearby. Then collect both keys, minding the Mite.',
    hints: ['lockjaw-guard', 'key-lock', 'thick-stack'],
  },
  // Floor 6 (9h1): the lock goes to the guard. This Lockjaw is walled in
  // and there's no void to drop it into, so its key only works the other
  // way docs/03 gives: fold the lock onto it. The thick card on the left
  // stays put (it clips), so folding the thin middle columns right carries
  // the lock onto the Lockjaw (the key opens it as they meet; the guard is
  // pinned under the door) and the exit lands beside it. Stand on the thin
  // paper to ride along. The wall above the Lockjaw and the one beside it
  // are 2-high, so no diagonal crease can clear the first: otherwise the
  // Frog folds the Lockjaw's own paper over the lock and fights it there.
  {
    id: 'f6-keyhole',
    floor: 6,
    charges: 2,
    rows: [
      '# # # E # # #',
      '. . . L . # J',
      '. . . . . ? #',
      '. . . . . . ?',
      '. . . . . . .',
      '. . . . . . .',
      '. @ . . . . .',
    ],
    under: [
      ['. . . _ _ _ #', '. . . _ _ # _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _'],
      ['. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _', '. . . _ _ _ _'],
    ],
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key'],
    tip: 'This Lockjaw is walled in, with no void to drop it into. Fold the lock onto it instead: its key opens the lock as they meet, and the exit comes along. Stand on the thin middle columns first so you ride with them.',
    hints: ['lockjaw-guard', 'key-fold', 'thick-stack'],
  },
  // Floor 6 (9h1): the gauntlet. The Lockjaw stands in the only gap of a
  // two-row wall, and its jaws open as you step up to it, so fighting it
  // costs a bite. Fold the paper below up over it instead: pinned, it
  // can't bite, and you walk over it. The far side is thick card, so the
  // fold can only land on the wall rows. No lock: the lesson is the pin
  // (`needs: pin`, proven at 1 HP with no pinning fold allowed).
  {
    id: 'f6-gauntlet',
    floor: 6,
    charges: 2,
    rows: [
      '. . . E . . .',
      '. . . . . . .',
      '. ? . . . ? .',
      '# # # J # # #',
      '# # # . # # #',
      'o . . . . @ o',
      'o o . . . o o',
    ],
    under: thick([
      'X X X X X X X',
      'X X X X X X X',
      'X X X X X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['pin'],
    tip: 'This Lockjaw blocks the only gap, and its jaws open as you step up to it. Fold the paper below up over it instead: pinned, it can\'t bite, and you can walk right over it.',
    hints: ['lockjaw-guard', 'pin', 'thick-stack'],
  },
  // Floor 6 (2.4, F1): tacked down. The lock, the exit and the walls
  // beside it are thick card across two rows of void, so nothing can land
  // on them, and the fold that carries you over would land on all three.
  // The tacks hold the cells that would: they stay home while the rest of
  // your bank folds over, so the fold goes ahead around the thick card,
  // pins the Mite and sets you down by the lock. Take the key first: it
  // waits on the thick bottom row, which no fold moves. The corner voids
  // keep a diagonal crease from bridging the gap without the tacks.
  {
    id: 'f6-tacked',
    floor: 6,
    charges: 2,
    rows: [
      'o o # E # o o',
      'o ? . L . ? o',
      'o o o o o o o',
      'o o o o o o o',
      '. . . h . . .',
      '. . h h h . .',
      'k . . @ . . .',
    ],
    under: thick([
      '_ _ X X X _ _',
      '_ _ _ X _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      'X X X X X X X',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key', 'tack'],
    tip: 'Nothing can land on thick card, but a tack holds its cell home while the rest folds. Take the key, then stand beside the tacks and fold your bank up over the void: the tacked cells stay put, the rest lands around the lock and pins the Mite, and you land beside the lock.',
    hints: ['tack', 'key-lock', 'thick-stack', 'pin'],
  },
  // Floor 7: time pressure. You start in a pocket with a Spore Bloom, so
  // it counts down from the first turn, and its Mites follow you over the
  // bridge to the plate. The quick bridge (rows 5-6 up) takes a bite; fold
  // row 6 onto row 5 first and the doubled paper carries you clear on the
  // second fold. The Bloom stands still (no anchors): every extra Bloom
  // spot multiplies the proof time. `needs` lists only 'fold':
  // proving the plate essential means searching every line while Mites
  // keep spawning, which doesn't finish within the caps. The thick exit,
  // gate and wall keep the gate in place by construction.
  {
    id: 'f7-pocket',
    floor: 7,
    charges: 2,
    rows: [
      'E a 1 . . . .',
      '# # . . . . .',
      '. . . . . . .',
      'o o o o o o o',
      'o o o S . . .',
      'o o o . . . .',
      'o o o . . . @',
    ],
    under: thick([
      'X X X _ _ _ _',
      'X X _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'The Bloom keeps sprouting Mites, so be quick. Bridging with your two rows at once takes a bite. Fold your bottom row onto the row above first, then ride the doubled paper over the void.',
    hints: ['bloom-spawn', 'plate-gate', 'thick-stack'],
  },
  // Floor 7 (9h1): the garden. The plate is in the Bloom's walled garden,
  // across the void and far from the gate, so you can't hold it and walk
  // through. Its Mites can: fold the garden over to your side (the Bloom
  // gets a path to you and starts counting), let a Mite walk onto the
  // plate, then lift the flap back. The Mite rides home with it, stranded
  // on the plate, and holds the gate open for good. The exit and gate are
  // thick card behind thick walls, so no fold covers or moves them.
  {
    id: 'f7-garden',
    floor: 7,
    charges: 2,
    rows: [
      'E # . . o . S',
      'a # . . o # .',
      '. . . . o # .',
      '. . . . o # 1',
      '. . . . o # .',
      '. . . . o # .',
      '. . . @ o . .',
    ],
    under: thick([
      'X X _ _ _ _ _',
      'X X _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'plate'],
    tip: 'You can\'t hold the plate and walk through the gate, but a Mite can. Fold the Bloom\'s garden over to your side, let a Mite step onto the plate, then fold the garden back: stranded there, it keeps the gate open.',
    hints: ['bloom-spawn', 'plate-gate', 'strand', 'thick-stack'],
  },
  // Floor 7 (9h1): sink it first. The Bloom sits on the bottom row beside
  // a void, one row below you. Fold your row down onto the bottom row and
  // the void lands on it: it drops through, and no more Mites come. Then
  // fold the bottom row up over the void and walk to the plate. Crossing
  // first carries the Bloom over with you. The plate, gate and exit are
  // thick card. `needs` lists 'fold' and 'plate' (the plate proof runs on
  // the enemy-free relaxed floor, 9g).
  {
    id: 'f7-sink',
    floor: 7,
    charges: 2,
    rows: [
      'E # . . . . .',
      'a # . . . . .',
      '1 . . . . . .',
      'o o o o o o o',
      'o o o o o o o',
      'o o o o . . @',
      'o o o S . . .',
    ],
    under: thick([
      'X X _ _ _ _ _',
      'X X _ _ _ _ _',
      'X _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'plate'],
    tip: 'Drop the Bloom before you cross. Fold your row down onto the bottom row: the void beside you lands on the Bloom and it falls through. Then fold the bottom row up over the void and head for the plate.',
    hints: ['bloom-spawn', 'plate-gate', 'thick-stack'],
  },
  // Floor 7 (9h1): two Blooms, one count. They stand by the void with
  // you between them, and both sprout on turn 3. Fold the bottom rows up
  // over the void by then: the paper pins both Blooms (a pinned Bloom
  // doesn't count) and carries you across. Fold later and the pair of
  // Mites rides over with you. A plate proof doesn't hold here (fold the
  // void rows down and a diagonal can swing the thick corner onto the
  // emptied cells), so `needs` lists only 'fold', as f7-pocket does.
  {
    id: 'f7-orchard',
    floor: 7,
    charges: 2,
    rows: [
      'E # . . . . .',
      'a # . . . . .',
      '1 . . . . . .',
      'o o o o o o o',
      'o S . . . S o',
      'o . . . . . o',
      'o . . @ . . o',
    ],
    under: thick([
      'X X _ _ _ _ _',
      'X X _ _ _ _ _',
      'X _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Two Blooms, one count: on your third turn they sprout a pair of Mites. Fold the bottom rows up over the void before then: the paper pins both Blooms and carries you across. Wait too long and the Mites ride over with you.',
    hints: ['bloom-spawn', 'plate-gate', 'pin', 'thick-stack'],
  },
  // Floor 7 (2.4, F1): mind the gap. A row of ink lies past the void,
  // with one gap, and the Bloom grows on your side. Plain paper folded onto
  // ink soaks it up and stays ink, so the bridge that carries you over must
  // set you down in the gap: line up under it, fold the bottom two rows
  // up, and the Mites riding with you soak up the ink instead. The plate,
  // gate and exit are thick card.
  {
    id: 'f7-inkwell',
    floor: 7,
    charges: 2,
    rows: [
      'E # . . . . .',
      'a # . . . . .',
      '1 . . . . . .',
      'i i i . i i i',
      'o o o o o o o',
      '. S . . . . o',
      '. . . . . . @',
    ],
    under: thick([
      'X X _ _ _ _ _',
      'X X _ _ _ _ _',
      'X _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'plate'],
    tip: 'Paper folded onto ink soaks it up and stays ink, so land in the gap. Walk along the bottom row until you\'re under it, then fold the bottom two rows up: you ride into the gap, and any Mite riding with you lands on the ink.',
    hints: ['ink', 'bloom-spawn', 'plate-gate', 'thick-stack'],
  },
  // Floor 7 (2.6, M1): the moat. Two Paper Moths on the far bank, and a
  // two-row void between you: a Mite would be stuck over there, but Moths
  // fly, so the moat doesn't keep them off you. Walk along your bank
  // under the exit while they come out over the void, then fold your bank
  // up over it: the paper lands on them in mid-air (pinned) and carries
  // you across. Fold at once and they meet you on the far bank; wait
  // too long and they're on your bank, side by side. The far bank and
  // the exit are thick card, so the bridge is the only fold that crosses.
  {
    id: 'f7-moat',
    floor: 7,
    charges: 2,
    rows: [
      'E . . . . . .',
      '. . M . M . .',
      '. . . . . . .',
      'o o o o o o o',
      'o o o o o o o',
      '. . . . . . .',
      '. . . @ . . .',
    ],
    under: thick([
      'X X X X X X X',
      'X X X X X X X',
      'X X X X X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Moths fly, so the void won\'t keep them off your bank. Walk along the bottom row until you\'re under the exit, then fold your bank up over the void while they\'re out over it: the paper pins them in mid-air and carries you across.',
    hints: ['moth-fly', 'pin', 'thick-stack'],
  },
  // Floor 8: everything at once, two charges. The F4 exit row (exit, lock,
  // gate, plate) is thick card across the void; the key sits behind a
  // pillar with a Mite on guard, a Wasp watches the far landing and a
  // Creaseling slides with every fold. The quick line takes a hit. The
  // clean one folds row 5 down onto row 6 (the key rides along), takes
  // the key, then bridges on the doubled paper and climbs up behind the
  // thick block beside the Wasp: a taller stack between you blocks its
  // sting. (Playtest round 2: a Wasp sees you on a taller stack too, so
  // climbing beside it is no longer clean.)
  {
    id: 'f8-crossing',
    floor: 8,
    charges: 2,
    rows: [
      'E L a 1 # # #',
      '# # # . . . .',
      '. . . C . . W',
      'o o o o o o o',
      '. . . @ . # m',
      '. . . . . k .',
      '. . . . . . .',
    ],
    under: thick([
      'X X X _ X X X',
      'X X X _ _ _ _',
      '_ _ _ _ _ X _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ X _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'key', 'plate'],
    tip: 'Step onto the key\'s row, then fold it down onto the bottom row: you and the key ride along. Then bridge on the doubled paper and climb up behind the thick block beside the Wasp: a taller stack between you and it blocks its sting.',
    hints: ['fold-enemies', 'key-lock', 'plate-gate', 'thick-stack'],
  },
  // Floor 8 (alternate): two Lockjaws and a loose key, same exit row.
  // Weave round the near Lockjaw's bite to the key, then fold row 5 down
  // onto it: pinned, it can't bite while you cross it, and the doubled
  // row bridges the void on the second fold. The far Lockjaw's key is the
  // spare. Stepping next to one opens its jaws; it bites only if you're
  // still beside it after your next action.
  {
    id: 'f8-jaws',
    floor: 8,
    charges: 2,
    rows: [
      'E L a 1 # # #',
      '# # # . . . .',
      '. J # . . C .',
      'o o o o o o o',
      '. . . . . . .',
      '. . . . . @ .',
      '. . k . J . .',
    ],
    under: thick([
      'X X X _ X X X',
      'X X X _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'key', 'plate'],
    tip: 'A Lockjaw\'s jaws open when you step next to it: keep moving and it can\'t bite. Get the key, then fold the row above down onto the near Lockjaw: pinned, it can\'t bite while you cross. The doubled paper bridges the void on your second fold.',
    hints: ['fold-enemies', 'lockjaw-guard', 'key-lock', 'plate-gate'],
  },
  // Floor 8 (9h4): one fold, two jobs. The only key is the Lockjaw's, on
  // the void's far edge, and the plate is shut in the Creaseling's pen,
  // out of reach. Walk to the plate's side of the board and fold the void
  // row up: the Lockjaw drops through and leaves its key, and the same
  // crease slides the Creaseling along its pen onto the plate, where it
  // holds the gate open for good (penned, it has no path to you). Fold
  // from further over and it doesn't slide; the spare charge can still
  // fix that. The top three rows are thick card, so no crease, straight
  // or diagonal, can move the pen, the plate, the lock or the exit.
  {
    id: 'f8-twofold',
    floor: 8,
    charges: 2,
    rows: [
      '1 . C # E # #',
      '# # # # a # #',
      '# # # # L # #',
      '? . . . . . ?',
      '. J . . . . .',
      'o o o o o o o',
      '. . . @ . . .',
    ],
    under: thick([
      'X X X X X X X',
      'X X X X X X X',
      'X X X X X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'mite', count: 1 }],
    needs: ['fold', 'key', 'plate'],
    tip: 'Make one fold do two jobs. Walk to the plate\'s side of the bottom row, then fold the void row up onto the Lockjaw: it drops through and leaves its key, and the Creaseling slides along the crease onto the plate. Take the key, then head up through the lock and the gate.',
    hints: ['lockjaw-guard', 'creaseling-slide', 'plate-gate', 'key-lock', 'thick-stack'],
  },
  // Floor 8 (9h4): the paperweight. The plate is on the Card Brute's way
  // along the top row, three tiles from the gate, so you can't hold it
  // and get through. The Brute can: once the void is bridged it comes
  // for you over the plate, so be by the gate when it steps on, and slip
  // in before it steps off (a gate can't close on you). Bridge in one fold
  // and you land too far off: it is past the plate, and on you, before
  // you get there. Fold the bottom row up first, then the doubled paper
  // rides you to the top of the far bank, two steps from the gate. The
  // exit row and the wall under it are thick card.
  {
    id: 'f8-paperweight',
    floor: 8,
    charges: 2,
    rows: [
      'E L a . . 1 B',
      '# # # . # # #',
      '. . . . . . .',
      'o o o o o o o',
      '. . . . . . .',
      '. . k . . . .',
      '. . . @ . . .',
    ],
    under: thick([
      'X X X X X X X',
      'X X X _ X X X',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'key', 'plate'],
    tip: 'You can\'t hold the plate and reach the gate, but the Brute walks right over it, and it sets off the moment the void is bridged. So bridge late and land near the gate: take the key, step up to the void\'s edge, fold the bottom row up, then stand on the doubled row and ride it across. Step into the gate while the Brute is on the plate.',
    hints: ['brute-heavy', 'plate-gate', 'key-lock', 'thick-stack'],
  },
  // Floor 8 (2.4, F1): the tacked raft. f6-tacked's strip, with more
  // on the far bank: the lock sits behind a thick gate, and the wall beside
  // it shuts off the left. Take the key, then stand on the plate: the fold
  // carries you over on it, the tacks hold the cells that would land on the
  // thick card, and the plate lands beside the gate, pressed under you (and
  // on the Creaseling if it waits there). Step into the gate, then the lock.
  {
    id: 'f8-raft',
    floor: 8,
    charges: 2,
    rows: [
      'o o # E # o o',
      'o ? # L a ? o',
      'o o o o o o o',
      'o o o o o o o',
      '. . h h h 1 .',
      '. . h h h . .',
      'k . . @ . . .',
    ],
    under: thick([
      '_ _ X X X _ _',
      '_ _ X X X _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      'X X X X X X X',
    ]),
    transforms: ['id', 'flipH'],
    enemies: [{ kind: 'creaseling', count: 1 }],
    needs: ['fold', 'key', 'plate', 'tack'],
    tip: 'Take the key, then stand on the plate and fold your bank up over the void. The tacks stay home, so the fold goes ahead around the thick card, and the plate carries you over to land beside the gate, still pressed. Step into the gate, then the lock.',
    hints: ['tack', 'plate-gate', 'key-lock', 'thick-stack'],
  },
  // Floor 8 (2.8, F2): two Moths and a key. The exit and lock sit in
  // thick card across a one-row void; the Moths come down the thin
  // outside columns. A wall in your bank would land on thick card, so one
  // fold can't bridge: take the key, roll the bottom row up onto the
  // next, then fold the doubled bank up over the void (ROLL IT OVER): the
  // second fold pins both Moths as they cross, and you land under the lock.
  {
    id: 'f8-roll',
    floor: 8,
    charges: 2,
    rows: [
      'M # # E # # M',
      '. # # L # # .',
      '. # # . # # .',
      '. . . . . . .',
      'o o o o o o o',
      '. # . k . . .',
      '. . . . # . @',
    ],
    under: thick([
      '_ X X X X X _',
      '_ X X X X X _',
      '_ X X X X X _',
      '_ X X _ X X _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
      '_ _ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold', 'key'],
    tip: 'The wall in your bank can\'t land on their thick card, so roll it: take the key, fold the bottom row up, then fold your doubled bank up over the void while the Moths cross it. They are pinned and you land under the lock.',
    hints: ['moth-fly', 'key-lock', 'pin', 'thick-stack'],
  },
  // Floor 9: the Great Crane (docs/03; rules in core/boss.js). No exit:
  // the floor is won when the Crane dies. Bumps only startle it, so every
  // point of damage is a void dropped on it (2 each, 3 drops). The voids
  // sit on the edges, off its lines: since the diagonal re-check
  // (OPEN-QUESTIONS "Great Crane vs diagonal folds") only four, as any
  // void on a row, column or diagonal through where it stands or flees
  // gives a one-fold drop (the old corner voids let a diagonal fold kill
  // it in 3 turns). You start boxed in (voids beside, wall above), so its
  // first crease can't reach you. A full search is slow, so the proof is
  // a stored line, replayed by the tests (a beam search found it): fold
  // the bottom rows up, riding up below it, and bump it so it flies to
  // the top-left corner; lift your flap back (its own crease carries it
  // down the left edge), fold the middle rows up (it rides back up to
  // row 1), then fold the lower rows up so the left void drops on it;
  // after each fresh sheet it flies back there, so the same fold lands
  // all three drops. No clean win in 6 turns (5 with diagonal creases):
  // tests/floors.test.js. It takes no hit, so it wins at 1 HP, with 6 of
  // its 7 charges (7 since 6b).
  {
    id: 'f9-crane',
    floor: 9,
    charges: 7,
    rows: [
      '. . . . . . .',
      '. . . . . . .',
      '. . . G . . .',
      '. . . . . . .',
      'o . . . . . o',
      '. . . # . . .',
      '. . o @ o . .',
    ],
    line: ['fh5a', 'u', 'fh5b', 'w', 'fh2a', 'fh3a', 'fh3a', 'fh3a'],
    needs: ['fold'],
    tip: 'Bumps only startle the Crane; only a void dropped on it hurts. When it marks a crease you get one action: step out of the marked strip, or fold first to spoil it. Its folds stack the floor up: fold along a crease tagged ↺ from the other side to lift its flap back. Each hit that starts a new phase lays the floor flat again.',
    hints: ['crane-telegraph', 'crane-lift', 'crane-swat', 'crane-minions', 'crane-sheet', 'crane-double'],
  },
  // Floor 9 (9h4, OPEN-QUESTIONS "Great Crane arenas"): the rift. The
  // voids run down the middle seam, none on the Crane's lines, so no fold
  // reaches it where it starts; you start in a nook (wall above, so its
  // first crease can't reach you). The seam is in rows 1-2 and 5-6 since
  // the diagonal re-check (OPEN-QUESTIONS "Great Crane vs diagonal
  // folds"): every diagonal crease crosses the middle column, and no seam
  // layout tried had both no 5-turn diagonal win and a stored line, so
  // this arena is held to 4 (tests/floors.test.js); straight folds, no
  // clean win in 6. The stored line (beam search): fold the bottom rows
  // up, riding up beside it, and the paper landing on it pins it; walk
  // over it, lift the flap back, bump it from above, and it flies to the
  // far corner; fold the seam over onto that edge (the bottom void drops
  // on it), and after each sheet it flies back there, so the same fold
  // lands all three drops. No hit, so it wins at 1 HP, with 5 of its 7
  // charges (7 as f9-crane).
  {
    id: 'f9-rift',
    floor: 9,
    charges: 7,
    rows: [
      '. . . . . . .',
      '. . . o . . .',
      '. . . o . . .',
      '. G . . . . .',
      '. . . . . . .',
      '# . . o . . .',
      '@ . . o . . .',
    ],
    line: ['fh5a', 'u', 'r', 'fh5b', 'd', 'fv5b', 'fv5b', 'fv5b'],
    needs: ['fold'],
    tip: 'Only a void dropped on the Crane hurts it; a bump just makes it fly to the tile farthest from you. Here the voids run down the middle seam. Fold the bottom rows up to pin it and walk over it, lift the flap back, then bump it from above: it flies to the far corner. Fold the seam over onto that edge.',
    hints: ['crane-telegraph', 'crane-lift', 'crane-swat', 'crane-minions', 'crane-sheet', 'crane-double'],
  },
  // Floor 9 (9h4): the screen. A wall row splits the hall, with one gap at
  // the far end, so walls decide where a bumped Crane flies: round
  // through the gap into the pocket by your start, under a void. You
  // start boxed in that corner (void beside, wall above: nothing can
  // reach you there). It starts on the top edge (since the diagonal
  // re-check; from one row lower a diagonal line won in 5 turns). No
  // clean win in 6 turns (5 with diagonal creases): tests/floors.test.js.
  // The stored line (beam search): fold the far rows down over the
  // screen, and the Crane rides them down to your side; walk over beside
  // it and lift the flap back, and you both ride back up; bump it, and it
  // flies to the pocket; fold the row above it down (the void drops on
  // it), and after each sheet it flies back there, so the same fold lands
  // all three drops. No hit, so it wins at 1 HP, with 5 of its 7 charges.
  {
    id: 'f9-screen',
    floor: 9,
    charges: 7,
    rows: [
      '. . . G . . .',
      '. . . . . . .',
      '. . . . . . .',
      '. # # # # # #',
      '. . . . . o .',
      '. . . . . . #',
      '. . . . . o @',
    ],
    line: ['fh3b', 'u', 'l', 'l', 'fh3a', 'l', 'fh5b', 'fh5b', 'fh5b'],
    needs: ['fold'],
    tip: 'Only a void dropped on the Crane hurts it; a bump just makes it fly to the tile farthest from you, and the wall screen decides where that is. Fold the far rows down over the screen and the Crane rides them to your side. Step onto the flap beside it, lift the flap back so you both ride up, then bump it: it flies round through the gap into the pocket under a void. Fold that row down onto it.',
    hints: ['crane-telegraph', 'crane-lift', 'crane-swat', 'crane-minions', 'crane-sheet', 'crane-double'],
  },
  // Floor 9 (9h4): the roost. The Crane starts in a walled pen (open at
  // the top), the voids out on the far edge (since the diagonal re-check;
  // the old corner voids let a diagonal fold drop one on it at once). You
  // start on the left edge in its row, so none of its creases can cover
  // you yet (each would land on it too). No clean win in 6 turns (5 with
  // diagonal creases): tests/floors.test.js. The stored line (beam
  // search): wait while it marks your column, fold the far side in, and
  // its crease carries you over the wall into the pen, beside it; bump
  // it, and it flies out below the pen; lift your flap back and fold the
  // far column in, so the lower void drops on it (sheet); it flies to the
  // bottom corner, and folding the top rows down drops the upper void on
  // it twice. No hit, so it wins at 1 HP, with 5 of its 7 charges.
  {
    id: 'f9-roost',
    floor: 9,
    charges: 7,
    rows: [
      '. . . . . . .',
      '. # # . # # o',
      '. # . . . # .',
      '@ # G . . # .',
      '. # # # # # .',
      '. . . . . . o',
      '. . . . . . .',
    ],
    line: ['w', 'fv5a', 'r', 'r', 'fv5b', 'fv6a', 'fh4b', 'fh4b'],
    needs: ['fold'],
    tip: 'Only a void dropped on the Crane hurts it; a bump just makes it fly to the tile farthest from you. It roosts in a walled pen: let its first crease carry you over the wall (fold the far side in meanwhile), bump it out, lift your flap back, then fold a void from the far edge onto wherever it lands.',
    hints: ['crane-telegraph', 'crane-lift', 'crane-swat', 'crane-minions', 'crane-sheet', 'crane-double'],
  },
];

// Foil (A3, OPEN-QUESTIONS "Foil act (A3)"): the Foil act's floors.
// Paper layouts the twist table proves on foil (every variant wins at 1 HP
// with no lifts) come back as foil copies: their own entry and id
// (`<id>-foil`), `layout` naming the paper template whose layout they
// share (Layouts found counts it once; the Puzzle of the Day skips them,
// the paper one is already in its pool). Everything else is the paper
// template's, and every proof runs again under foil rules, held to the
// newer templates' bar: a fair opening and a tip line
// (tests/floors.test.js). Left out: f4-lift, f5-sink and f7-garden (they
// need a lift), and f3-ferry, f4-gatehouse, f5-sweep, f5-press,
// f8-crossing and f8-jaws (older layouts whose openings aren't fair:
// enemies can reach you in the first 3 turns).
const FOIL_COPIES = [
  'f3-vault', 'f3-brute', 'f3-locks',
  'f4-relay', 'f4-pen',
  'f5-crossfire', 'f5-blot',
  'f6-drop', 'f6-twin', 'f6-keyhole', 'f6-gauntlet', 'f6-tacked',
  'f7-pocket', 'f7-sink', 'f7-orchard', 'f7-inkwell', 'f7-moat',
  'f8-twofold', 'f8-paperweight', 'f8-raft', 'f8-roll',
];

/**
 * A `material` copy of paper template `id` (id `<id>-<material>`, `layout`
 * the paper id; `over`: fields of its own, card's `scores` among them).
 */
function materialCopy(id, material, over = {}) {
  const paper = PAPER_TEMPLATES.find((t) => t.id === id);
  if (!paper) throw new Error(`No paper template ${id}`);
  return { ...paper, id: `${id}-${material}`, layout: id, material, ...over };
}

/** A foil copy of paper template `id` (`over`: fields of its own). */
function foilCopy(id, over = {}) {
  return materialCopy(id, 'foil', over);
}

// The Crane's hints on foil: no lift tag (nothing lifts).
const FOIL_CRANE_HINTS = ['crane-telegraph', 'crane-swat', 'crane-minions', 'crane-sheet', 'crane-double'];

const FOIL_TEMPLATES = [
  ...FOIL_COPIES.map((id) => foilCopy(id)),
  // Foil-only layouts (A3b, OPEN-QUESTIONS "Foil-only layouts (A3b)"):
  // made for foil, where foil changes the answer: as paper the shortest
  // line lifts a flap back; on foil another idea wins.
  //
  // Floor 4: the perch. The exit is thick card in a corner, walled in by
  // voids and a thick wall, and thick card only folds onto an empty cell.
  // On paper you ride your bank up, climb to the top row, lift the flap
  // back and fold your column over beside the exit. On foil no flap lifts:
  // bridge the void row, step up, and fold the middle rows down onto your
  // side (you ride them); the rows they leave are empty, so the top rows
  // fold down after them and the exit lands at your feet.
  {
    id: 'f4-perch',
    floor: 4,
    charges: 3,
    material: 'foil',
    rows: [
      'o E o . . .',
      '# # . o . .',
      '. . . . . .',
      '. . . . . .',
      'o o o o o o',
      '. . . . @ .',
    ],
    under: thick([
      '_ X _ _ _ _',
      'X _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Foil won\'t lift a flap back, and the thick exit can only fold onto an empty cell. Bridge the void row under the exit, step up, and fold the rows above you down onto your side. That leaves empty rows, so fold the top rows down too: the exit lands right in front of you.',
    hints: ['thick-stack'],
  },
  // Floor 5: the hem. The key lies one row past the void row, and your
  // bank is two rows deep: fold it up as it is and its bottom row lands on
  // the key. On paper you ride over, step off and lift the flap back. On
  // foil, hem it first: fold the bottom row up onto the next, then fold
  // the doubled row up. It lands on the void row alone, a bridge that
  // leaves the key uncovered. `needs` is just 'fold': with diagonal
  // creases three folds can carry the thick lock and exit to you.
  {
    id: 'f5-hem',
    floor: 5,
    charges: 3,
    material: 'foil',
    rows: [
      'E # . . # .',
      'L . . . . .',
      '. k . . . #',
      'o o o o o o',
      '. . o . . .',
      '. . . o . @',
    ],
    under: thick([
      'X _ _ _ _ _',
      'X _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
      '_ _ _ _ _ _',
    ]),
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Fold your bank up as it is and its bottom row lands on the key, and foil never lifts it back. Hem it first: fold the bottom row up onto the next, then fold the doubled row up. It bridges the void and leaves the key clear.',
    hints: ['key-lock', 'thick-stack'],
  },
  // A3b's method again (PR 109, OPEN-QUESTIONS "More foil-only layouts").
  //
  // Floor 4: the fence. The top folded down bridges the void row, but the
  // wall in its middle column lands beside you, and with the wall below
  // you it boxes you in. On paper you fold the left side over, step out
  // and lift it back first. On foil: bridge, step up, fold the bottom row
  // up (it lands over the lower wall), and walk around.
  {
    id: 'f4-fence',
    floor: 4,
    charges: 3,
    material: 'foil',
    rows: [
      '. . # . E .',
      '. . # . . .',
      'o o o o o o',
      '. # . . . .',
      '@ # . . . .',
      'o . . . . .',
    ],
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Folding the top down bridges the void, but its wall lands next to you and boxes you in, and foil won\'t lift it back. Bridge, step up, then fold the bottom row up over the wall below you and walk around.',
  },
  // Floor 6: the postbox. The key sits behind the lock's row, out of
  // reach. On paper you fold a bank over the bottom void, cross, lift the
  // flap back and fold the rows up under the exit. On foil the key comes
  // to you another way: bridge the void, walk under the lock and fold the
  // top row down: the key lands on the lock and opens it.
  {
    id: 'f6-postbox',
    floor: 6,
    charges: 3,
    material: 'foil',
    rows: [
      '. . . # k .',
      '. . . . L E',
      'o o o o o o',
      '. . . . . .',
      '. . . . . .',
      '@ . o . . .',
    ],
    transforms: ['id', 'flipH'],
    needs: ['fold'],
    tip: 'Foil won\'t let you lift your way across, and the key is walled off. Bridge the void, walk under the lock, and fold the key\'s row down onto it: the door opens beside the exit.',
    hints: ['key-fold'],
  },
  // Floor 9 on foil (A3): the Great Crane's first arena wins without a
  // lift (its paper line lifts one), with the Crane's own folds bound by
  // foil too (core/boss.js). The stored line (breadth-first search, no
  // lifts): fold the hall up past the Crane (it rides up to row 1), ride
  // your own row up, then fold the top rows down: it rides them to the
  // bottom row beside you. Bump it, and it flies to the left edge beside
  // the void the folds opened; step down and fold the rows above down:
  // the void drops on it, and after each sheet it flies back there, so the
  // same fold lands all three drops. No hit, so it wins at 1 HP, with 6 of
  // its 7 charges. No clean win in 6 turns (5 with diagonal creases).
  foilCopy('f9-crane', {
    line: ['fh2a', 'fh6a', 'fh4b', 'd', 'd', 'fh5b', 'fh5b', 'fh5b'],
    tip: 'Only a void dropped on the Crane hurts it, and on foil no flap lifts back, yours or its. Fold the hall up past it, ride your own row up, then fold the top rows down: it rides them to your side. Bump it into the corner, step down, and fold the rows above it down onto it.',
    hints: FOIL_CRANE_HINTS,
  }),
  // The roost on foil: two folds of the top rows pile paper over the pen's
  // left wall, so you walk in beside the Crane (its own crease folds the
  // top row while you go). Bump it, and it flies to the bottom corner
  // under the far edge's voids; fold the rows above down onto it, and it
  // flies back there after each sheet. No hit, so it wins at 1 HP, with 5
  // of its 7 charges. No clean win in 6 turns (5 with diagonal creases).
  foilCopy('f9-roost', {
    line: ['fh1b', 'fh2b', 'u', 'r', 'r', 'd', 'fh6b', 'fh6b', 'fh4b'],
    tip: 'Only a void dropped on the Crane hurts it, and on foil no flap lifts back, yours or its. Fold the top rows down twice: the paper piles up over the pen\'s wall, and you can walk in beside the Crane. Bump it into the far corner, then fold the rows above it down onto it.',
    hints: FOIL_CRANE_HINTS,
  }),
];

// Card (A4, OPEN-QUESTIONS "Card act (A4)"): the Card act's floors. Act 3
// draws tiers F5-F8 (core/acts.js actTier), so every paper layout of those
// tiers with a fair opening and a tip line comes back as a card copy
// (`<id>-card`, `layout` the paper id, as the foil copies). Its `scores`
// are picked by tools/score-template.js from the tip's line (so the tip
// still reads true): the creases it folds, those any variant's 1 HP line
// needs as well, and up to two decoys (lines that fold somewhere on the
// way but shorten no variant's line). Card only narrows paper, so every
// lesson holds; the tests prove each copy again under card rules (needs,
// no-damage, fair opening, tip line). Left out: f5-sweep, f5-press,
// f8-crossing and f8-jaws (openings that aren't fair). Lifts are fine on
// card (a scored line folds from either side), so f5-sink and f7-garden,
// which foil leaves out, are here.
const CARD_COPIES = {
  'f5-sink': ['v5', 'h5'],
  'f5-crossfire': ['h4', 'h5'],
  'f5-blot': ['v1', 'h1', 'h2'],
  'f6-drop': ['h5', 'h6'],
  'f6-twin': ['h5', 'h6'],
  'f6-keyhole': ['v5', 'v6'],
  'f6-gauntlet': ['h5', 'h6'],
  'f6-tacked': ['h3', 'h5', 'h6'],
  'f7-pocket': ['v5', 'h4', 'h5', 'h6'],
  'f7-garden': ['v5', 'v6', 'h5'],
  'f7-sink': ['v5', 'v6', 'h5', 'h6'],
  'f7-orchard': ['v5', 'h5', 'h6'],
  'f7-inkwell': ['v5', 'h5', 'h6'],
  'f7-moat': ['h5', 'h6'],
  'f8-twofold': ['h5', 'h6'],
  'f8-paperweight': ['h4', 'h5', 'h6'],
  'f8-raft': ['h3', 'h5', 'h6'],
  'f8-roll': ['h5', 'h6'],
};

const CARD_TEMPLATES = Object.entries(CARD_COPIES).map(([id, scores]) => materialCopy(id, 'card', { scores }));

// Floor 9 on card (B1, docs/08-roadmap.md "Act 3 boss (B0)", OPEN-QUESTIONS
// "Grand Mantis (B1)"): the Grand Mantis's two arenas, act 3's boss
// floors. New layouts (no paper one to copy), 7x7, 7 charges, no voids
// (tests/floors.test.js asserts it), no exit: the floor is won when the
// Mantis dies. It never folds: it marks the line between you and it and
// cuts it next beat, and only a fold along one of its own cuts that lands
// on it hurts it (core/boss.js, core/turn.js). The arena's own scores are
// for getting about: none of them lands paper on its start. You start in
// a nook, a wall on its side. Each carries a stored line (breadth-first
// search at 1 HP: the shortest), held to the boss-arena tests.
const MANTIS_HINTS = ['mantis-telegraph', 'mantis-cut', 'mantis-slice', 'mantis-smooth', 'mantis-quick', 'mantis-sheet'];

const MANTIS_TEMPLATES = [
  // The hall: open card, the Mantis near the top. Walk up within reach,
  // and when it marks the line in front of you, step back: the cut lies
  // there, and folding your side up over it lands on the Mantis (the
  // hall's far rows reach its start row). After each fresh sheet it flies
  // to a far corner: fold the edge column in (a scored line) to bring it
  // within reach of the next cut. The stored line: 13 turns, 6 of its 7
  // charges, no hit.
  {
    id: 'f9-mantis',
    floor: 9,
    charges: 7,
    material: 'card',
    scores: ['v1', 'v6', 'h6'],
    rows: [
      '. . . . . . .',
      '. . . N . . .',
      '. . . . . . .',
      '. . . . . . .',
      '. . . . . . .',
      '. . . # . . .',
      '. . . @ . . .',
    ],
    line: ['l', 'u', 'u', 'd', 'u', 'fh4a', 'l', 'fv6a', 'fv3b', 'r', 'fv4b', 'fv1b', 'fv4a'],
    needs: ['fold'],
    tip: 'The Mantis never folds, and only a fold along one of its own cuts can hurt it. Walk up close; when it marks the line in front of you, step back, and once it is cut, fold your side over it onto the Mantis. When it flies to a far edge, fold that edge in along a scored line to bring it within reach.',
    hints: MANTIS_HINTS,
  },
  // The thicket: wall pillars round the Mantis and a wall row over your
  // nook, so a dodge has few ways out. Its first cuts lie across your
  // way: fold along them to climb over the wall row and back. After its
  // first sheet it flies into your old nook behind the wall row; fold
  // the hall down over the wall row onto it. The stored line: 19 turns,
  // all 7 charges, no hit.
  {
    id: 'f9-thicket',
    floor: 9,
    charges: 7,
    material: 'card',
    scores: ['v1', 'v6', 'h1'],
    rows: [
      '. . . . . . .',
      '. # . . . # .',
      '. . . N . . .',
      '. # . . . # .',
      '. . . . . . .',
      '. . # # # . .',
      '. . . @ . . .',
    ],
    line: ['l', 'l', 'u', 'd', 'r', 'fh5a', 'r', 'fh5b', 'fh5a', 'fh3a', 'u', 'u', 'fh3b', 'd', 'u', 'u', 'fh6b', 'u', 'fh4b'],
    needs: ['fold'],
    tip: 'Only a fold along the Mantis\'s own cut, landing on it, hurts it. Each cut you dodge is a scored line: fold along its cuts to climb over the wall row and back, then fold your side over a fresh cut onto it. When it hides behind the wall row, fold the hall down over the wall onto it.',
    hints: MANTIS_HINTS,
  },
];

export const FLOOR_TEMPLATES = Object.freeze([...PAPER_TEMPLATES, ...FOIL_TEMPLATES, ...CARD_TEMPLATES, ...MANTIS_TEMPLATES]);

/**
 * `under` grids from one mask: each `X` cell gets THICK floor layers
 * beneath its top tile (`_` = none), so it stands 3 high.
 */
function thick(mask) {
  const grid = mask.map((r) => r.replace(/X/g, '.'));
  return Array.from({ length: THICK }, () => grid);
}

/**
 * What a floor teaches, as checks: each turns a built floor into the same
 * floor without that tool (or solver options that forbid it). If that
 * version can still be won, the tool isn't needed and the floor doesn't
 * teach it. The checks run with diagonal creases allowed (9g, OPEN-QUESTIONS
 * "Content push": the Frog folds diagonally, so a lesson must hold for her
 * too). `relax: false` marks a check that is about enemies, so the cheaper
 * enemy-free search (relaxedFloor) can't stand in for it.
 */
export const NEEDS = Object.freeze({
  fold: (built) => ({ built, solveOpts: { noFolds: true } }),
  key: (built) => ({
    built: {
      ...withLayers(built, (l) => (l.item === ITEM.KEY ? { ...l, item: null } : l)),
      enemies: built.enemies.map((e) => (creatureDef(e.kind).carry === ITEM.KEY ? { ...e, item: null } : e)),
    },
  }),
  plate: (built) => ({ built: withLayers(built, (l) => (l.tile === TILE.PLATE ? { ...l, tile: TILE.FLOOR } : l)) }),
  // Pinning and stranding as the intended solution (docs/03 F5): with no
  // hit to spare, the floor can't be won without a fold that pins, strands
  // or void-drops an enemy.
  pin: (built) => ({ built: { ...built, hp: 1 }, solveOpts: { noPins: true }, relax: false }),
  // 2.4 (F1): the tacks are part of the answer. With every tack plain
  // floor the floor can't be won (a tack keeps its cell, and what stands
  // on it, home while the rest folds: a fold that would land on thick
  // card can go ahead around it). No `ink` need: a soak kill always
  // competes with a pin, so ink floors prove their lesson by tip line.
  tack: (built) => ({ built: withLayers(built, (l) => (l.tile === TILE.TACK ? { ...l, tile: TILE.FLOOR } : l)) }),
});

/** The same floor with diagonal creases allowed (the Frog's rules). */
export function withDiagonals(built) {
  return { ...built, rules: { ...(built.rules || {}), diagonal: true } };
}

/**
 * A looser version of a floor for proving it can't be won (9g): every
 * enemy is gone; when any plate is left, every gate is plain floor (always
 * open); when any key is left (on the floor or held by an enemy), every
 * lock is an open door. The player can do everything here they could do on
 * the real floor (enemies only ever block, hurt, hold plates or carry
 * keys), so if this can't be won, neither can the real one. It is a much
 * smaller search (no enemy positions or HP), which keeps diagonal proofs
 * inside the caps. Not for checks about enemies (`pin`).
 */
export function relaxedFloor(built, opened = null) {
  const layers = built.board.cells.flatMap((c) => c.layers);
  const plates = layers.some((l) => l.tile === TILE.PLATE);
  const keys = keyCount(built) > 0;
  let lock = -1;
  const open = (l) => {
    if (plates && (l.tile === TILE.GATE || l.tile === TILE.GATE_OPEN)) {
      const { link, ...rest } = l;
      return { ...rest, tile: TILE.FLOOR };
    }
    if (l.tile === TILE.LOCK) {
      lock += 1;
      if (opened ? opened.has(lock) : keys) return { ...l, tile: TILE.DOOR };
    }
    // Only `opened` locks open: the keys are spent on them.
    if (opened && l.item === ITEM.KEY) return { ...l, item: null };
    return l;
  };
  return { ...withLayers(built, open), enemies: [] };
}

/**
 * The relaxed floors that together stand in for `built` (H1): one
 * relaxedFloor, or, when there are fewer keys than locks, one per way to
 * pick which locks the keys open (keys gone, the other locks shut for
 * good). Each key opens one lock and is spent, so any winning line opens
 * at most that many locks: the floor can't be won when none of these can.
 * (Free Locks, from the Master Key, count as keys.)
 */
export function relaxedFloors(built) {
  const k = keyCount(built) + ((built.rules && built.rules.freeLocks) || 0);
  const locks = built.board.cells.reduce((n, c) => n + c.layers.filter((l) => l.tile === TILE.LOCK).length, 0);
  if (k === 0 || k >= locks) return [relaxedFloor(built)];
  return combinations(locks, k).map((set) => relaxedFloor(built, new Set(set)));
}

/** Keys on the floor: lying on the paper, or held by an enemy. */
function keyCount(built) {
  const lying = built.board.cells.reduce((n, c) => n + c.layers.filter((l) => l.item === ITEM.KEY).length, 0);
  const held = built.enemies.filter((e) => (e.item !== undefined ? e.item === ITEM.KEY : creatureDef(e.kind).carry === ITEM.KEY)).length;
  return lying + held;
}

/**
 * Whether a floor can't be won (within `opts`, solve() caps): the relaxed
 * floors first (relaxedFloors; much smaller searches), then, unless they
 * settle it, the floor itself. `relax: false` skips the relaxed search
 * (checks about enemies). A capped search proves nothing.
 */
export function cannotWin(floor, opts, { relax = true } = {}) {
  if (relax) {
    const loose = relaxedFloors(floor).map((f) => solve(createFloorState(f), opts));
    if (loose.every((r) => !r.solvable && !r.capped)) return true;
  }
  const result = solve(createFloorState(floor), opts);
  return !result.solvable && !result.capped;
}

function withLayers(built, fn) {
  const cells = built.board.cells.map((c) => ({ layers: c.layers.map(fn) }));
  return { ...built, board: { ...built.board, cells } };
}

/** Floors that have templates, in order. */
export function templateFloors() {
  return [...new Set(FLOOR_TEMPLATES.map((t) => t.floor))].sort((a, b) => a - b);
}

/** A template's material id ('paper' when it has none). */
export function templateMaterial(template) {
  return template.material ?? DEFAULT_MATERIAL;
}

/**
 * The templates of tier `floor` made of `material` (default paper: what a
 * Short Run, endless and act 1 draw from); `material` null: every one.
 */
export function templatesFor(floor, templates = FLOOR_TEMPLATES, material = DEFAULT_MATERIAL) {
  return templates.filter((t) => t.floor === floor && (material === null || templateMaterial(t) === material));
}

/**
 * What a variant of `template` is made of: { material, scores } (scores:
 * card's, mapped by the variant's transform and sorted; [] otherwise).
 */
export function floorMaterial(template, variant = baseVariant(template)) {
  const material = templateMaterial(template);
  if (!materialDef(material).scored) return { material, scores: [] };
  const grid = toGrid(template.rows);
  return { material, scores: transformScores(template.scores, variant.transform, grid[0].length, grid.length) };
}

export function templateById(id) {
  return FLOOR_TEMPLATES.find((t) => t.id === id) || null;
}

/**
 * Build one variant of a template. `variant` = { transform, picks, anchors }
 * fully describes it, so telemetry and tests can rebuild it; without one,
 * the base layout is built (no transform, first choices, first anchors).
 * Returns createFloorState() options plus { template, variant }; a
 * template with a material (A2) adds its `rules` (materialRules).
 */
export function buildFloor(template, variant = baseVariant(template)) {
  const parsed = parseVariant(template, variant);
  const enemies = [...parsed.enemies];
  let a = 0;
  for (const group of template.enemies || []) {
    for (let i = 0; i < group.count; i++) {
      const spot = parsed.anchors[variant.anchors[a++]];
      if (spot) enemies.push({ kind: group.kind, ...spot });
    }
  }
  const built = { board: parsed.board, player: parsed.player, enemies, charges: template.charges, template, variant };
  // A2: a non-paper template's material rules come with the floor (paper
  // floors keep no `rules`, as before).
  const { material, scores } = floorMaterial(template, variant);
  return material === DEFAULT_MATERIAL ? built : { ...built, rules: materialRules(material, scores) };
}

/** parseMap() of a variant's layout (transform and `vary` picks applied). */
function parseVariant(template, variant) {
  const grid = toGrid(transformRows(template.rows, variant.transform));
  const under = (template.under || []).map((g) => transformRows(g, variant.transform));
  let n = 0;
  const rows = grid.map((r) => r.map((ch) => {
    const choices = template.vary && template.vary[ch];
    return choices ? choices[variant.picks[n++] ?? 0] : ch;
  }).join(' '));
  return parseMap(rows, { under });
}

/**
 * The `?` anchors a variant leaves empty ([{ col, row }], reading order):
 * where the Swarm twist (core/twistCheck.js) may add a Scrap Mite.
 */
export function freeAnchors(template, variant) {
  const used = new Set(variant.anchors);
  return parseVariant(template, variant).anchors.filter((_, i) => !used.has(i));
}

/** The template's base variant (first choices, first anchors). */
export function baseVariant(template) {
  return {
    transform: 'id',
    picks: varyCounts(template, 'id').map(() => 0),
    anchors: Array.from({ length: Math.min(enemyCount(template), countAnchors(template)) }, (_, i) => i),
  };
}

/**
 * A seeded variant of a template. Anchors are listed group by group
 * (template.enemies order), ascending within a group, so every roll is one
 * of allVariants().
 */
export function rollVariant(template, rng) {
  const transform = pick(rng, template.transforms || ['id']);
  const picks = varyCounts(template, transform).map((n) => nextInt(rng, 0, n));
  const total = countAnchors(template);
  const order = shuffle(rng, Array.from({ length: total }, (_, i) => i));
  const anchors = [];
  for (const size of groupSizes(template)) anchors.push(...order.splice(0, size).sort((a, b) => a - b));
  return { transform, picks, anchors };
}

/**
 * Every variant of a template (transforms × choices × anchor picks), for
 * the tests that prove each one. Keep `vary` cells and anchors few so this
 * stays small.
 */
export function allVariants(template) {
  const out = [];
  const anchorSets = anchorAssignments(countAnchors(template), groupSizes(template));
  for (const transform of template.transforms || ['id']) {
    for (const picks of product(varyCounts(template, transform))) {
      for (const anchors of anchorSets) out.push({ transform, picks, anchors });
    }
  }
  return out;
}

/**
 * Check a built floor: solvable within the caps, and each of the
 * template's `needs` essential. Returns { ok, solution, reason }; reason is
 * 'unsolvable', 'capped' (not proven either way) or 'needless:<id>'.
 */
export function checkFloor(built, solveOpts = RUNTIME_SOLVE, { needs = true, diagonal = true } = {}) {
  const solution = built.template.line ? replayLine(built) : solve(createFloorState(built), solveOpts);
  if (!solution.solvable) return { ok: false, solution, reason: solution.capped ? 'capped' : 'unsolvable' };
  for (const id of needs ? built.template.needs || [] : []) {
    if (!needHolds(built, id, solveOpts, { diagonal })) return { ok: false, solution, reason: `needless:${id}` };
  }
  return { ok: true, solution, reason: null };
}

/**
 * Whether the floor can't be won without need `id` (NEEDS), with diagonal
 * creases allowed unless `diagonal` is false (cannotWin: the enemy-free
 * relaxed floors first, then the full floor).
 */
export function needHolds(built, id, solveOpts = RUNTIME_SOLVE, { diagonal = true } = {}) {
  const without = NEEDS[id](built);
  const floor = diagonal ? withDiagonals(without.built) : without.built;
  return cannotWin(floor, { ...solveOpts, ...without.solveOpts }, { relax: without.relax !== false });
}

/**
 * A template's stored line as a solve() result: solvable when replaying it
 * from the built floor wins with no action refused.
 */
function replayLine(built) {
  const actions = built.template.line.map(decodeAction);
  const { state, refused } = replay(createFloorState(built), actions);
  const solvable = state.status === 'won' && !refused.length;
  return {
    solvable,
    actions: solvable ? actions : null,
    turns: solvable ? actions.length : null,
    folds: solvable ? actions.filter((a) => a.type === 'fold').length : null,
    explored: 0,
    capped: false,
  };
}

/**
 * Seeded floor for floor number `floor`: { setup, info }.
 *   setup  createFloorState() options
 *   info   plain data describing the floor (template id, variant, how it
 *          was checked) for the HUD, hints and telemetry
 * Same floor + seed → same floor on every device. `templates` defaults to
 * FLOOR_TEMPLATES (tests and later phases can pass their own pool).
 * `template` plays that template instead of a seeded pick, and `stream`
 * names the seed stream (endless loops, core/endless.js loopFloor).
 */
export function generateFloor(floor, seed, {
  solveOpts = RUNTIME_SOLVE, templates = FLOOR_TEMPLATES, template: given = null, stream = `floor-${floor}`,
} = {}) {
  const rng = fork(createRng(seed), stream);
  let template = given;
  if (!template) {
    const options = templatesFor(floor, templates);
    if (!options.length) throw new Error(`No templates for floor ${floor}`);
    template = pickWeighted(rng, options, (t) => t.weight ?? 1);
  }
  const rejected = [];
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const built = buildFloor(template, rollVariant(template, fork(rng, `variant-${attempt}`)));
    if (!template.checkAtRuntime) return finish(floor, built, attempt, rejected, 'tested');
    const check = checkFloor(built, solveOpts, { needs: false });
    if (check.ok) return finish(floor, built, attempt, rejected, 'runtime');
    rejected.push(check.reason);
  }
  return finish(floor, buildFloor(template), -1, rejected, 'fallback');
}

function finish(floor, built, attempt, rejected, checked) {
  const { template, variant, ...setup } = built;
  const material = templateMaterial(template);
  return {
    setup,
    info: {
      floor, // the run's floor (an endless loop may play a deeper floor's template there)
      templateId: template.id,
      variant,
      attempt, // -1: every roll failed and the base layout was used
      rejected,
      checked, // 'tested' (proven by the test suite), 'runtime' or 'fallback'
      hints: [...new Set([...materialHints(material), ...(template.hints || [])])],
      ...(material === DEFAULT_MATERIAL ? {} : { material }), // A2: what the floor is made of
      tip: template.tip || null,
      search: !template.line, // the Hint button can search for a next step
    },
  };
}

/** Choice count per `vary` cell, in the transformed grid's reading order. */
function varyCounts(template, transform) {
  if (!template.vary) return [];
  const grid = toGrid(transformRows(template.rows, transform));
  return grid.flat().filter((ch) => template.vary[ch]).map((ch) => template.vary[ch].length);
}

function countAnchors(template) {
  return toGrid(template.rows).flat().filter((ch) => ch === '?').length;
}

function enemyCount(template) {
  return (template.enemies || []).reduce((n, g) => n + g.count, 0);
}

/**
 * How many anchors each enemy group takes, in template.enemies order;
 * groups past the last free anchor get fewer (or none).
 */
function groupSizes(template) {
  let left = countAnchors(template);
  return (template.enemies || []).map((g) => {
    const n = Math.min(g.count, left);
    left -= n;
    return n;
  });
}

/**
 * Every way to hand anchors to the groups: each group gets a set (listed
 * ascending) of the anchors earlier groups didn't take. With one group
 * this is just its combinations; with kinds mixed, which kind stands where
 * matters, so each split is its own variant.
 */
function anchorAssignments(n, sizes) {
  let out = [[]];
  for (const size of sizes) {
    out = out.flatMap((taken) => {
      const free = Array.from({ length: n }, (_, i) => i).filter((i) => !taken.includes(i));
      return combinations(free.length, size).map((c) => [...taken, ...c.map((i) => free[i])]);
    });
  }
  return out;
}

function product(counts) {
  let out = [[]];
  for (const n of counts) out = out.flatMap((p) => Array.from({ length: n }, (_, i) => [...p, i]));
  return out;
}

function combinations(n, k) {
  const size = Math.min(k, n);
  const out = [];
  const walk = (start, acc) => {
    if (acc.length === size) {
      out.push(acc);
      return;
    }
    for (let i = start; i < n; i++) walk(i + 1, [...acc, i]);
  };
  walk(0, []);
  return out;
}
