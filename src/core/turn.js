// Turn engine. Pure functions over plain-data floor state; no DOM access.
//
//   FloorState = {
//     board,            the board (creatures, the player included, live on layers)
//     turn,             completed turns
//     charges,          fold charges left this floor
//     maxCharges,
//     keys,             keys the player carries
//     status,           'playing' | 'won' | 'lost'
//     outcome,          null, or { cause } once the floor ends ('fall', 'hp',
//                       or 'exit' / 'boss' for a win)
//     undo,             null, or { state, fold }: the state before the latest
//                       fold, while it can still be undone for free (that
//                       state's own undo chains back rules.undoDepth folds)
//     rules,            RULES values for this floor (relics and spirits set
//                       them, core/relics.js; plain data, constant per floor)
//     uses,             what's left of limited effects: { wards (hits to
//                       ignore this floor), freeLocks (locks that open
//                       without a key), landings (falls to survive; run-wide,
//                       carried by core/run.js), guard (the next hit this
//                       turn is negated), echo (folds this floor that take
//                       no turn), rewinds (turns the player can take back;
//                       run-wide, like landings) }
//     traps,            spiked crease edges still live (Crease Trap):
//                       [{ cells, turns (enemy phases left), hit (ids
//                       already spiked by it) }]
//     prev,             null, or the state before the latest action, while
//                       uses.rewinds lasts (Rewind Charm; its own prev is null)
//     foldKills,        enemies the player's own folds killed this floor
//                       (dropped or crushed; not the boss), for paper
//                       scraps (core/scraps.js). Undo takes it back.
//     foldKillsBy,      the same by creature kind: { [kind]: n } (the
//                       Fold Book's tallies, D6 FB2)
//   }
//
// States are values: act() works on a copy and never mutates its input. The
// undo snapshot shares the previous state, so nothing may mutate a state in
// place.
//
// act(state, action) runs one player action, then (if it took a turn) each
// phase in TURN_PHASES, and returns { ok, state, events, reason }. Logic is
// complete when act() returns; `events` only describe what happened, in
// order, for the renderer to play back (render/playback.js).
//
// Actions:
//   { type: 'move', dir }   dir in DIRS; walking into a creature bumps it,
//                           into a lock with a key opens it and steps in
//   { type: 'wait' }
//   { type: 'fold', fold }  a crease (core/fold.js); costs one charge
//   { type: 'undo' }        free unfold of the latest fold (refunds its
//                           charge, enemies don't act); only until the
//                           player's next action
//   { type: 'takeback' }    Rewind Charm: the state before the latest
//                           action (a whole turn, enemy phase and all),
//                           once per use left; also from a lost floor
//
// Events (all carry plain data; with { snapshots: true } each also carries
// `board`, a copy of the board right after it, for step-by-step playback):
//   { type: 'move', id, from, to }
//   { type: 'bump', id, target, from, to }       attacker stays put
//   { type: 'shoot', id, target, from, to }      ranged hit (Paper Wasp)
//   { type: 'slide', id, from, to, path }        glided along a crease
//                                                (Creaseling; path: the
//                                                cells passed, `to` last)
//   { type: 'damage', id, amount, hp, at }
//   { type: 'death', id, creature, at }
//   { type: 'fall', id, creature, at }           into a void or empty cell,
//                                                or void-dropped by a fold
//   { type: 'pin', id, at }                      a fold covered it (docs/02)
//   { type: 'spawn', id, creature, at }          spawner `id` put `creature`
//                                                on `at` (Spore Bloom)
//   { type: 'drop', id, item, from, at }         a carrier that died or fell
//                                                on `from` left its item on `at`
//   { type: 'strand', id, at }                   a fold cut it off from the player
//   { type: 'rise', id, at }                     a void folded onto a flyer
//                                                (def `fly`): it rose onto
//                                                the void instead of falling
//   { type: 'wait', id }
//   { type: 'fold', fold, by? }                  by: the enemy that folded
//                                                (Great Crane); none for
//                                                the player's own fold
//   { type: 'unfold', fold }
//   { type: 'jaws', id, open, at }              a Lockjaw opened (bite next
//                                                turn) or closed its jaws
//   { type: 'mark', id, fold, n }                a boss marked a crease it
//                                                folds next turn (n: its
//                                                order, 1 or 2 in phase 3)
//   { type: 'fizzle', id, fold }                 its marked fold was invalid
//                                                when due: nothing happens
//   { type: 'swat', id, by, from, to }           a boss fold landed on the
//                                                player: moved from `from`
//                                                to `to` (a damage follows,
//                                                once per beat)
//   { type: 'flee', id, creature, from, to }     a hit or bumped boss flew away
//                                                (core/boss.js fleeSpot)
//   { type: 'sheet', id }                        boss `id`, hurt into a new
//                                                phase, laid the arena flat
//                                                (def boss.sheet: the floor
//                                                as it began; creatures
//                                                stay on their cells)
//   { type: 'pickup', id, item, at }             the player took an item
//   { type: 'unlock', at, by }                   by: 'walk' | 'fold' |
//                                                'master-key'
//   { type: 'gate', at, open, link }             environment phase
//   { type: 'defeat', cause }
//   { type: 'victory', cause }                   cause: 'exit' | 'boss'
//   { type: 'refund', amount, by }               a fold gave charges back
//                                                (rules.foldRefund; by: what
//                                                earned it: 'pin' | 'strand'
//                                                | 'fall')
//   { type: 'block', id, by, at }                a hit was negated (by: 'guard'
//                                                | 'ward' | 'wax')
//   { type: 'catch', id, at, from }              a fall into `at` was survived
//                                                (uses.landings); the
//                                                creature stays at `from`
//   { type: 'echo', lift? }                      the fold took no turn (lift: the Crab's)
//                                                (Echo Fold): play on
//   { type: 'trap', cells }                      the fold spiked these cells
//                                                (Crease Trap)
//   { type: 'spike', id, at }                    a trap hit an enemy (a
//                                                damage follows)
//   { type: 'tape', ids }                        undo unfolded these pinned
//                                                enemies; they stay stuck
//                                                (Sticky Tape)
//   { type: 'takeback' }                         a turn was taken back
//                                                (Rewind Charm)
//   { type: 'soak', at, layers }                 a fold landed plain paper on
//                                                ink: `layers` of it turned
//                                                to ink (2.1)
//   { type: 'ink', id, at }                      ink hurt a creature that
//                                                stepped or soaked onto it
//                                                (a damage follows)
// The Grand Mantis (B1, core/boss.js):
//   { type: 'mark', id, line, smooth, tagged?, quick? }  it marked straight
//                                                line `line` (a score key)
//                                                to cut next beat; smooth:
//                                                the cut it smooths away
//                                                then (tagged: there is
//                                                one); quick: it cuts every
//                                                turn now (phase 3)
//   { type: 'cut', id, line, cells }             it cut the line: `cells`
//                                                touch it (damages follow);
//                                                the line is now a score
//   { type: 'smooth', id, line, cap? }           a cut healed: smoothed away
//                                                (or, cap: the oldest, past
//                                                cut.cap cuts)
//   { type: 'tear', id, line, at }               the player's fold along its
//                                                cut `line` landed on it: the
//                                                cut is spent (a damage follows)
//   { type: 'parry', id, at }                    it parried a bump (after the
//                                                bump event): no damage
//   { type: 'rise', id, at, slice: true }        another fold landed on it:
//                                                it sliced through onto the top

