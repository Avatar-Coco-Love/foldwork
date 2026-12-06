// Fold verbs (D5): tuck, flip, pleat. Geometry in core/fold.js, turn
// rules in core/turn.js (rules.verb, uses.verb), search in core/solver.js.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { parseMap } from '../src/core/maps.js';
import { getCell, topLayer, findCreature } from '../src/core/board.js';
import { TILE, ITEM } from '../src/core/tiles.js';
import { validateFold, applyFold, foldMoves, creaseErrors, VERB_DEFS } from '../src/core/fold.js';
import { createFloorState, act, foldCheck, PLAYER_ID } from '../src/core/turn.js';
import { candidateActions, solve, stateKey } from '../src/core/solver.js';
import { encodeAction, decodeAction } from '../src/core/replay.js';

const tiles = (board, col, row) => getCell(board, col, row).layers.map((l) => l.tile);

function floor(rows, opts = {}, rules = {}) {
  const built = parseMap(rows, opts);
  return createFloorState({ ...built, rules: { verb: null, ...rules } });
}

test('verbs: three, with one flag each', () => {
  assert.deepEqual(Object.keys(VERB_DEFS), ['tuck', 'flip', 'pleat']);
  for (const v of Object.values(VERB_DEFS)) assert.equal([v.under, v.flip, v.shift].filter(Boolean).length, 1, v.id);
});

test('verbs: a pleat is straight only, a verb never pockets, an unknown verb is refused', () => {
  const { board } = parseMap(['....', '....', '....', '....']);
  assert.deepEqual(creaseErrors(board, { axis: 'd', index: 3, side: 'before', verb: 'pleat' }).map((e) => e.code), ['bad-verb']);
  assert.deepEqual(creaseErrors(board, { axis: 'd', index: 3, side: 'before', verb: 'tuck' }), []);
  assert.deepEqual(creaseErrors(board, { axis: 'v', index: 2, side: 'before', verb: 'tuck', pocket: 1 }).map((e) => e.code), ['bad-verb']);
  assert.deepEqual(creaseErrors(board, { axis: 'v', index: 2, side: 'before', verb: 'crumple' }).map((e) => e.code), ['bad-verb']);
});

test('tuck: the folding side slides under, the other side keeps its top', () => {
  const { board } = parseMap(['.Eo..']);
  // Fold the left two columns over line 2 (between cols 1 and 2) as a tuck:
  // col 1 → col 2 (a void stays the top), col 0 → col 3.
  const fold = { axis: 'v', index: 2, side: 'before', verb: 'tuck' };
  const next = applyFold(board, fold);
  assert.deepEqual(tiles(next, 2, 0), [TILE.EXIT, TILE.VOID]);
  assert.deepEqual(tiles(next, 3, 0), [TILE.FLOOR, TILE.FLOOR]);
  assert.equal(getCell(next, 0, 0).layers.length, 0);
  assert.equal(getCell(next, 2, 0).layers[0].hinge, null, 'a verb fold leaves no crease to lift back');
  // A plain fold covers the void instead.
  assert.equal(topLayer(applyFold(board, { ...fold, verb: undefined }), 2, 0).tile, TILE.EXIT);
});

test('tuck: an enemy on the folding side is pinned under the other side', () => {
  let s = floor(['.m..', '....', '..@.'], {}, { verb: 'tuck' });
  const r = act(s, { type: 'fold', fold: { axis: 'v', index: 2, side: 'before', verb: 'tuck' } });
  assert.ok(r.ok, r.reason);
  assert.ok(r.events.some((e) => e.type === 'pin' && e.id.startsWith('mite')));
  const mite = findCreature(r.state.board, 'mite-0');
  assert.equal(mite.top, false);
  assert.equal(r.state.uses.verb, 0);
  assert.equal(r.state.charges, s.charges - 1);
  // The one verb fold is spent.
  s = r.state;
  assert.equal(act(s, { type: 'fold', fold: { axis: 'h', index: 1, side: 'before', verb: 'tuck' } }).reason, 'verb-spent');
});

test('tuck: never buries the player or a Card Brute; onto empty cells it just lands', () => {
  const s = floor(['@...', '....', 'B...'], {}, { verb: 'tuck' });
  assert.equal(act(s, { type: 'fold', fold: { axis: 'v', index: 2, side: 'before', verb: 'tuck' } }).reason, 'buried');
  const heavy = validateFold(s.board, { axis: 'h', index: 2, side: 'after', verb: 'tuck' });
  assert.ok(heavy.reasons.some((r) => r.code === 'heavy'));
  // The player rides a tuck onto a hole in the paper (nothing to slide under).
  const t = floor(['@o..', '....'], {}, { verb: 'tuck' });
  const board = t.board;
  getCell(board, 1, 0).layers.length = 0;
  const r = act(t, { type: 'fold', fold: { axis: 'v', index: 1, side: 'before', verb: 'tuck' } });
  assert.ok(r.ok, r.reason);
  assert.deepEqual(findCreature(r.state.board, PLAYER_ID) && [findCreature(r.state.board, PLAYER_ID).col, findCreature(r.state.board, PLAYER_ID).top], [1, true]);
});

