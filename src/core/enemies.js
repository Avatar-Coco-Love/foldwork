// Enemy AI. Pure, no DOM: this module only decides what each enemy wants to
// do. turn.js applies the plan with the shared rules (stepCreature,
// damageAt), so AI code never mutates state and is easy to test.
//
//   Plan = { type: 'wait' }
//        | { type: 'move', to }   step onto `to`'s top layer
//        | { type: 'bump', to }   attack the player standing on `to`
//        | { type: 'shoot', to }  ranged hit on the player standing on `to`
//        | { type: 'slide', to, path }  glide along `path` (Creaseling)
//        | { type: 'spawn', to, kind }  a new `kind` appears on `to`
//                                       (Spore Bloom; turn.js decides when)
//        | { type: 'jaws', open }  open or close its jaws (Lockjaw's bite
//                                    warning, def `warn`)
//        | { type: 'mark', fold }   mark a crease to fold next turn (Crane)
//        | { type: 'crease', fold } fold the marked crease (Crane)
//        | { type: 'rest' }       wake: count `wake` down (Grand Mantis, B1)
//        | { type: 'mark', line, smooth }  mark a straight line to cut next
//                                    beat (Grand Mantis; core/boss.js)
//        | { type: 'cut', line, again }    cut the marked line (and, again:
//                                    mark the next at once, phase 3)
//
// Pathing works on a reach field: BFS distance from the player over cells
// whose top layer is footing (walkable, not a hole). Creatures don't block
// the field, and climbing onto or off stacks is free, as for the player. An
// enemy with no path is stranded (docs/02) and waits. Enemies never step
// into a void or an empty cell on their own, nor onto ink (2.1): ink isn't
// footing for the field, but an enemy a fold left on ink can walk off it
// (fieldAt). Flyers (def `fly`, the Paper Moth) path on their own field
// (reachField with `fly`), where voids and ink are footing too.
//
// New behaviors: add an entry to ENEMY_AI and name it in the creature's def
// (`ai` in core/creatures.js).

import { DIRS, inBounds, cellIndex, topLayer, findCreature, isFooting, stackHeight } from './board.js';
import { creatureDef, isEnemy, isFlyer } from './creatures.js';
import { tileDef } from './tiles.js';
import { AXES } from './fold.js';
import { shuffle } from './rng.js';
import { planCrane, planMantis } from './boss.js';

const WAIT = Object.freeze({ type: 'wait' });

export const ENEMY_AI = {
  chase: planChase,
  sting: planSting,
  creep: planCreep,
  guard: planGuard,
  spore: planSpore,
  crane: planCrane,
  mantis: planMantis,
};

/**
 * Ids of the enemies that act this turn, in docs/02 order: top-to-bottom,
 * left-to-right. Pinned enemies (under another layer) can't act.
 */
export function actingEnemies(board) {
  const ids = [];
  for (const cell of board.cells) {
    const top = cell.layers[cell.layers.length - 1];
    if (top && isEnemy(top.creature)) ids.push(top.creature.id);
  }
  return ids;
}

/**
 * BFS distance (in steps) from `target` ({col, row}) to every cell, through
 * cells whose top layer is footing (enemyFooting, or flyFooting with
 * `fly`). -1 = unreachable. The target cell is 0 even if it is not footing
 * itself.
 */