import { DIRS, inBounds, getCell, topLayer, findCreature, cloneBoard, isFooting, cellIndex } from './board.js';
import { tileDef, itemDef, ITEM, TILE } from './tiles.js';
import { validateFold, applyFold, foldMoves, isDiagonal, isPocket, isVerb, creaseEdge } from './fold.js';
import { createCreature, creatureDef, isHeavy, isFlyer, CREATURE_DEFS } from './creatures.js';
import { actingEnemies, reachField, planEnemy, enemiesInReach, spawnSpot, fieldAt } from './enemies.js';
import {
  isBoss, marksCode, fleeSpot, spawnsNow, enteredSpawnPhase, minionSpot, minionCount, phaseOf,
  isCutter, cutsOf, cutsCode, slashCells, mantisMark, boardCuts, quickNow,
} from './boss.js';
import { syncGates, tickPlates, isLocked, unlockLayer, keyMeetsLock, spendKey } from './environment.js';
import { scoreAllows, scoredDiagonal, scoreKey } from './materials.js';

export { DIRS };

export const PLAYER_ID = 'player';
export const DEFAULT_FOLD_CHARGES = 3;
export const BUMP_DAMAGE = 1;
/** Damage a boss fold deals the player it lands on (core/boss.js swat). */
export const SWAT_DAMAGE = 1;

/**
 * Rule values the turn engine reads from FloorState.rules. These are the
 * hook points for relics and spirits (core/relics.js turns them into
 * values); a new rule-changing effect adds a field here, with a default
 * that keeps the base rules.
 *   undoDepth   consecutive folds the free undo can take back (docs/02: 1)
 *   foldRefund  charges a fold gives back when it pins, strands or drops an
 *               enemy (once per fold; never above maxCharges)
 *   wards       hits on the player ignored per floor (Laminate)
 *   foldGuard   after a fold, the next hit on the player that turn is
 *               negated (Folded Shield)
 *   freeLocks   locks per floor the player opens by walking in without a
 *               key (Master Key)
 *   stackBump   extra damage the player's bump deals to a creature on a
 *               stacked cell, 2+ layers (Paper Cut)
 *   plateHold   turns a plate stays pressed after its creature leaves
 *               (Heavy Stamp; core/environment.js)
 *   diagonal    diagonal creases can be played (Frog, Diagonal Crease;
 *               core/fold.js AXES)
 *   waxCoat     ranged hits on the player do nothing (Wax Coat)
 *   pinDamage   damage an enemy takes when the player's fold pins it
 *               (Sharp Edge; not the boss)
 *   tapeTurns   enemy turns an enemy stays stuck after undo unfolds the
 *               fold that pinned it (Sticky Tape); such an undo keeps the
 *               fold's charge spent
 *   trapTurns   enemy phases the player's crease edge stays spiked
 *               (Crease Trap; core/fold.js creaseEdge)
 *   echoFolds   folds per floor that take no turn (Echo Fold)
 *   pocket      one-lane folds can be played (Pocket Fold; fold.pocket)
 *   scout       the fold preview shows enemies' next actions (Scout's
 *               Eye; render only)
 *   compass     buried exits are drawn (Compass; render only)
 *   quickLifts  a fold that lifts flaps back (core/fold.js) takes no
 *               turn: enemies don't act (the Crab); it still costs a charge
 *   enemyDamage extra damage of an enemy's hit on the player: bumps,
 *               shots and the Crane's swat (Sharp Teeth twist, endless)
 *   noHints     the Hint button is off (Quiet Spirits twist; UI only)
 *   noLifts     a fold that would lift flaps back is refused ('no-lift';
 *               the Foil twist, endless, solver-checked per floor; the
 *               foil material, core/materials.js)
 *   scores      null, or the only creases that fold: score keys (card,
 *               core/materials.js); others are refused ('not-scored'), and
 *               a scored diagonal needs no rules.diagonal
 *   verb        null, or the fold verb this floor may play (D5: 'tuck',
 *               'flip', 'pleat'; core/fold.js VERB_DEFS), `verbFolds`
 *               times per floor (uses.verb); another verb is refused
 *               ('no-verb'), and so is one with no use left ('verb-spent')
 *   verbFolds   verb folds per floor (default 1)
 */
export const DEFAULT_RULES = Object.freeze({
  undoDepth: 1, foldRefund: 0, wards: 0, foldGuard: false, freeLocks: 0, stackBump: 0, plateHold: 0,
  diagonal: false, waxCoat: false, pinDamage: 0, tapeTurns: 0, trapTurns: 0, echoFolds: 0, pocket: false,
  scout: false, compass: false, quickLifts: false, enemyDamage: 0, noHints: false, noLifts: false,
  blotting: false, wetInk: 0, scores: null, verb: null, verbFolds: 1,
});

/** Damage a Crease Trap spike deals. */
export const SPIKE_DAMAGE = 1;

/** Damage ink deals a creature that steps or soaks onto it (2.1). */
export const INK_DAMAGE = 1;

/**
 * Start a floor: places the player on the top layer of `player` ({col,row},
 * default: defaultStart), then each of `enemies` ([{ kind, col, row, id?,
 * item? }], ids default to `${kind}-${n}`; `item` overrides what a carrier
 * holds, null for nothing). The input board is not mutated.
 * `hp` / `maxHp` carry the player's HP between floors (default: full);
 * `rules` overrides DEFAULT_RULES fields. `landings` is how many falls
 * the player survives (Soft Landing; run-wide, so the run passes it in);
 * `rewinds` likewise, the turns the player can take back (Rewind Charm).
 */
export function createFloorState({
  board, player = null, enemies = [], charges = DEFAULT_FOLD_CHARGES, hp, maxHp, rules = null, landings = 0,
  rewinds = 0,
} = {}) {
  const next = cloneBoard(board);
  // A boss that lays the arena flat (def boss.sheet) needs the floor as it
  // began, before anyone stands on it. Never changed, so copies share it.
  const sheet = enemies.some((e) => (CREATURE_DEFS[e.kind]?.boss || {}).sheet) ? cloneBoard(board) : null;
  // A boss that cuts score lines (the Grand Mantis) adds to the live
  // scores (liveScores); constant per floor, so foldCheck skips the board
  // scan everywhere else.
  const cutter = enemies.some((e) => !!(CREATURE_DEFS[e.kind]?.boss || {}).cut);
  const at = player || defaultStart(next);
  const layer = at && topLayer(next, at.col, at.row);
  if (!layer || !isFooting(layer) || layer.creature) throw new Error('No safe start cell for the player');
  layer.creature = createCreature('player', { id: PLAYER_ID, hp, maxHp });
  enemies.forEach((e, n) => {
    const spot = topLayer(next, e.col, e.row);
    if (!spot || !isFooting(spot) || spot.creature) throw new Error(`No room for ${e.kind} at ${e.col},${e.row}`);
    spot.creature = createCreature(e.kind, { id: e.id || `${e.kind}-${n}` });
    if (e.item !== undefined) {
      if (e.item) spot.creature.item = e.item;
      else delete spot.creature.item;
    }
  });
  syncGates(next); // a creature may start on a plate
  const floorRules = { ...DEFAULT_RULES, ...rules };
  return {
    board: next, turn: 0, charges, maxCharges: charges, keys: 0, status: 'playing', outcome: null, undo: null,
    rules: floorRules,
    foldKills: 0,
    foldKillsBy: {},
    uses: {
      wards: floorRules.wards, freeLocks: floorRules.freeLocks, landings, guard: false, echo: floorRules.echoFolds, rewinds,
      verb: floorRules.verb ? floorRules.verbFolds : 0,
    },
    traps: [],
    prev: null,
    sheet,
    pendingSheet: null,
    cutter,
  };
}

/**
 * Deterministic start cell: bottom-centre, else the nearest cell (by
 * distance, then row-major) whose top layer is walkable, solid and free.
 */
export function defaultStart(board) {
  const goal = { col: Math.floor(board.w / 2), row: board.h - 1 };
  let best = null;
  let bestD = Infinity;
  for (let row = 0; row < board.h; row++) {
    for (let col = 0; col < board.w; col++) {
      const layer = topLayer(board, col, row);
      if (!isFooting(layer) || layer.creature) continue;
      const d = Math.abs(col - goal.col) + Math.abs(row - goal.row);
      if (d < bestD) {
        best = { col, row };
        bestD = d;
      }
    }
  }
  return best;
}

