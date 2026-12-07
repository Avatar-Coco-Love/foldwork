// Builds the Puzzle-mode campaign (2.0, L4; chapter 3 in 2.3, chapter 4 from 2.6, chapter 5 in 2.10, chapter 6 in 3.9): the hand-made levels as
// core/level.js levels, each proven by the editor's solver (PROVE_CAPS),
// printed as level codes with their par. Paste the output into
// src/core/puzzleCampaign.js. Design notes per level are below; the
// chapter themes are in that file's header.
// Usage: node tools/puzzle-campaign.js [id ...]   (ids: only those)
//
// Map legend (core/maps.js letters): . floor  # wall  o void  L lock
// E exit  k key (on floor)  1-3 plate  a-c gate  i ink  h tack
// @ player  m Scrap Mite
// W Paper Wasp  B Card Brute  C Creaseling  J Lockjaw  S Spore Bloom
// M Paper Moth.
// `heights` gives each cell's paper thickness (1-3; omitted: all 1).
// `on` gives the tile under a creature or key (`_`: floor), e.g. a Mite
// standing on a tack.
// `material` ('foil', 'card'; absent: paper) and, for card, `scores`: the
// scored lines as score keys (core/materials.js: 'h2', 'v3', 'd5').
// `verb` ('tuck', 'flip', 'pleat'; chapter 6, D6): the fold verb the level
// lends (core/level.js); the tool prints its proof without the verb.
// A 3-high cell can't take a landing or move onto anything: it pins a
// piece of the puzzle in place (docs/02 "Max stack height").

import { emptyLevel, encodeLevel, levelSetup } from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import { solve } from '../src/core/solver.js';
import { createFloorState } from '../src/core/turn.js';

const TILES = {
  '.': 'floor', '#': 'wall', o: 'void', L: 'lock', E: 'exit', k: 'floor', 1: 'plate-1', 2: 'plate-2', 3: 'plate-3',
  a: 'gate-a', b: 'gate-b', c: 'gate-c', i: 'ink', h: 'tack',
};
const CREATURES = {
  '@': 'player', m: 'mite', W: 'wasp', B: 'brute', C: 'creaseling', J: 'lockjaw', S: 'bloom', M: 'moth',
};

/** A level from map rows (spaces ignored) and optional height rows. */
export function buildLevel({ rows, heights = null, on = null, charges, title, material = null, scores = null, verb = null }) {
  const grid = rows.map((r) => r.replace(/\s/g, ''));
  const tall = heights && heights.map((r) => r.replace(/\s/g, ''));
  const under = on && on.map((r) => r.replace(/\s/g, ''));
  const h = grid.length;
  const w = grid[0].length;
  const level = emptyLevel(w, h);
  level.cells = [];
  for (let row = 0; row < h; row++) {
    for (let col = 0; col < w; col++) {
      const ch = grid[row][col];
      level.cells.push({
        height: tall ? Number(tall[row][col]) : 1,
        tile: (under && (ch === 'k' || CREATURES[ch]) && TILES[under[row][col]]) || TILES[ch] || 'floor',
        key: ch === 'k',
        creature: CREATURES[ch] || null,
      });
    }
  }
  const out = { ...level, charges, title };
  if (material) out.material = material;
  if (scores) out.scores = [...scores];
  if (verb) out.verb = verb;
  return out;
}