test('tuck: a key tucked under a lock opens it', () => {
  const s = floor(['kL..', '..@.'], {}, { verb: 'tuck' });
  const r = act(s, { type: 'fold', fold: { axis: 'v', index: 1, side: 'before', verb: 'tuck' } });
  assert.ok(r.ok, r.reason);
  assert.ok(r.events.some((e) => e.type === 'unlock'));
  assert.equal(topLayer(r.state.board, 1, 0).tile, TILE.DOOR);
});

test('flip: a moved stack lands upside down, burying its rider', () => {
  const { board, enemies } = parseMap(['m..', '...', '.@.'], { under: [['E__', '___', '___']] });
  const s = createFloorState({ board, enemies, player: { col: 1, row: 2 }, rules: { verb: 'flip' } });
  const r = act(s, { type: 'fold', fold: { axis: 'v', index: 1, side: 'before', verb: 'flip' } });
  assert.ok(r.ok, r.reason);
  assert.deepEqual(tiles(r.state.board, 1, 0), [TILE.FLOOR, TILE.FLOOR, TILE.EXIT], 'the exit that was under comes up on top');
  assert.ok(r.events.some((e) => e.type === 'pin' && e.id === 'mite-0'));
  // One layer flips to itself: a flip of a thin cell is a plain fold.
  const thin = applyFold(board, { axis: 'h', index: 2, side: 'after', verb: 'flip' });
  assert.equal(topLayer(thin, 1, 1).tile, TILE.FLOOR);
});

test('flip: refuses to bury the player under their own stack', () => {
  const { board } = parseMap(['@..', '...'], { under: [['.__', '___']] });
  const s = createFloorState({ board, player: { col: 0, row: 0 }, rules: { verb: 'flip' } });
  assert.equal(act(s, { type: 'fold', fold: { axis: 'v', index: 1, side: 'before', verb: 'flip' } }).reason, 'buried');
});

test('pleat: the folding side shifts one lane across the crease', () => {
  const { board } = parseMap(['k.E.']);
  // Columns 0-1 shift right: col 1 lands on col 2 (the exit), col 0 on col 1.
  const next = applyFold(board, { axis: 'v', index: 2, side: 'before', verb: 'pleat' });
  assert.equal(getCell(next, 0, 0).layers.length, 0);
  assert.equal(topLayer(next, 1, 0).item, ITEM.KEY, 'the key moved one step, not mirrored');
  assert.deepEqual(tiles(next, 2, 0), [TILE.EXIT, TILE.FLOOR]);
  const moves = foldMoves(board, { axis: 'v', index: 2, side: 'before', verb: 'pleat' }).moves;
  assert.deepEqual(moves.map((m) => [m.from.col, m.to.col]), [[0, 1], [1, 2]]);
});

test('pleat: the player rides it; a Card Brute stops it only where it lands', () => {
  const s = floor(['.@.B', '....'], {}, { verb: 'pleat' });
  // Rows shift down by one: the top row lands on the bottom row.
  const r = act(s, { type: 'fold', fold: { axis: 'h', index: 1, side: 'before', verb: 'pleat' } });
  assert.ok(r.ok, r.reason);
  assert.equal(findCreature(r.state.board, PLAYER_ID).row, 1);
  // Shifting the left columns right lands col 2 on the Brute: refused.
  assert.ok(validateFold(s.board, { axis: 'v', index: 3, side: 'before', verb: 'pleat' }).reasons.some((x) => x.code === 'heavy'));
});

test('verbs: refused without the rule, or with another verb', () => {
  const s = floor(['....', '..@.']);
  const fold = { axis: 'v', index: 1, side: 'before', verb: 'tuck' };
  assert.equal(act(s, { type: 'fold', fold }).reason, 'no-verb');
  const t = floor(['....', '..@.'], {}, { verb: 'flip' });
  assert.equal(foldCheck(t, fold).reasons[0].code, 'no-verb');
  assert.equal(t.uses.verb, 1);
  assert.equal(floor(['....', '..@.']).uses.verb, 0);
});

test('verbs: replay codes round-trip', () => {
  for (const verb of Object.keys(VERB_DEFS)) {
    const action = { type: 'fold', fold: { axis: 'h', index: 2, side: 'after', verb } };
    const code = encodeAction(action);
    assert.deepEqual(decodeAction(code), action, code);
  }
  assert.equal(encodeAction({ type: 'fold', fold: { axis: 'v', index: 1, side: 'before', verb: 'tuck' } }), 'fv1bt');
  assert.deepEqual(decodeAction('fv1b'), { type: 'fold', fold: { axis: 'v', index: 1, side: 'before' } });
  assert.equal(decodeAction('fv1bq'), null);
});