/** The player's creature data, or null once it has left the board. */
export function playerOf(state) {
  const p = findCreature(state.board, PLAYER_ID);
  return p ? p.creature : null;
}

export function canUndo(state) {
  return state.status === 'playing' && !!state.undo;
}

/** Whether the Rewind Charm can take back the latest action (also on a lost floor). */
export function canTakeBack(state) {
  return state.status !== 'won' && !!state.prev && (state.uses.rewinds || 0) > 0;
}

/**
 * Whether `fold` can be played now: the fold must be valid on the board, a
 * diagonal crease needs rules.diagonal, and a charge must be left. Returns
 * validateFold()'s result with any extra reasons ({ code: 'no-diagonal' },
 * { code: 'no-charges' }, { code: 'not-scored' }: card) folded in first.
 */
export function foldCheck(state, fold) {
  const check = validateFold(state.board, fold);
  const extra = [];
  const scores = liveScores(state);
  const scored = scores && { scores };
  if (!scoreAllows(scored, fold)) extra.push({ code: 'not-scored' });
  else if (isDiagonal(fold) && !(state.rules && state.rules.diagonal) && !scoredDiagonal(scored, fold)) extra.push({ code: 'no-diagonal' });
  if (isPocket(fold) && !(state.rules && state.rules.pocket)) extra.push({ code: 'no-pocket' });
  if (isVerb(fold)) {
    if (!state.rules || state.rules.verb !== fold.verb) extra.push({ code: 'no-verb' });
    else if (!(state.uses && state.uses.verb > 0)) extra.push({ code: 'verb-spent' });
  }
  if (state.rules && state.rules.noLifts && check.lift) extra.push({ code: 'no-lift' });
  if (state.charges <= 0) extra.push({ code: 'no-charges' });
  if (!extra.length) return check;
  return { ...check, ok: false, reasons: [...extra, ...check.reasons] };
}

/**
 * The score lines that fold now (B1): the floor's `rules.scores` (card)
 * plus every cut a cutting boss (the Grand Mantis) has made, or null when
 * the floor has no scores (paper: everything folds, so its cuts only mark
 * the weapon). Every reader of the scores goes through this: foldCheck,
 * the fold gesture and keys, the renderer, the solver (core/solver.js).
 */
export function liveScores(state) {
  const scores = state.rules && state.rules.scores;
  if (!scores || !state.cutter) return scores || null;
  const cuts = boardCuts(state.board).map((c) => c.key).filter((k) => !scores.includes(k));
  return cuts.length ? [...scores, ...cuts] : scores;
}

/**
 * What a landing stack does to the creature on the destination's top layer
 * (docs/02): 'drop' when the new top layer is a hole (void drop: it falls),
 * 'pin' otherwise (it is covered: can't act, can't be attacked), 'heavy'
 * when it can't be pinned (the fold is invalid: core/fold.js), or null
 * when nobody stands there. A flyer (def `fly`) under a void 'rise's onto
 * it instead of falling, or is pinned under one that carries a creature
 * (riseOver). Pure; used by resolveFold and the fold preview.
 */
export function coverEffect(board, from, to, fold = null, { dest: givenDest, top = null } = {}) {
  // `dest` / `top` (D5, the fold preview): the layer the landing covers
  // (null: nothing stays there) and the landing's new top (a flip's is the
  // moved stack's bottom layer), when they aren't the cells' own tops.
  const dest = givenDest !== undefined ? givenDest : topLayer(board, to.col, to.row);
  const src = top || topLayer(board, from.col, from.row);
  if (!dest || !dest.creature || !src) return null;
  if (isCutter(dest.creature)) return cutterCover(dest.creature, src, fold);
  if (tileDef(src.tile).hole) {
    if (!isFlyer(dest.creature)) return 'drop';
    return riseOver(dest.creature, src) ? 'rise' : 'pin';
  }
  return isHeavy(dest.creature) ? 'heavy' : 'pin';
}

/**
 * A landing on a cutting boss (B1): 'cut' when the player's fold runs
 * along one of its cuts (a hit; `fold` null: a boss's own fold, never
 * one), 'pin' when the landing carries a rider onto it (no room above),
 * else 'slice' (it slices through and stands on top).
 */
function cutterCover(creature, top, fold) {
  if (fold && cutsOf(creature).includes(scoreKey(fold))) return 'cut';
  return top.creature ? 'pin' : 'slice';
}

/**
 * Whether `creature`, covered by a landing whose new top is the void
 * layer `top`, rises onto it rather than falling (M1): only a flyer, and
 * only onto a void nobody rides. A flyer under a void that carries a
 * creature (only another flyer can stand on one) is pinned under it.
 */
function riseOver(creature, top) {
  return isFlyer(creature) && !top.creature;
}

/**
 * How many of the `count` top layers leaving `from` turn to ink when they
 * land on `to` (2.1): none unless `to`'s top is ink; then the moved stack
 * soaks it up from its bottom layer while those are plain floor. The
 * stack's top is ink after the landing when this equals `count`. Pure;
 * the fold preview reads it too.
 */
export function soakCount(board, from, to, count) {
  const dest = topLayer(board, to.col, to.row);
  if (!dest || !tileDef(dest.tile).ink || !(count > 0)) return 0;
  const layers = getCell(board, from.col, from.row).layers;
  let n = 0;
  for (let k = layers.length - count; k < layers.length && layers[k].tile === TILE.FLOOR; k++) n += 1;
  return n;
}

/**
 * Creature effects of a fold that just landed (applyFold's `landings`, on
 * s.board): pin or void-drop whoever was covered (a flyer under a void
 * rises onto it: coverEffect). Strands are found by
 * runFold, which can compare reach before and after. `swat` is the id of
 * the boss that folded, if one did: a player it covers is swatted (moved
 * out and hit, or only moved when `hurt` is false) instead of pinned or
 * dropped. A pinned boss loses its mark. `pinDamage` hurts each enemy
 * pinned (Sharp Edge; not the boss). Returns whether it swatted.
 */
export function resolveFold(s, landings, emit, {
  swat = null, hurt = true, pinDamage = 0, fold = null,
} = {}) {
  let swatted = false;
  for (const l of landings) {
    if (s.status !== 'playing') break; // a boss drop won (or a fall lost) the floor
    const cell = getCell(s.board, l.to.col, l.to.row);
    const at = { col: l.to.col, row: l.to.row };
    if (l.under) {
      tuckLanding(s, cell, l, at, pinDamage, emit);
      continue;
    }
    // A flip (D5): the moved stack's rider is now its lowest layer, under
    // its own paper; the stack's old top (key and all) lies on the cell.
    if (l.flip && l.count > 1 && cell.layers[l.baseHeight].creature) {
      pinCovered(s, cell.layers[l.baseHeight], at, pinDamage, emit);
    }
    const lower = l.baseHeight > 0 ? cell.layers[l.baseHeight - 1] : null;
    const meet = keyMeetsLock(lower, cell.layers[l.flip ? l.baseHeight : cell.layers.length - 1]);
    if (meet) {
      unlockLayer(meet.lock);
      spendKey(meet.key);
      emit({ type: 'unlock', at, by: 'fold' });
    }
    if (lower && tileDef(lower.tile).ink) soak(s, cell, l.baseHeight, at, emit);
    const covered = lower ? lower.creature : null;
    if (!covered) continue;
    if (swat && covered.id === PLAYER_ID) {
      swatPlayer(s, lower, at, swat, hurt, emit);
      swatted = true;
      continue;
    }
    const top = cell.layers[cell.layers.length - 1];
    if (isCutter(covered) && !swat) {
      cutterLanding(s, lower, top, at, fold, emit);
      continue;
    }
    const hole = tileDef(top.tile).hole;
    if (hole && riseOver(covered, top)) {
      lower.creature = null; // a flyer: the void can't drop it, so it rises onto it
      top.creature = covered;
      emit({ type: 'rise', id: covered.id, at });
    } else if (hole && !isFlyer(covered)) fall(s, covered, at, emit);
    else pinCovered(s, lower, at, pinDamage, emit);
  }
  if (s.pendingSheet) freshSheet(s, emit);
  return swatted;
}