export function reachField(board, target, fly = false) {
  if (fly) return flyField(board, target);
  const { w, cells } = board;
  const n = cells.length;
  const field = new Int16Array(n).fill(-1);
  if (!target || !inBounds(board, target.col, target.row)) return field;
  // Hot path (every enemy phase of every solver step, H1): plain index
  // arithmetic over one reused queue, footing cached per tile id. BFS
  // distances don't depend on the order neighbours are visited.
  if (reachQueue.length < n) reachQueue = new Int32Array(n);
  const queue = reachQueue;
  const start = target.row * w + target.col;
  field[start] = 0;
  queue[0] = start;
  let tail = 1;
  for (let head = 0; head < tail; head++) {
    const i = queue[head];
    const col = i % w;
    const d = field[i] + 1;
    if (i >= w && field[i - w] === -1 && footingCell(cells[i - w])) { field[i - w] = d; queue[tail++] = i - w; }
    if (i + w < n && field[i + w] === -1 && footingCell(cells[i + w])) { field[i + w] = d; queue[tail++] = i + w; }
    if (col > 0 && field[i - 1] === -1 && footingCell(cells[i - 1])) { field[i - 1] = d; queue[tail++] = i - 1; }
    if (col < w - 1 && field[i + 1] === -1 && footingCell(cells[i + 1])) { field[i + 1] = d; queue[tail++] = i + 1; }
  }
  return field;
}

/**
 * The flyers' reach field (reachField with `fly`): footing is flyFooting,
 * and a flyer crosses a run of empty cells (paper folded away, drawn like
 * a void) in one move, gliding to the first cell past it (flyStep), since
 * it can't stop where there is no paper. Never onto or off the target
 * cell: a flyer doesn't bite across a gap. Off the hot path: only floors
 * with flyers build it.
 */
function flyField(board, target) {
  const n = board.cells.length;
  const field = new Int16Array(n).fill(-1);
  if (!target || !inBounds(board, target.col, target.row)) return field;
  const start = cellIndex(board, target.col, target.row);
  field[start] = 0;
  const queue = [start];
  for (let head = 0; head < queue.length; head++) {
    const i = queue[head];
    const col = i % board.w;
    const row = (i - col) / board.w;
    for (const name in DIRS) {
      const to = flyStep(board, { col, row }, DIRS[name]);
      if (!to || (to.glide && i === start)) continue;
      const j = cellIndex(board, to.col, to.row);
      if (field[j] !== -1 || !flyFooting(topLayer(board, to.col, to.row))) continue;
      field[j] = field[i] + 1;
      queue.push(j);
    }
  }
  return field;
}

/**
 * Where a flyer at `from` ends a move in direction `dir` ({ dc, dr }): the
 * neighbour, or, when the neighbour is an empty cell, the first non-empty
 * cell past the run of empty ones ({ col, row, glide: true }). Null off
 * the board. Footing is the caller's check (flyFooting).
 */
export function flyStep(board, from, dir) {
  let col = from.col + dir.dc;
  let row = from.row + dir.dr;
  let glide = false;
  while (inBounds(board, col, row) && !topLayer(board, col, row)) {
    glide = true;
    col += dir.dc;
    row += dir.dr;
  }
  if (!inBounds(board, col, row)) return null;
  return glide ? { col, row, glide } : { col, row };
}

/** reachField's BFS queue, reused (grown as boards need). */
let reachQueue = new Int32Array(64);

/** Whether a tile id is footing for walking enemies (enemyFooting), cached. */
const FOOTING = new Map();

/** Whether a cell's top layer is footing for walking enemies (enemyFooting). */
function footingCell(cell) {
  const layers = cell.layers;
  if (!layers.length) return false;
  const tile = layers[layers.length - 1].tile;
  let f = FOOTING.get(tile);
  if (f === undefined) {
    f = enemyFooting({ tile });
    FOOTING.set(tile, f);
  }
  return f;
}

/** Whether an enemy may step or slide onto `layer` (footing, not ink). */
export function enemyFooting(layer) {
  return isFooting(layer) && !tileDef(layer.tile).ink;
}

/**
 * Whether a flyer (def `fly`) may land on `layer`: any walkable tile,
 * voids and ink included. It still needs a layer to land on (a creature
 * always rides one): it glides over empty cells instead (flyStep).
 */
export function flyFooting(layer) {
  return !!layer && tileDef(layer.tile).walkable;
}

/**
 * The reach field the creature `c` paths on: `ctx.flyField` for a flyer
 * (computed here when the ctx has none), else `ctx.field`.
 */