test('verbs: the search tries them, once a floor, and keys the use', () => {
  const s = floor(['....', '..@.'], {}, { verb: 'pleat' });
  const list = candidateActions(s.board, { verb: 'pleat' });
  assert.ok(list.some((a) => a.type === 'fold' && a.fold.verb === 'pleat'));
  assert.ok(!list.some((a) => a.type === 'fold' && a.fold.verb && (a.fold.axis === 'd' || a.fold.axis === 'a')));
  const spent = { ...s, uses: { ...s.uses, verb: 0 } };
  assert.notEqual(stateKey(s), stateKey(spent));
});

test('verbs: the search finds lines with a verb, never longer than without', () => {
  // The exit sits behind a void row with a Mite in it.
  const rows = ['E..', 'omo', '.@.'];
  const plain = solve(floor(rows), { maxStates: 20000 });
  const tuck = solve(floor(rows, {}, { verb: 'tuck' }), { maxStates: 20000 });
  assert.ok(tuck.solvable);
  if (plain.solvable) assert.ok(tuck.turns <= plain.turns);
});

test('preview: a tuck shows nothing new on top and pins its rider; a flip ghosts the bottom sheet', async () => {
  const { buildFoldPreview, CELL, EFFECT } = await import('../src/render/preview.js');
  const { board, enemies } = parseMap(['m..', '...', '.@.'], { under: [['E__', '___', '___']] });
  const s = createFloorState({ board, enemies, player: { col: 1, row: 2 } });
  const tuck = buildFoldPreview(s.board, { axis: 'v', index: 1, side: 'before', verb: 'tuck' });
  assert.equal(tuck.verb, 'tuck');
  assert.equal(tuck.ghost[1], null);
  assert.equal(tuck.effect[1], EFFECT.PIN);
  const flip = buildFoldPreview(s.board, { axis: 'v', index: 1, side: 'before', verb: 'flip' });
  assert.equal(flip.ghost[1].tile, TILE.EXIT);
  assert.equal(flip.effect[1], EFFECT.PIN);
  // A pleat lands on cells that leave too: they show as landings, with
  // what stays under them (nothing), and only the far lane covers.
  const pleat = buildFoldPreview(s.board, { axis: 'v', index: 2, side: 'before', verb: 'pleat' });
  assert.equal(pleat.state[1], CELL.LANDING);
  assert.equal(pleat.base[1], 0);
  assert.equal(pleat.state[0], CELL.LEAVING);
  assert.equal(pleat.base[2], 1);
  // The player at (1,2) rides col 1 to col 2: the paper from (0,2) lands
  // where they stood, which they have left, so nobody is covered.
  assert.equal(pleat.effect[7], EFFECT.NONE);
  assert.equal(pleat.player, null);
});

test('verbs in runs: shop row, meta pick, run rules (off where VERB_OFF says), summary row', async () => {
  const { shopCatalog, unlockCost } = await import('../src/core/unlocks.js');
  const { createMeta, parseMeta } = await import('../src/core/meta.js');
  const { createRun, floorSetupFor } = await import('../src/core/run.js');
  const { runSummary } = await import('../src/core/summary.js');
  const { templateById, buildFloor } = await import('../src/core/floors.js');
  const { VERBS, VERB_IDS, VERB_OFF, verbOffOn } = await import('../src/core/verbs.js');
  const section = shopCatalog(createMeta()).find((s) => s.kind === 'verb');
  assert.deepEqual(section.items.map((it) => it.id), VERB_IDS);
  for (const id of VERB_IDS) assert.equal(unlockCost('verb', id), VERBS[id].cost);
  assert.equal(createMeta().verb, null);
  assert.equal(parseMeta({ v: 1, verb: 'pleat' }).verb, 'pleat');
  assert.equal(parseMeta({ v: 1, verb: 7 }).verb, null);
  // The run's verb reaches the floor's rules, except on an off layout.
  const run = createRun({ seed: '5', verb: 'tuck' });
  const on = floorSetupFor(run, buildFloor(templateById('f1-bridge')));
  assert.equal(on.rules.verb, 'tuck');
  const offId = VERB_OFF.tuck[0];
  assert.ok(verbOffOn('tuck', `${offId}-foil`), 'a copy follows its layout');
  assert.ok(!floorSetupFor(run, buildFloor(templateById(offId))).rules.verb);
  assert.ok(!floorSetupFor(createRun({ seed: '5' }), buildFloor(templateById('f1-bridge'))).rules.verb);
  const lost = { ...run, status: 'lost', cause: 'hp' };
  assert.ok(runSummary(lost).rows.some((r) => r.id === 'verb' && r.value.includes('Tuck')));
  assert.ok(!runSummary({ ...lost, verb: undefined }).rows.some((r) => r.id === 'verb'));
});