// The creature on `layer` (at `at`) was just covered: pinned (docs/02).
// A boss's mark and a guard's warning are off; Sharp Edge hurts it.
function pinCovered(s, layer, at, pinDamage, emit) {
  const covered = layer.creature;
  if (isBoss(covered)) {
    covered.mark = null; // pinned: its fold fizzles
    if (covered.smooth) covered.smooth = null;
  }
  if (covered.jaws) covered.jaws = false; // pinned: its warning is off
  emit({ type: 'pin', id: covered.id, at: { ...at } });
  if (pinDamage > 0 && covered.id !== PLAYER_ID && !isBoss(covered)) hurtPinned(s, layer, at, pinDamage, emit);
}

// A tuck's landing (D5): the moved layers are the cell's bottom
// `l.count`, under `l.under` layers that stayed on top. Its rider is
// pinned under them (validateFold refused a player or a heavy one), and a
// key meets a lock across the seam (the moved top, the old bottom).
function tuckLanding(s, cell, l, at, pinDamage, emit) {
  const seamLow = cell.layers[l.count - 1];
  const meet = keyMeetsLock(seamLow, cell.layers[l.count]);
  if (meet) {
    unlockLayer(meet.lock);
    spendKey(meet.key);
    emit({ type: 'unlock', at: { ...at }, by: 'fold' });
  }
  if (seamLow.creature) pinCovered(s, seamLow, at, pinDamage, emit);
}

// The player's fold landed on a cutting boss (on `lower`; `top` is the
// landed stack's top) at `at` (B1, cutterCover): along one of its cuts it
// is hit (the cut is spent, then bossHit: phase, sheet, flight); with a
// rider landing on it, pinned (mark cleared); else it slices through onto
// the top, mark kept.
function cutterLanding(s, lower, top, at, fold, emit) {
  const covered = lower.creature;
  const effect = cutterCover(covered, top, fold);
  if (effect === 'cut') {
    const line = scoreKey(fold);
    covered.cuts = cutsCode(cutsOf(covered).filter((k) => k !== line));
    if (covered.smooth === line) covered.smooth = null;
    lower.creature = null;
    emit({ type: 'tear', id: covered.id, line, at: { ...at } });
    bossHit(s, covered, at, creatureDef(covered.kind).boss.hit, emit);
  } else if (effect === 'pin') {
    covered.mark = null;
    covered.smooth = null;
    emit({ type: 'pin', id: covered.id, at });
  } else {
    lower.creature = null;
    top.creature = covered;
    emit({ type: 'rise', id: covered.id, at, slice: true });
  }
}

// Ink under a landing at `at` (cell layers from `base` up just landed):
// plain floor soaks it up from the bottom; a stack whose top turns to ink
// hurts whoever rides it.
function soak(s, cell, base, at, emit) {
  const layers = cell.layers;
  let n = 0;
  for (let k = base; k < layers.length && layers[k].tile === TILE.FLOOR; k++) {
    layers[k].tile = TILE.INK;
    n += 1;
  }
  if (!n) return;
  emit({ type: 'soak', at: { ...at }, layers: n });
  if (base + n === layers.length) inkHit(s, at, emit);
}

// The creature on top at `at` was just put on ink: INK_DAMAGE, not a hit
// (no Laminate or Folded Shield block). The boss and flyers (def `fly`)
// never take it, and it makes no event for them. Relics
// (F1): Blotting Paper (`blotting`) spares the player; Wet Ink (`wetInk`)
// adds to what an enemy takes.
function inkHit(s, at, emit) {
  const top = topLayer(s.board, at.col, at.row);
  const creature = top && top.creature;
  if (!creature || isBoss(creature) || isFlyer(creature)) return;
  const you = creature.id === PLAYER_ID;
  if (you && s.rules.blotting) {
    emit({ type: 'ink', id: creature.id, at: { ...at }, blotted: true }); // Blotting Paper
    return;
  }
  emit({ type: 'ink', id: creature.id, at: { ...at } });
  damageAt(s, at, INK_DAMAGE + (you ? 0 : s.rules.wetInk), emit, { blockable: false });
}

// A creature pinned on `layer` (covered at `at`) takes `amount` damage; at
// 0 HP it dies there and drops what it carried (Sharp Edge).
function hurtPinned(s, layer, at, amount, emit) {
  const creature = layer.creature;
  creature.hp = Math.max(0, creature.hp - amount);
  emit({ type: 'damage', id: creature.id, amount, hp: creature.hp, at: { ...at } });
  if (creature.hp > 0) return;
  layer.creature = null;
  emit({ type: 'death', id: creature.id, creature, at: { ...at } });
  dropItem(s, creature, at, emit);
}

// A boss fold landed on the player (on `layer`, now covered at `at`): out
// to the nearest free footing (the new top of `at` if it is one), then 1
// damage (none when `hurt` is false: a second swat in one beat). Nowhere
// to go: the player falls.
function swatPlayer(s, layer, at, by, hurt, emit) {
  const player = layer.creature;
  layer.creature = null;
  const to = nearestFreeFooting(s.board, at);
  if (!to) {
    fall(s, player, at, emit);
    return;
  }
  topLayer(s.board, to.col, to.row).creature = player;
  emit({ type: 'swat', id: PLAYER_ID, by, from: { ...at }, to });
  if (hurt) damageAt(s, to, SWAT_DAMAGE + s.rules.enemyDamage, emit);
}

// ---------------------------------------------------------------------------
// Actions. Each run(state, action, emit) mutates the working copy and
// returns null on success or a rejection reason. A rejected action leaves
// the state unchanged and takes no turn. An optional check(state, action)
// rejects early, before the state is copied (the solver tries many folds
// that can't be played).

const ACTIONS = {
  move: { takesTurn: true, run: runMove },
  wait: { takesTurn: true, run: runWait },
  fold: { takesTurn: true, run: runFold, check: checkFold },
};

/**
 * Phases after a turn-taking player action, in order (docs/02 turn order).
 * Each run(state, emit, turn) mutates the working copy; `turn` = { action }
 * is the player's action this turn. They stop once the floor has ended.
 */
export const TURN_PHASES = [
  { id: 'enemies', run: runEnemies },
  { id: 'environment', run: runEnvironment },
  { id: 'outcome', run: runOutcome },
];

/**
 * What one act() call notes for itself while it runs (reset per action):
 * `lifted` (runFold: the Crab's instant lift), `fresh` (ids spawned
 * during the player's action; runEnemies skips them) and `foldCheck`
 * (checkFold's result, which runFold applies). Kept off the state
 * so every state keeps one shape (H1: `delete` on a state slowed every
 * later read of it, in the solver's hot loop).
 */
let scratch = { lifted: false, fresh: [], foldCheck: null };