export function fieldFor(board, c, ctx) {
  if (!isFlyer(c)) return ctx.field;
  if (ctx.flyField) return ctx.flyField;
  return ctx.player ? reachField(board, ctx.player, true) : null;
}

/**
 * Distance to the player from the cell at (col, row) on reach field
 * `field`: the field's own value, except that a cell enemies can't walk
 * onto (ink a fold left one on) is one more than its nearest reachable
 * neighbour, so an enemy there can still walk off. -1 = no path.
 */
export function fieldAt(board, field, col, row) {
  const i = cellIndex(board, col, row);
  if (field[i] !== -1) return field[i];
  let best = -1;
  for (const name in DIRS) {
    const c = col + DIRS[name].dc;
    const r = row + DIRS[name].dr;
    if (!inBounds(board, c, r)) continue;
    const d = field[cellIndex(board, c, r)];
    if (d >= 0 && (best < 0 || d + 1 < best)) best = d + 1;
  }
  return best;
}

/**
 * Ids of enemies on a top layer that have a path to the player (`playerId`).
 * A fold that removes an id from this set strands that enemy. Fixed enemies
 * (they never walk) are left out: there's nothing to strand.
 */
export function enemiesInReach(board, playerId) {
  const player = findCreature(board, playerId);
  const reach = new Set();
  if (!player) return reach;
  const field = reachField(board, player);
  let flyField = null; // flyers path on their own field, built on first need
  board.cells.forEach((cell, i) => {
    const top = cell.layers[cell.layers.length - 1];
    if (!top || !isEnemy(top.creature) || creatureDef(top.creature.kind).fixed) return;
    let f = field;
    if (isFlyer(top.creature)) f = flyField || (flyField = reachField(board, player, true));
    if (fieldAt(board, f, i % board.w, Math.floor(i / board.w)) > 0) reach.add(top.creature.id);
  });
  return reach;
}

/**
 * What enemy `id` does this turn. ctx = { field, flyField?, player, fold,
 * noLifts? }: the reach field toward the player (flyField: the flyers' one;
 * fieldFor builds it when missing), findCreature()'s result for the player
 * (or null), the crease the player folded this turn (or null), and
 * whether the floor is foil (the Crane's folds can't lift either).
 */
export function planEnemy(board, id, ctx) {
  const me = findCreature(board, id);
  if (!me || !me.top || !isEnemy(me.creature)) return WAIT;
  const ai = ENEMY_AI[creatureDef(me.creature.kind).ai];
  return ai ? ai(board, me, ctx) : WAIT;
}

// Scrap Mite (docs/03): one step along a shortest path to the player, or a
// bump when adjacent. Ties prefer closing the longer axis gap first, then
// the shorter one, so mites approach on a natural diagonal. A pinned player
// can't be attacked, and its cell is never stepped onto. A flyer (Paper
// Moth) moves the same way on its own field: a step that would end on an
// empty cell glides on over the gap (flyStep).
function planChase(board, me, ctx) {
  const { player } = ctx;
  const field = player ? fieldFor(board, me.creature, ctx) : null;
  if (!player || !field) return WAIT;
  const d = fieldAt(board, field, me.col, me.row);
  if (d <= 0) return WAIT; // stranded
  const fly = isFlyer(me.creature);
  for (const name of stepOrder(player.col - me.col, player.row - me.row)) {
    const to = fly ? flyStep(board, me, DIRS[name]) : { col: me.col + DIRS[name].dc, row: me.row + DIRS[name].dr };
    if (!to || !inBounds(board, to.col, to.row) || field[cellIndex(board, to.col, to.row)] !== d - 1) continue;
    if (to.col === player.col && to.row === player.row) {
      if (player.top && !to.glide) return { type: 'bump', to: { col: to.col, row: to.row } };
      continue;
    }
    if (topLayer(board, to.col, to.row).creature) continue; // occupied: try another shortest step
    return { type: 'move', to: { col: to.col, row: to.row } };
  }
  return WAIT;
}