// Each level: one idea. `idea` is for this file only (the game shows the
// title). Pars are the solver's shortest line.
export const CAMPAIGN_SOURCE = [
  // Chapter 1: folding and keys (no enemies).
  {
    id: 'c1-1', chapter: 1, title: 'FIRST FOLD', charges: 2,
    idea: 'Fold the far bank over the void: the exit lands at your feet.',
    rows: ['. . E . .', '. . . . .', 'o o o o o', '. . . . .', '. . @ . .'],
  },
  {
    id: 'c1-2', chapter: 1, title: 'THE FAR BANK', charges: 2,
    idea: 'Your bank is thick card and won\'t fold onto theirs; fold theirs onto yours.',
    rows: ['. . o . .', '. . o . E', '@ . o . .', '. . o . .', '. . o . .'],
    heights: ['1 1 1 2 1', '1 1 1 2 1', '2 1 1 2 1', '2 1 1 2 1', '2 1 1 2 1'],
  },
  {
    id: 'c1-3', chapter: 1, title: 'SPECIAL DELIVERY', charges: 2,
    idea: 'The key is out of reach: fold its island onto the lock (fetching it costs 4 more turns).',
    rows: ['# # # o o', '# # # o o', 'E L . o k', '# . . o .', '@ . . o .'],
    heights: ['3 2 2 1 1', '3 2 2 1 1', '3 2 2 1 1', '3 2 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c1-4', chapter: 1, title: 'CARRY THE PLATE', charges: 2,
    idea: 'Stand on the plate and ride it across: the gate stays open while you step through.',
    rows: ['o # E # o', 'o # a # o', '. . . . .', 'o o o o o', '. . . . .', '. . 1 . @'],
    heights: ['1 2 3 2 1', '1 2 3 2 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c1-5', chapter: 1, title: 'LIFT THE FLAP', charges: 3,
    idea: 'Ride across, then lift the flap back so the second fold isn\'t too thick.',
    rows: ['. . o . E', '. . o . .', 'o o o o o', '. . o . .', '@ . o . .'],
  },
  {
    id: 'c1-6', chapter: 1, title: 'ROLL IT OVER', charges: 4,
    idea: 'Ride up for the key, lift the flap, then roll your column over twice to the lock.',
    rows: ['k . o L E', '. . o . #', 'o o o o o', '. . o . .', '@ . o . .'],
    heights: ['1 1 1 3 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  // Chapter 2: enemies.
  {
    id: 'c2-1', chapter: 2, title: 'PAPERWEIGHT', charges: 1,
    idea: 'Ride the fold and land right on the Mite: it is pinned under you.',
    rows: ['. . E . .', '. . m . .', 'o o o o o', '. . . . .', '. . @ . .'],
  },
  {
    id: 'c2-2', chapter: 2, title: 'DROP THE BRUTE', charges: 2,
    idea: 'Paper can\'t pin a Card Brute, but the void you can\'t cross can drop it.',
    rows: ['# # E # #', '# # . # #', '# # B # #', '. . o . .', '. @ . . .'],
  },
  {
    // 2.3 (C3): replaces LONG SHOT (a second void drop, the same idea as 2-2).
    id: 'c2-3', chapter: 2, title: 'SLIDE RULE', charges: 1,
    idea: 'A Creaseling slides along your crease toward you: fold a vertical crease and it slides down onto the plate.',
    rows: ['. . # E # C', '. . # a # .', '. . . . o 1', '. . . . o #', '. . @ . o .'],
    heights: ['1 1 3 3 3 1', '1 1 3 3 3 1', '1 1 1 1 1 1', '1 1 1 1 1 3', '1 1 1 1 1 1'],
  },
  {
    id: 'c2-4', chapter: 2, title: 'LEND A LEG', charges: 2,
    idea: 'Only a creature can hold the plate: lead the Mite onto it as you reach the gate.',
    rows: ['# E # # #', '# a # # #', '. . 1 . m', '. . . . .', 'o o o o o', '. . . . @'],
    heights: ['3 3 3 3 3', '3 3 3 3 3', '1 1 3 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c2-5', chapter: 2, title: 'GARDEN GATE', charges: 3,
    idea: 'The Bloom sprouts a Mite onto the plate: be at the gate on turn 3 (or fold the vault over, in 3 folds).',
    rows: ['# E # o .', '# a # o S', '. . . o 1', '. . . o .', 'o o o o o', '. . @ . .'],
    heights: ['3 3 3 1 1', '3 3 3 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c2-6', chapter: 2, title: 'KEY KEEPER', charges: 2,
    idea: 'Fold the lock onto the Lockjaw (its key opens it, it is pinned), step on, and fold back home.',
    rows: ['# # # o o', '# # # o o', 'E L . o J', '# . . o .', '@ . . o .'],
    heights: ['3 2 2 1 1', '3 2 2 1 1', '3 2 2 1 1', '3 2 1 1 1', '1 1 1 1 1'],
  },
  // Chapter 3: ink and tacks (2.3, C3).
  {
    id: 'c3-1', chapter: 3, title: 'FIRST BLOT', charges: 1,
    idea: 'Three rows of ink would cost all your HP: fold the exit down over it (a tile covers ink).',
    rows: ['. . E . .', 'i i i i i', 'i i i i i', 'i i i i i', '. . @ . .'],
  },
  {
    id: 'c3-2', chapter: 3, title: 'SOAKED', charges: 1,
    idea: 'The Mite won\'t step onto ink, so fold it there: its paper soaks the ink up and the Mite with it.',
    rows: ['# # E # #', '# # m # #', '# # i # #', 'o o i o o', '. . . . .', '. . @ . .'],
  },
  {
    id: 'c3-3', chapter: 3, title: 'COVER UP', charges: 1,
    idea: 'Plain paper soaks ink up; a plate covers it. Ride the plate over the ink to the gate.',
    rows: ['# E # # #', '# a # # #', 'i i i i i', 'i i i i i', 'i i i i i', '. 1 . . @'],
    heights: ['3 3 3 3 3', '3 3 3 3 3', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c3-4', chapter: 3, title: 'TACKED DOWN', charges: 1,
    idea: 'Fold the exit down while the Mite stands on its tack: it stays behind instead of riding along.',
    rows: ['# # E # #', '# # m # #', 'o o o o o', 'o o o o o', '# # . # #', '# # @ # #'],
    on: ['_ _ _ _ _', '_ _ h _ _', '_ _ _ _ _', '_ _ _ _ _', '_ _ _ _ _', '_ _ _ _ _'],
  },
  {
    id: 'c3-5', chapter: 3, title: 'TACKED KEY', charges: 2,
    idea: 'The key is tacked down: ride the lock over to it, then lift the flap back home (SPECIAL DELIVERY in reverse).',
    rows: ['# # # o o', '# # # o o', 'E L . o k', '# . . o .', '@ . . o .'],
    heights: ['3 2 2 1 1', '3 2 2 1 1', '3 2 2 1 1', '3 2 1 1 1', '1 1 1 1 1'],
    on: ['_ _ _ _ _', '_ _ _ _ _', '_ _ _ _ h', '_ _ _ _ _', '_ _ _ _ _'],
  },
  {
    id: 'c3-6', chapter: 3, title: 'HOLD FAST', charges: 2,
    idea: 'Fold the Mite onto the ink, then fold your bank up: the tack keeps its paper off the exit.',
    rows: ['. E m . .', 'o o i o o', 'i i i i i', '. . . . .', '. h . . .', '@ . . . .'],
  },
  // Chapter 4: Paper Moths (2.6, M1).
  {
    id: 'c4-1', chapter: 4, title: 'IN MID-AIR', charges: 1,
    idea: 'Moths fly over the void, so it won\'t keep them off you: get under the exit while they fly out over it, then fold your bank up onto them.',
    rows: ['E . . . . .', '. . M . M .', '. . . . . .', 'o o o o o o', 'o o o o o o', '. . . . . .', '. . . @ . .'],
    heights: ['3 3 3 3 3 3', '3 3 3 3 3 3', '3 3 3 3 3 3', '1 1 1 1 1 1', '1 1 1 1 1 1', '1 1 1 1 1 1', '1 1 1 1 1 1'],
  },
  // 2.7 (C4): the rest of chapter 4.
  {
    id: 'c4-2', chapter: 4, title: 'FALL AND RISE', charges: 1,
    idea: 'Fold your bank over at once: the hole that lands on the Mite drops it, the hole that lands on the Moth only lifts it.',
    rows: ['# # # E # # #', '. m . . . M .', 'o o o o o o o', 'o o o o o o o', '. . . . . . .', '. . . . . . .', '. o . @ . o .'],
    heights: ['3 3 3 1 3 3 3', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1'],
  },
  {
    id: 'c4-3', chapter: 4, title: 'DRY WINGS', charges: 1,
    idea: 'The Mite won\'t touch the ink; the Moth flies out over it. Fold the far bank down once the Moth is over the ink: the Mite soaks, the Moth is pinned.',
    rows: ['. . . E . . .', '. m . . . M .', 'i i i i i i i', 'i i i i i i i', 'i i i i i i i', '. . . . . . .', '. . . . . . @'],
  },
  {
    id: 'c4-4', chapter: 4, title: 'PLAIN PAPER', charges: 1,
    idea: 'Your bank has holes, and a hole only lifts a Moth: fold it up when plain paper is over the Moth.',
    rows: ['E . . . . . .', '. . M . . . .', '. . . . . . .', 'o o o o o o o', 'o o o o o o o', '. o . o . o .', '. . . @ . . .'],
    heights: ['3 3 3 3 3 3 3', '3 3 3 3 3 3 3', '3 3 3 3 3 3 3', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1'],
  },
  {
    id: 'c4-5', chapter: 4, title: 'LEFT BEHIND', charges: 1,
    idea: 'Their thick corner won\'t take your bank, but it is tacked, so their bank can fold down past it: the exit comes over, the tacked Mite stays behind, and the Moth out over the void is pinned.',
    rows: ['. . . E . . .', 'h . . m . M .', 'o o o o o o o', 'o o o o o o o', 'o o o o o o o', '. . . . . . .', '. . . . . . @'],
    heights: ['1 1 1 1 1 1 1', '3 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1', '1 1 1 1 1 1 1'],
    on: ['_ _ _ _ _ _ _', '_ _ _ h _ _ _', '_ _ _ _ _ _ _', '_ _ _ _ _ _ _', '_ _ _ _ _ _ _', '_ _ _ _ _ _ _', '_ _ _ _ _ _ _'],
  },
  {
    id: 'c4-6', chapter: 4, title: 'OVER AND OVER', charges: 2,
    idea: 'Take the key, then roll your bank over twice (ROLL IT OVER): the wall in it can\'t land on their thick card, and the second fold pins the Moth.',
    rows: ['# # E # M', '# # L # .', '. . . . .', 'o o o o o', '. # . k .', '. . . # @'],
    heights: ['3 3 3 3 1', '3 3 3 3 1', '3 3 1 3 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  // Chapter 5: Card and Foil (2.10, X2). Card folds only on its dashed
  // scored lines; foil won't lift a flap back.
  {
    id: 'c5-1', chapter: 5, title: 'DOTTED LINE', charges: 1, material: 'card', scores: ['h4'],
    idea: 'Card folds only on its scored line, and that is on your side: fold your bank up instead of theirs down.',
    rows: ['. . E . .', '. . . . .', 'o o o o o', 'o o o o o', '. . . . .', '. . @ . .'],
  },
  {
    id: 'c5-2', chapter: 5, title: 'ON THE BIAS', charges: 1, material: 'card', scores: ['a5'],
    idea: 'A scored diagonal folds without diagonal creases: your corner rides over to the exit\'s.',
    rows: ['E . . o o o', '. . o o o o', 'o o o o o o', 'o o o o . .', 'o o o . . @'],
  },
  {
    id: 'c5-3', chapter: 5, title: 'NO TAKE-BACKS', charges: 3, material: 'foil',
    idea: 'LIFT THE FLAP on foil: no lifting back. One fold drops your hole on the bridge; roll your column over twice so it ends up in the void.',
    rows: ['. . o . E', '. . o . .', 'o o o . o', '. . o . .', '@ . o o .'],
  },
  {
    id: 'c5-4', chapter: 5, title: 'FAR ROW', charges: 1, material: 'card', scores: ['h4'],
    idea: 'Only your bank is scored: fold it up and its far row lands on the Mite\'s row, wherever the Mite stands.',
    rows: ['# # E # #', '# # . # #', 'm . . . .', 'o o o o o', 'o o o o o', '. . . . .', '. . . . @'],
  },
  {
    id: 'c5-5', chapter: 5, title: 'NO WAY BACK', charges: 2, material: 'foil',
    idea: 'KEY KEEPER on foil: you can\'t fold back home, so drop the Lockjaw down the void instead; its key lands on the nearest floor.',
    rows: ['# # # o o', '# # # o o', 'E L . o J', '# . . o .', '@ . . o .'],
    heights: ['3 2 2 1 1', '3 2 2 1 1', '3 2 2 1 1', '3 2 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c5-6', chapter: 5, title: 'SCORED TWICE', charges: 2, material: 'card', scores: ['h2', 'h4', 'a8'],
    idea: 'Fold their bank down on its score, fetch the key, then fold your corner over on the diagonal score: it bridges the void to the lock.',
    rows: ['E L . o . k', '# # . o . .', '. . . o . .', 'o o o o o o', '# # . o . .', '. . . o . @'],
  },
  // Chapter 6: Fold verbs (3.9, VL2). Each level lends one verb (tuck,
  // flip, pleat; two each) and can't be won without it.
  {
    id: 'c6-1', chapter: 6, title: 'TUCKED AWAY', charges: 2, verb: 'tuck',
    idea: 'Fold the stairs\' bank up to you, but its last row would hit the tall stack: tuck that row under first (a plain fold would bury the stairs), then fold the bank over the void.',
    rows: ['. . . . @', '. . . . .', 'o o o o o', '. . E . .', '. . . . .'],
    heights: ['1 1 1 1 1', '1 1 1 3 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c6-2', chapter: 6, title: 'UNDER LOCK AND KEY', charges: 2, verb: 'tuck',
    idea: 'TUCKED AWAY with locked stairs: tuck the last row under, fold the bank up to bring the key over the void, then take it to the thick lock.',
    rows: ['E L . . @', '# . . . .', 'o o o o o', '. k . . .', '. . . . .'],
    heights: ['2 2 1 1 1', '1 1 1 3 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c6-3', chapter: 6, title: 'FACE DOWN', charges: 1, verb: 'flip',
    idea: 'The wall stands on thick paper with plain floor beneath: flip its strip over and the wall lands face down, a floor beside the stairs.',
    rows: ['. # . . @', 'o E o o o', '. . . . .', '. . . . .'],
    heights: ['1 2 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c6-4', chapter: 6, title: 'BELLY UP', charges: 1, verb: 'flip',
    idea: 'Ride the right side over with a flip: the thick wall lands face down as floor, and the Wasp on thick paper is pinned under its own sheet, so its column is safe.',
    rows: ['. . W . .', '. . . E .', 'o o . o o', '. . # . .', '. . . . @'],
    heights: ['1 1 2 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 2 1 1', '1 1 1 1 1'],
  },
  {
    id: 'c6-5', chapter: 6, title: 'ONE STEP OVER', charges: 1, verb: 'pleat',
    idea: 'A plain fold of the top bank would land its far row on you; pleat it one step down instead: its near row covers your wall and the stairs land beside you.',
    rows: ['. . . . .', '. . . . E', 'o o o # .', 'o o # @ o', 'o o o # o'],
  },
  {
    id: 'c6-6', chapter: 6, title: 'SHIFT KEY', charges: 1, verb: 'pleat',
    idea: 'Pleat the key\'s bank one step across: the key lands on the lock in the void and the stairs slide in beside it (a plain fold would land on the tall stack).',
    rows: ['. . o . .', '. . o . .', '. . o . @', 'E k L . .', '. . o . .'],
    heights: ['1 1 1 3 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1', '1 1 1 1 1'],
  },
];

/**
 * Prove one source entry: { id, status, code, par, line, noFolds, paper }.
 * `paper` (foil and card levels only) is the same board proven as paper:
 * its par and line, so a material level can show the material matters.
 * `plain` (verb levels only) is the same board proven without its verb.
 */
export function proveEntry(entry) {
  const level = buildLevel(entry);
  const proof = proveLevel(level);
  if (proof.status !== 'won') return { id: entry.id, status: proof.status };
  const flat = solve(createFloorState({ ...levelSetup(level), charges: 0 }), { maxStates: 40000, maxTurns: 40 });
  return {
    id: entry.id,
    status: 'won',
    code: encodeLevel(proof.level),
    par: proof.par,
    line: proof.level.line.join(' '),
    noFolds: flat.solvable ? 'WINS' : flat.capped ? 'capped' : 'no',
    paper: entry.material ? paperProof(level) : null,
    plain: entry.verb ? plainProof(level) : null,
  };
}

function plainProof(level) {
  const { verb, ...plain } = level;
  const proof = proveLevel(plain);
  if (proof.status !== 'won') return proof.status;
  return `${proof.par.folds}f ${proof.par.turns}t, ${proof.level.line.join(' ')}`;
}

function paperProof(level) {
  const proof = proveLevel({ ...level, material: 'paper', scores: [] });
  if (proof.status !== 'won') return proof.status;
  return `${proof.par.folds}f ${proof.par.turns}t, ${proof.level.line.join(' ')}`;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv.slice(2);
  const out = [];
  for (const entry of CAMPAIGN_SOURCE.filter((e) => !only.length || only.includes(e.id))) {
    const r = proveEntry(entry);
    if (r.status !== 'won') {
      console.log(`${entry.id}: ${r.status}`);
      process.exitCode = 1;
      continue;
    }
    console.log(`${entry.id} ${entry.title}: par ${r.par.folds} folds, ${r.par.turns} turns; line ${r.line}; without folds: ${r.noFolds}${r.paper ? `; as paper: ${r.paper}` : ''}${r.plain ? `; without ${entry.verb}: ${r.plain}` : ''}`);
    out.push(`  { id: '${entry.id}', chapter: ${entry.chapter}, code: '${r.code}' }, // ${entry.title}: ${r.par.folds}f ${r.par.turns}t`);
  }
  console.log(`\n${out.join('\n')}`);
}