export function act(state, action, { snapshots = false } = {}) {
  const reject = (reason) => ({ ok: false, state, events: [], reason });
  if (!action || typeof action !== 'object') return reject('bad-action');
  if (action.type === 'takeback') return runTakeback(state, snapshots);
  if (state.status !== 'playing') return reject('game-over');
  if (action.type === 'undo') return runUndo(state, snapshots);

  const handler = ACTIONS[action.type];
  if (!handler) return reject('bad-action');
  scratch = { lifted: false, fresh: [], foldCheck: null };
  const early = handler.check ? handler.check(state, action) : null;
  if (early) return reject(early);
  const next = {
    ...state, board: cloneBoard(state.board), undo: null, uses: { ...state.uses },
    // Rewind Charm: one step back, never a chain.
    prev: state.uses.rewinds > 0 ? { ...state, prev: null } : null,
  };
  const events = [];
  const emit = (ev) => {
    if (snapshots) ev.board = cloneBoard(next.board);
    events.push(ev);
    return ev;
  };

  const reason = handler.run(next, action, emit, state);
  if (reason) return reject(reason);
  let takesTurn = handler.takesTurn;
  if (scratch.lifted && next.status === 'playing') {
    takesTurn = false; // the Crab: a lift is instant (an Echo Fold use is kept)
    emit({ type: 'echo', lift: true });
  } else if (action.type === 'fold' && next.uses.echo > 0 && next.status === 'playing') {
    next.uses.echo -= 1; // Echo Fold: enemies don't answer this one
    takesTurn = false;
    emit({ type: 'echo' });
  }
  if (takesTurn) {
    for (const phase of TURN_PHASES) {
      if (next.status !== 'playing') break;
      phase.run(next, emit, { action });
    }
    next.turn += 1;
    next.uses.guard = false; // Folded Shield lasts one turn cycle
    if (next.traps && next.traps.length) {
      next.traps = next.traps.map((t) => ({ ...t, turns: t.turns - 1 })).filter((t) => t.turns > 0);
    }
  }
  return { ok: true, state: next, events, reason: null };
}

function runMove(s, action, emit) {
  const dir = DIRS[action.dir];
  if (!dir) return 'bad-action';
  const me = findCreature(s.board, PLAYER_ID);
  if (!me) return 'no-player';
  if (!me.top) return 'pinned'; // covered by a fold: can't walk out from under
  const from = { col: me.col, row: me.row };
  const to = { col: me.col + dir.dc, row: me.row + dir.dr };
  if (!inBounds(s.board, to.col, to.row)) return 'edge';

  const dest = topLayer(s.board, to.col, to.row);
  if (dest && dest.creature) {
    emit({ type: 'bump', id: PLAYER_ID, target: dest.creature.id, from, to });
    const boss = isBoss(dest.creature) && creatureDef(dest.creature.kind).boss;
    if (boss && !boss.bump) {
      if (boss.startle === false) emit({ type: 'parry', id: dest.creature.id, at: { ...to } }); // the Mantis: no flight either
      else startle(s, dest, to, emit); // no damage: it only flees
      return null;
    }
    const stacked = getCell(s.board, to.col, to.row).layers.length >= 2;
    damageAt(s, to, BUMP_DAMAGE + (stacked ? s.rules.stackBump : 0), emit);
    return null;
  }
  if (isLocked(dest)) {
    let by = 'walk';
    if (s.keys > 0) s.keys -= 1;
    else if (s.uses.freeLocks > 0) {
      s.uses.freeLocks -= 1;
      by = 'master-key';
    } else return 'locked';
    unlockLayer(dest);
    emit({ type: 'unlock', at: { ...to }, by });
  }
  if (dest && !tileDef(dest.tile).walkable) return tileDef(dest.tile).powered ? 'gate-closed' : 'blocked';
  if (!stepCreature(s, me, to, emit) || s.status !== 'playing') return null; // fell, or caught
  if (dest.item && itemDef(dest.item).pickup) {
    emit({ type: 'pickup', id: PLAYER_ID, item: dest.item, at: { ...to } });
    if (dest.item === ITEM.KEY) s.keys += 1;
    dest.item = null;
  }
  // Reaching the exit ends the floor at once: enemies don't get a last turn.
  if (tileDef(dest.tile).exit) win(s, 'exit', emit);
  return null;
}

function runWait(s, action, emit) {
  if (!findCreature(s.board, PLAYER_ID)) return 'no-player';
  emit({ type: 'wait', id: PLAYER_ID });
  return null;
}

function checkFold(s, action) {
  const check = foldCheck(s, action.fold);
  scratch.foldCheck = check; // runFold applies the fold with it (the same board, cloned)
  if (check.ok) return null;
  const code = check.reasons[0]?.code;
  return code === 'no-charges' || code === 'no-diagonal' || code === 'no-pocket' || code === 'no-lift'
    || code === 'no-verb' || code === 'verb-spent' || code === 'buried' ? code : 'invalid-fold';
}

// checkFold already passed (act runs it first).
function runFold(s, action, outerEmit, before) {
  let landings = [];
  // s.board is act()'s own clone of the board checkFold checked.
  s.board = applyFold(s.board, action.fold, {
    check: scratch.foldCheck,
    inPlace: true,
    resolve: (b, l) => {
      landings = l;
      return b;
    },
  });
  s.charges -= 1;
  if (isVerb(action.fold)) s.uses.verb -= 1;
  if (s.rules.quickLifts && foldMoves(before.board, action.fold).lift) scratch.lifted = true; // act() reads it
  if (s.rules.foldGuard) s.uses.guard = true;
  // The whole prior state, so undo also restores charges and anything the
  // enemy phase did after the fold. With undoDepth > 1 it keeps its own
  // undo, so consecutive folds unwind one at a time.
  const depth = (s.rules && s.rules.undoDepth) || 1;
  s.undo = { state: { ...before, undo: trimUndo(before.undo, depth - 1) }, fold: { ...action.fold } };
  const effects = [];
  const emit = (ev) => {
    effects.push(ev);
    return outerEmit(ev);
  };
  emit({ type: 'fold', fold: { ...action.fold } });
  resolveFold(s, landings, emit, { pinDamage: s.rules.pinDamage || 0, fold: action.fold });

  // Strand: an enemy that could reach the player before the fold, is still
  // free to act, and now has no path.
  const reachBefore = enemiesInReach(before.board, PLAYER_ID);
  const reachAfter = enemiesInReach(s.board, PLAYER_ID);
  for (const id of reachBefore) {
    const e = reachAfter.has(id) ? null : findCreature(s.board, id);
    if (e && e.top) emit({ type: 'strand', id, at: { col: e.col, row: e.row } });
  }
  refundFold(s, effects, emit);
  const killed = foldKills(effects);
  s.foldKills = (s.foldKills || 0) + killed.length;
  if (killed.length) s.foldKillsBy = tally(s.foldKillsBy, killed);
  if (s.rules.tapeTurns > 0) {
    // Sticky Tape: who this fold pinned (and still is), for its undo.
    const taped = effects.filter((ev) => ev.type === 'pin' && ev.id !== PLAYER_ID && findCreature(s.board, ev.id)).map((ev) => ev.id);
    if (taped.length) s.undo.taped = taped;
  }
  if (s.rules.trapTurns > 0 && s.status === 'playing') {
    const cells = creaseEdge(s.board, action.fold);
    s.traps = [...(s.traps || []), { cells, turns: s.rules.trapTurns, hit: [] }];
    emit({ type: 'trap', cells: cells.map((c) => ({ ...c })) });
  }
  return null;
}

// Enemies (not the player, not the boss) that a player's fold killed:
// dropped into a void or killed by the fold's effects (Sharp Edge).
// Returns their kinds, one per enemy.
function foldKills(effects) {
  const dead = new Map();
  for (const ev of effects) {
    if ((ev.type === 'fall' || ev.type === 'death') && ev.id !== PLAYER_ID && !isBoss(ev.creature)) dead.set(ev.id, ev.creature.kind);
  }
  return [...dead.values()];
}

/** `by` ({ [kind]: n }) with one more of each of `kinds`, as a new object. */
function tally(by, kinds) {
  const out = { ...(by || {}) };
  for (const k of kinds) out[k] = (out[k] || 0) + 1;
  return out;
}