// Creaseling (docs/03): on a turn the player folded, it slides along the
// crease (slidePath) instead of stepping; otherwise, or when it can't
// slide even one tile, it moves like a Mite. The slide is only movement:
// it never hits.
function planCreep(board, me, ctx) {
  if (ctx.fold && ctx.player) {
    const max = creatureDef(me.creature.kind).slide || 0;
    const path = slidePath(board, me, ctx.fold, ctx.player, max);
    if (path.length) return { type: 'slide', to: { ...path[path.length - 1] }, path };
  }
  return planChase(board, me, ctx);
}

/**
 * The cells a creature at `from` slides through after `fold`, toward
 * `target`, up to `max` tiles, nearest first (docs/OPEN-QUESTIONS.md):
 *   - it moves in its own lane, parallel to the crease (a vertical crease
 *     slides it up or down, a diagonal one diagonally), the way that gets
 *     closer to the target; level with the target, it doesn't slide
 *   - it stops before the board edge, any creature (the target too) and
 *     any cell whose top layer isn't footing (wall, lock, shut gate, void,
 *     empty cell) or is ink; stacks are climbed freely
 * Geometry only: it needs no path to the target, so a stranded slider
 * still slides. Pure; the fold preview shows the same path.
 */
export function slidePath(board, from, fold, target, max) {
  const geo = AXES[fold.axis];
  if (!geo || !target || !(max > 0)) return [];
  const [nx, ny] = geo.normal;
  const dc = Math.sign(-ny);
  const dr = Math.sign(nx);
  const toward = Math.sign((target.col - from.col) * dc + (target.row - from.row) * dr);
  if (!toward) return [];
  const path = [];
  for (let k = 1; k <= max; k++) {
    const col = from.col + dc * toward * k;
    const row = from.row + dr * toward * k;
    if (!inBounds(board, col, row) || (col === target.col && row === target.row)) break;
    const top = topLayer(board, col, row);
    if (!enemyFooting(top) || top.creature) break;
    path.push({ col, row });
  }
  return path;
}

// Lockjaw (docs/03): a stationary guard that bites the player on any
// adjacent tile. With def `warn` it opens its jaws first: the player next
// to it with jaws shut opens them (no bite); still next to it with jaws
// open, it bites (and they stay open). Not next to it, open jaws close. A
// pinned player can't be attacked, so counts as not next to it.
function planGuard(board, me, { player }) {
  const near = !!player && !!player.top && Math.abs(player.col - me.col) + Math.abs(player.row - me.row) === 1;
  const warns = !!creatureDef(me.creature.kind).warn;
  if (!near) return warns && me.creature.jaws ? { type: 'jaws', open: false } : WAIT;
  if (warns && !me.creature.jaws) return { type: 'jaws', open: true };
  return { type: 'bump', to: { col: player.col, row: player.row } };
}

// Spore Bloom (docs/03): stationary. turn.js counts down its `sprout` and
// only asks for a plan on the turn it spawns; this picks the spot.
function planSpore(board, me, { field }) {
  const to = spawnSpot(board, me, field);
  return to ? { type: 'spawn', to, kind: creatureDef(me.creature.kind).spawn.kind } : WAIT;
}

/**
 * Where a spawner at `from` puts its spawn (docs/OPEN-QUESTIONS.md): the
 * free neighbour (top layer is footing and not ink, no creature) closest to the player
 * by the reach field, ties in DIRS order. Null when none is free or none
 * reaches the player. Pure; the renderer marks the same cell.
 */
export function spawnSpot(board, from, field) {
  let best = null;
  let bestD = Infinity;
  for (const name in DIRS) {
    const col = from.col + DIRS[name].dc;
    const row = from.row + DIRS[name].dr;
    if (!inBounds(board, col, row)) continue;
    const top = topLayer(board, col, row);
    if (!enemyFooting(top) || top.creature) continue;
    const d = field ? field[cellIndex(board, col, row)] : 0;
    if (d < 0 || d >= bestD) continue;
    best = { col, row };
    bestD = d;
  }
  return best;
}