/** An undo chain cut to at most `n` folds (n = 0: none). */
function trimUndo(undo, n) {
  if (!undo || n <= 0) return null;
  return { state: { ...undo.state, undo: trimUndo(undo.state.undo, n - 1) }, fold: undo.fold };
}

// rules.foldRefund (Recycled Crease): a fold that pins, strands or drops an
// enemy gives charges back, once per fold.
function refundFold(s, effects, emit) {
  const amount = Math.min((s.rules && s.rules.foldRefund) || 0, s.maxCharges - s.charges);
  if (amount <= 0) return;
  const hit = effects.find((ev) => (ev.type === 'pin' || ev.type === 'strand' || ev.type === 'fall')
    && ev.id !== PLAYER_ID);
  if (!hit) return;
  s.charges += amount;
  emit({ type: 'refund', amount, by: hit.type });
}

function runUndo(state, snapshots) {
  if (!state.undo) return { ok: false, state, events: [], reason: 'no-undo' };
  let restored = state.undo.state;
  const events = [{ type: 'unfold', fold: { ...state.undo.fold } }];
  const taped = state.undo.taped;
  if (taped) {
    // Sticky Tape: the enemies it pinned stay stuck, and the charge stays
    // spent (or fold and undo would stun for free).
    const board = cloneBoard(restored.board);
    for (const id of taped) {
      const c = findCreature(board, id);
      if (c) c.creature.stuck = Math.max(c.creature.stuck || 0, restored.rules.tapeTurns);
    }
    restored = { ...restored, board, charges: Math.max(0, restored.charges - 1) };
    events.push({ type: 'tape', ids: taped.slice() });
  }
  if (snapshots) for (const ev of events) ev.board = cloneBoard(restored.board);
  return { ok: true, state: restored, events, reason: null };
}

// Rewind Charm: back to the state before the latest action, one use spent.
// Its free undo is dropped: that undo's state still holds the use.
function runTakeback(state, snapshots) {
  if (!canTakeBack(state)) return { ok: false, state, events: [], reason: 'no-rewind' };
  const restored = {
    ...state.prev, undo: null, prev: null, uses: { ...state.prev.uses, rewinds: state.uses.rewinds - 1 },
  };
  const ev = { type: 'takeback' };
  if (snapshots) ev.board = cloneBoard(restored.board);
  return { ok: true, state: restored, events: [ev], reason: null };
}

// Enemies act once each, in actingEnemies() order (docs/02). The player
// doesn't move during this phase and creatures don't block the reach field,
// so one field serves the whole phase. Slow enemies (def `pace`) sit out
// while their `rest` counts down. Fold-aware AI (Creaseling) gets the
// crease the player folded this turn. Spawners (def `spawn`) count down
// `sprout` while they have a path to the player and spawn when it reaches
// 1; with no free neighbour they stay ready. Spawns act from next turn.
// `scratch.fresh` lists ids spawned during the player's action (a boss's
// phase-entry minion); like every spawn they act from next turn.
function runEnemies(s, emit, { action } = {}) {
  const fresh = scratch.fresh;
  const player = findCreature(s.board, PLAYER_ID);
  if (!player) return;
  const fold = action && action.type === 'fold' ? action.fold : null;
  // flyField: the flyers' field (def `fly`), built when the first one acts.
  // noLifts: foil (A3) binds the Great Crane's folds too (core/boss.js).
  const ctx = { field: reachField(s.board, player), flyField: null, player, fold, noLifts: !!s.rules.noLifts };
  for (const id of actingEnemies(s.board)) {
    if (fresh.includes(id)) continue;
    if (s.status !== 'playing') break;
    const me = findCreature(s.board, id);
    if (!me || !me.top) continue; // dropped or pinned by a boss fold this phase
    if (me.creature.stuck > 0) {
      me.creature.stuck -= 1; // Sticky Tape
      continue;
    }
    const def = creatureDef(me.creature.kind);
    if (def.pace > 1) {
      if (me.creature.rest > 0) {
        me.creature.rest -= 1;
        continue;
      }
      me.creature.rest = def.pace - 1;
    }
    if (def.spawn) {
      if (fieldAt(s.board, ctx.field, me.col, me.row) <= 0) continue; // stranded: the count waits
      if (me.creature.sprout > 1) {
        me.creature.sprout -= 1;
        continue;
      }
    }
    if (def.fly && !ctx.flyField) ctx.flyField = reachField(s.board, ctx.player, true);
    const plan = planEnemy(s.board, id, ctx);
    if (plan.type === 'wait') continue;
    if (plan.type === 'bump' || plan.type === 'shoot') {
      const target = topLayer(s.board, plan.to.col, plan.to.row).creature;
      emit({ type: plan.type, id, target: target.id, from: { col: me.col, row: me.row }, to: { ...plan.to } });
      if (plan.type === 'shoot' && target.id === PLAYER_ID && s.rules.waxCoat) {
        emit({ type: 'block', id: target.id, by: 'wax', at: { ...plan.to } });
        continue;
      }
      damageAt(s, plan.to, (def.attack ?? BUMP_DAMAGE) + (target.id === PLAYER_ID ? s.rules.enemyDamage : 0), emit);
    } else if (plan.type === 'slide') {
      // slidePath only crosses free footing, so the slide never falls.
      getCell(s.board, me.col, me.row).layers[me.depth].creature = null;
      topLayer(s.board, plan.to.col, plan.to.row).creature = me.creature;
      emit({ type: 'slide', id, from: { col: me.col, row: me.row }, to: { ...plan.to }, path: plan.path.map((c) => ({ ...c })) });
      spikeAt(s, id, plan.to, emit);
    } else if (plan.type === 'jaws') {
      me.creature.jaws = plan.open;
      emit({ type: 'jaws', id, open: plan.open, at: { col: me.col, row: me.row } });
    } else if (plan.type === 'rest') {
      me.creature.wake -= 1; // the Mantis wakes (def boss.cut.wake)
    } else if (plan.type === 'mark' && plan.line) {
      mantisMarks(s, me.creature, plan, emit);
    } else if (plan.type === 'cut') {
      mantisCut(s, id, plan, ctx, emit);
    } else if (plan.type === 'mark') {
      me.creature.mark = marksCode(plan.folds);
      plan.folds.forEach((fold, k) => emit({ type: 'mark', id, fold: { ...fold }, n: k + 1 }));
    } else if (plan.type === 'crease') {
      bossCreases(s, me.creature, plan.folds, emit);
      // The board changed under everyone still to act.
      ctx.player = findCreature(s.board, PLAYER_ID);
      ctx.field = reachField(s.board, ctx.player);
      ctx.flyField = null;
    } else if (plan.type === 'spawn') {
      const spawn = createCreature(plan.kind, { id: `${id}-t${s.turn}` });
      topLayer(s.board, plan.to.col, plan.to.row).creature = spawn;
      me.creature.sprout = def.spawn.every;
      emit({ type: 'spawn', id, creature: { ...spawn }, at: { ...plan.to } });
    } else if (stepCreature(s, me, plan.to, emit)) {
      spikeAt(s, id, plan.to, emit);
    }
  }
}

// The Mantis marks the line it cuts next beat, and tags a cut to smooth
// then (core/boss.js mantisMark).
function mantisMarks(s, creature, plan, emit) {
  creature.mark = plan.line;
  creature.smooth = plan.smooth || null;
  const ev = { type: 'mark', id: creature.id, line: plan.line, smooth: creature.smooth };
  if (creature.smooth) ev.tagged = true;
  if (quickNow(creature)) ev.quick = true;
  emit(ev);
}