/**
 * Cells spawners fill at the end of this turn, as the enemy phase would
 * pick them (core/turn.js runEnemies): each unpinned spawner whose
 * `sprout` reads 1 and that has a path to the player, judged before the
 * player acts. A move or fold this turn can change the pick (or stop the
 * spawn), so the renderer shows it as a cue, not a promise.
 */
export function pendingSpawns(board, playerId) {
  const out = [];
  const player = findCreature(board, playerId);
  if (!player) return out;
  const field = reachField(board, player);
  for (const id of actingEnemies(board)) {
    const me = findCreature(board, id);
    if (!creatureDef(me.creature.kind).spawn || me.creature.sprout !== 1) continue;
    if (fieldAt(board, field, me.col, me.row) <= 0) continue; // stranded: the count waits
    const at = spawnSpot(board, me, field);
    if (at) out.push(at);
  }
  return out;
}

// Paper Wasp (docs/03): stationary; stings the player when it stands in a
// clear line (sightLanes). A pinned player can't be attacked.
function planSting(board, me, { player }) {
  if (!player || !player.top) return WAIT;
  const range = creatureDef(me.creature.kind).range || 1;
  for (const lane of sightLanes(board, me, range)) {
    const end = lane[lane.length - 1];
    if (end && end.col === player.col && end.row === player.row) return { type: 'shoot', to: { ...end } };
  }
  return WAIT;
}

/**
 * The cells a ranged attacker at `from` ({col, row}) can see, as one list
 * per direction (DIRS order), nearest first, up to `range` steps. A lane
 * stops before a blocker and at the first creature (that cell included):
 *   - a solid top tile (not walkable, not a hole: wall, lock, shut gate)
 *   - a stack taller than the attacker's own: a layer stacked over the
 *     line of sight (docs/03). A creature standing on a taller stack is
 *     still in sight (the shot goes up to it); only taller stacks in
 *     between block (playtest round 2)
 * Holes and empty cells don't block: the shot flies over them. Pure; the
 * renderer draws the same lanes.
 */
export function sightLanes(board, from, range) {
  const own = stackHeight(board, from.col, from.row);
  const lanes = [];
  for (const name in DIRS) {
    const lane = [];
    for (let k = 1; k <= range; k++) {
      const col = from.col + DIRS[name].dc * k;
      const row = from.row + DIRS[name].dr * k;
      if (!inBounds(board, col, row)) break;
      const top = topLayer(board, col, row);
      if (top) {
        const def = tileDef(top.tile);
        if (!def.walkable && !def.hole) break;
        if (!top.creature && stackHeight(board, col, row) > own) break;
      }
      lane.push({ col, row });
      if (top && top.creature) break;
    }
    lanes.push(lane);
  }
  return lanes;
}

function stepOrder(dc, dr) {
  const h = dc < 0 ? 'left' : 'right';
  const v = dr < 0 ? 'up' : 'down';
  const hBack = h === 'left' ? 'right' : 'left';
  const vBack = v === 'up' ? 'down' : 'up';
  return Math.abs(dc) >= Math.abs(dr) ? [h, v, vBack, hBack] : [v, h, hBack, vBack];
}

/**
 * Seeded enemy placement for boards without a template (dev floors until
 * the Phase 3b floor templates): `count` enemies of `kind` on free footing
 * cells at least `minDist` steps (Manhattan) from `avoid`. Returns
 * createFloorState()'s `enemies` list; fewer if the board runs out of room.
 */
export function scatterEnemies(board, rng, { kind, count, avoid, minDist = 3 }) {
  const spots = [];
  for (let row = 0; row < board.h; row++) {
    for (let col = 0; col < board.w; col++) {
      const top = topLayer(board, col, row);
      if (!isFooting(top) || top.creature) continue;
      if (avoid && Math.abs(col - avoid.col) + Math.abs(row - avoid.row) < minDist) continue;
      spots.push({ col, row });
    }
  }
  return shuffle(rng, spots).slice(0, count).map((at) => ({ kind, ...at }));
}