// The Mantis cuts its marked line (B1): the cut it tagged is smoothed
// away first; then every creature but a boss on the top layer of a cell
// touching the line takes cut.damage, as a hit (blockable), row-major;
// then the line joins its cuts as the newest (a line already cut moves to
// newest), and past cut.cap the oldest heals. In its quick phase it marks
// the next line at once, aimed where the player stands now.
function mantisCut(s, id, plan, ctx, emit) {
  let me = findCreature(s.board, id);
  const { cut } = creatureDef(me.creature.kind).boss;
  const c = me.creature;
  let cuts = cutsOf(c);
  if (c.smooth && cuts.includes(c.smooth)) {
    cuts = cuts.filter((k) => k !== c.smooth);
    emit({ type: 'smooth', id, line: c.smooth });
  }
  c.mark = null;
  c.smooth = null;
  const cells = slashCells(s.board, plan.line);
  emit({ type: 'cut', id, line: plan.line, cells: cells.map((x) => ({ ...x })) });
  for (const at of cells) {
    if (s.status !== 'playing') return;
    const top = topLayer(s.board, at.col, at.row);
    if (!top || !top.creature || isBoss(top.creature)) continue;
    const you = top.creature.id === PLAYER_ID;
    damageAt(s, at, cut.damage + (you ? s.rules.enemyDamage : 0), emit);
  }
  cuts = [...cuts.filter((k) => k !== plan.line), plan.line];
  while (cuts.length > cut.cap) {
    emit({ type: 'smooth', id, line: cuts[0], cap: true });
    cuts = cuts.slice(1);
  }
  c.cuts = cutsCode(cuts);
  if (!plan.again || s.status !== 'playing') return;
  me = findCreature(s.board, id);
  const player = findCreature(s.board, PLAYER_ID);
  if (!me || !me.top || !player) return;
  const mark = mantisMark(s.board, me, player, { noLifts: ctx.noLifts });
  if (mark) mantisMarks(s, c, mark, emit);
}

// Crease Trap: an enemy that just stepped or slid onto `at` takes
// SPIKE_DAMAGE from each live trap there that hasn't spiked it yet. A kill
// counts as a fold kill (the fold's own effect).
function spikeAt(s, id, at, emit) {
  if (!s.traps || !s.traps.length) return;
  for (const trap of s.traps) {
    const top = topLayer(s.board, at.col, at.row);
    if (!top || !top.creature || top.creature.id !== id || isBoss(top.creature)) return;
    if (trap.hit.includes(id) || !trap.cells.some((c) => c.col === at.col && c.row === at.row)) continue;
    s.traps = s.traps.map((t) => (t === trap ? { ...t, hit: [...t.hit, id] } : t));
    emit({ type: 'spike', id, at: { ...at } });
    const { hp, kind } = top.creature;
    damageAt(s, at, SPIKE_DAMAGE, emit);
    if (hp <= SPIKE_DAMAGE) {
      s.foldKills = (s.foldKills || 0) + 1;
      s.foldKillsBy = tally(s.foldKillsBy, [kind]);
    }
  }
}

// A boss folds its marked creases in order (core/boss.js). Its mark holds
// the creases still to come, so one that pins it or makes it flee (both
// clear the mark) stops the rest. The player takes swat damage once per
// beat. In a spawning phase (fixed when the beat starts), each fold that
// leaves it unhurt and on top spawns a minion, up to the cap.
// A fold replaces s.board with a copy, so the boss is found again after each.
function bossCreases(s, creature, folds, emit) {
  const id = creature.id;
  const spawn = spawnsNow(creature) ? creatureDef(creature.kind).boss.spawn : null;
  let swatted = false;
  let me = findCreature(s.board, id);
  for (let k = 0; k < folds.length; k++) {
    me.creature.mark = k + 1 < folds.length ? marksCode(folds.slice(k + 1)) : null;
    const hp = me.creature.hp;
    const done = bossFold(s, id, folds[k], !swatted, emit);
    if (!done) continue;
    swatted = swatted || done.swatted;
    me = findCreature(s.board, id);
    if (s.status !== 'playing' || !me) return;
    if (spawn && me.top && me.creature.hp === hp) bossSpawn(s, id, spawn, done.landings, `${k}`, emit);
    if (!me.creature.mark) return;
  }
}

// A minion appears on the fold's landed strip (core/boss.js minionSpot),
// or, with no landings (a phase-entry spawn), on the boss's free neighbour
// closest to the player (enemies.js spawnSpot), while the boss has fewer
// than spawn.cap alive. It acts from next turn.
function bossSpawn(s, id, spawn, landings, tag, emit) {
  if (minionCount(s.board, id) >= spawn.cap) return;
  const player = findCreature(s.board, PLAYER_ID);
  const me = findCreature(s.board, id);
  let to = null;
  if (landings) to = minionSpot(s.board, landings, player);
  else if (me && player) to = spawnSpot(s.board, me, reachField(s.board, player));
  if (!to) return;
  const minion = createCreature(spawn.kind, { id: `${id}-m${s.turn}-${tag}` });
  topLayer(s.board, to.col, to.row).creature = minion;
  scratch.fresh.push(minion.id);
  emit({ type: 'spawn', id, creature: { ...minion }, at: { ...to } });
}

// A boss folds one crease: no charge, no undo of its own (the player's
// undo of this turn's fold still restores the state before it). Invalid
// when due (on foil, a lift is: A3): it fizzles (null). Else { landings, swatted }.
function bossFold(s, id, fold, hurt, emit) {
  const check = validateFold(s.board, fold);
  if (!check.ok || (s.rules.noLifts && check.lift)) {
    emit({ type: 'fizzle', id, fold: { ...fold } });
    return null;
  }
  let landings = [];
  s.board = applyFold(s.board, fold, {
    resolve: (b, l) => {
      landings = l;
      return b;
    },
  });
  emit({ type: 'fold', fold: { ...fold }, by: id });
  return { landings, swatted: resolveFold(s, landings, emit, { swat: id, hurt }) };
}

function runEnvironment(s, emit) {
  syncGates(s.board, emit);
  tickPlates(s.board, s.rules.plateHold);
}

function runOutcome(s, emit) {
  const me = findCreature(s.board, PLAYER_ID);
  if (!me || me.creature.hp <= 0) lose(s, me ? 'hp' : 'fall', emit);
  else if (me.top && tileDef(topLayer(s.board, me.col, me.row).tile).exit) win(s, 'exit', emit);
}

// ---------------------------------------------------------------------------
// Shared rules, used by player actions and the enemy phase alike.

/**
 * Deal `amount` damage to the creature on the top layer at `at`. Creatures
 * at 0 HP are removed (the player losing all HP ends the floor).
 */
export function damageAt(s, at, amount, emit, { blockable = true } = {}) {
  const layer = topLayer(s.board, at.col, at.row);
  const creature = layer && layer.creature;
  if (!creature) return;
  if (blockable && creature.id === PLAYER_ID && blockHit(s, creature, at, emit)) return;
  creature.hp = Math.max(0, creature.hp - amount);
  emit({ type: 'damage', id: creature.id, amount, hp: creature.hp, at: { ...at } });
  if (creature.hp > 0) {
    if (isBoss(creature)) {
      layer.creature = null;
      flee(s, creature, at, emit);
    }
    return;
  }
  layer.creature = null;
  emit({ type: 'death', id: creature.id, creature, at: { ...at } });
  if (creature.id === PLAYER_ID) lose(s, 'hp', emit);
  else {
    dropItem(s, creature, at, emit);
    if (isBoss(creature)) win(s, 'boss', emit);
  }
}

// A bumped boss that takes no bump damage (def boss.bump 0) flees anyway.
function startle(s, layer, at, emit) {
  const creature = layer.creature;
  layer.creature = null;
  flee(s, creature, at, emit);
}

// A hit boss (already off its cell) flies to fleeSpot, mark cleared.
// Nowhere free: it stays off the board (can't happen with any free
// footing left).
function flee(s, creature, from, emit) {
  creature.mark = null;
  if (creature.smooth) creature.smooth = null;
  const field = reachField(s.board, findCreature(s.board, PLAYER_ID));
  const to = fleeSpot(s.board, field, from, nearestFreeFooting);
  if (!to) return;
  topLayer(s.board, to.col, to.row).creature = creature;
  emit({ type: 'flee', id: creature.id, creature: { ...creature }, from: { ...from }, to });
}

// A boss that falls (a void dropped on it) takes boss.drop damage instead
// of dying, then flees; at 0 HP it dies and the floor is won.
function bossDrop(s, creature, at, emit) {
  bossHit(s, creature, at, creatureDef(creature.kind).boss.drop, emit);
}

// A boss already off its cell (`at`) takes `amount` (a void drop, or the
// Mantis's cut-line fold): a hit that starts a new phase lays a fresh
// sheet first (def boss.sheet); then it flees (and may spawn). At 0 HP it
// dies and the floor is won.
function bossHit(s, creature, at, amount, emit) {
  const { spawn, sheet } = creatureDef(creature.kind).boss;
  const before = creature.hp;
  creature.hp = Math.max(0, creature.hp - amount);
  emit({ type: 'damage', id: creature.id, amount, hp: creature.hp, at: { ...at } });
  if (creature.hp > 0) {
    if (sheet && s.sheet && phaseOf(creature) > phaseOf({ ...creature, hp: before })) {
      // A new phase: the arena is laid flat once this fold has landed
      // (freshSheet, from resolveFold); it flees and spawns after that.
      creature.mark = null;
      s.pendingSheet = { creature, at: { ...at }, before };
      return;
    }
    flee(s, creature, at, emit);
    if (enteredSpawnPhase(creature, before)) bossSpawn(s, creature.id, spawn, null, 'p', emit);
    return;
  }
  emit({ type: 'death', id: creature.id, creature, at: { ...at } });
  win(s, 'boss', emit);
}

// A fresh sheet (def boss.sheet): the board goes back to the floor as it
// began (s.sheet), so the stacks and voids the folds piled up are gone.
// Every creature on the board, pinned ones too, stands on its own cell
// again, or on the nearest free footing when that cell is a void or taken
// (player first, then row-major, bottom layer up). Then the hurt boss
// flees and, entering a spawning phase, calls its minion.
function freshSheet(s, emit) {
  const { creature, at, before } = s.pendingSheet;
  s.pendingSheet = null;
  if (s.status !== 'playing') return;
  const placed = [];
  s.board.cells.forEach((cell, i) => {
    const col = i % s.board.w;
    for (const l of cell.layers) {
      if (!l.creature) continue;
      const c = { creature: l.creature, at: { col, row: (i - col) / s.board.w } };
      if (l.creature.id === PLAYER_ID) placed.unshift(c);
      else placed.push(c);
    }
  });
  s.board = cloneBoard(s.sheet);
  s.traps = [];
  if (isCutter(creature)) {
    // Every cut heals with the fresh sheet (B1).
    creature.cuts = null;
    creature.smooth = null;
  }
  for (const p of placed) {
    const top = topLayer(s.board, p.at.col, p.at.row);
    const spot = isFooting(top) && !top.creature ? p.at : nearestFreeFooting(s.board, p.at);
    if (spot) topLayer(s.board, spot.col, spot.row).creature = p.creature;
  }
  emit({ type: 'sheet', id: creature.id });
  flee(s, creature, at, emit);
  const { spawn } = creatureDef(creature.kind).boss;
  if (enteredSpawnPhase(creature, before)) bossSpawn(s, creature.id, spawn, null, 'p', emit);
}

/**
 * A carrier (def `carry`) that died or fell leaves its item on the nearest
 * free footing to `at` (docs/OPEN-QUESTIONS.md): `at` itself when its top
 * layer is free footing with no item, else the first such cell outward
 * (grid distance, ties in DIRS order). No room anywhere: the item is lost.
 */
function dropItem(s, creature, at, emit) {
  if (!creature.item) return;
  const spot = nearestFreeFooting(s.board, at);
  if (!spot) return;
  topLayer(s.board, spot.col, spot.row).item = creature.item;
  emit({ type: 'drop', id: creature.id, item: creature.item, from: { col: at.col, row: at.row }, at: spot });
}

/** Breadth-first over the grid from `at` (walls and holes don't block the search). */
export function nearestFreeFooting(board, at) {
  if (!inBounds(board, at.col, at.row)) return null;
  const seen = new Uint8Array(board.w * board.h);
  const queue = [{ col: at.col, row: at.row }];
  seen[cellIndex(board, at.col, at.row)] = 1;
  for (let q = 0; q < queue.length; q++) {
    const c = queue[q];
    const top = topLayer(board, c.col, c.row);
    if (isFooting(top) && !top.item && !top.creature) return c;
    for (const name in DIRS) {
      const col = c.col + DIRS[name].dc;
      const row = c.row + DIRS[name].dr;
      if (!inBounds(board, col, row) || seen[cellIndex(board, col, row)]) continue;
      seen[cellIndex(board, col, row)] = 1;
      queue.push({ col, row });
    }
  }
  return null;
}

// A hit on the player is negated by Folded Shield's guard (this turn only)
// first, then by Laminate's wards (per floor).
function blockHit(s, creature, at, emit) {
  const uses = s.uses;
  const by = uses.guard ? 'guard' : uses.wards > 0 ? 'ward' : null;
  if (!by) return false;
  if (by === 'guard') uses.guard = false;
  else uses.wards -= 1;
  emit({ type: 'block', id: creature.id, by, at: { ...at } });
  return true;
}

/**
 * Move the creature found at `me` (findCreature()'s result) onto `to`'s top
 * layer. Walls are the caller's check. An empty cell (vacated by a fold) has
 * no paper left, so like a void it makes the creature fall; ink hurts it
 * (inkHit). A flyer (def `fly`) only falls into an empty cell. Returns
 * false when the player didn't move: a Soft Landing caught the fall.
 */
export function stepCreature(s, me, to, emit) {
  const from = { col: me.col, row: me.row };
  const dest = topLayer(s.board, to.col, to.row);
  const hole = !dest || (tileDef(dest.tile).hole && !isFlyer(me.creature));
  if (hole && me.creature.id === PLAYER_ID && s.uses && s.uses.landings > 0) {
    // Back to the tile it left, for 1 damage (a fall, not a hit: no block).
    s.uses.landings -= 1;
    emit({ type: 'catch', id: me.creature.id, at: { ...to }, from });
    damageAt(s, from, 1, emit, { blockable: false });
    return false;
  }
  getCell(s.board, me.col, me.row).layers[me.depth].creature = null;
  if (dest) dest.creature = me.creature;
  emit({ type: 'move', id: me.creature.id, from, to: { ...to } });
  if (hole) fall(s, me.creature, to, emit);
  else if (tileDef(dest.tile).ink) inkHit(s, to, emit);
  return true;
}

/**
 * A creature drops through the cell at `at` (a void, an empty cell, or a
 * void sheet folded over it) and leaves the board.
 */
export function fall(s, creature, at, emit) {
  const cell = getCell(s.board, at.col, at.row);
  for (const layer of cell ? cell.layers : []) {
    if (layer.creature === creature) layer.creature = null;
  }
  const boss = isBoss(creature);
  // A boss comes back (bossDrop changes it), so the event keeps a copy.
  emit({ type: 'fall', id: creature.id, creature: boss ? { ...creature } : creature, at: { ...at } });
  if (creature.id === PLAYER_ID) lose(s, 'fall', emit);
  else if (boss) bossDrop(s, creature, at, emit);
  else dropItem(s, creature, at, emit);
}

function win(s, cause, emit) {
  if (s.status !== 'playing') return;
  s.status = 'won';
  s.outcome = { cause };
  emit({ type: 'victory', cause });
}

function lose(s, cause, emit) {
  if (s.status !== 'playing') return;
  s.status = 'lost';
  s.outcome = { cause };
  emit({ type: 'defeat', cause });
}

