import assert from 'node:assert/strict';
import { test } from './harness.js';
import { parseMap, DEV_MAPS } from '../src/core/maps.js';
import { createFloorState } from '../src/core/turn.js';
import { solve, stateKey, candidateActions } from '../src/core/solver.js';
import { encodeAction, decodeAction, replay } from '../src/core/replay.js';

const floor = (rows, opts = {}) => createFloorState({ ...parseMap(rows), ...opts });

test('solver: finds the shortest line and it replays to a win', () => {
  const s = floor(['. E .', '. . .', '. @ .']);
  const r = solve(s);
  assert.equal(r.solvable, true);
  assert.equal(r.turns, 2);
  assert.equal(replay(s, r.actions).state.status, 'won');
  const walk = solve(s, { noFolds: true });
  assert.deepEqual(walk.actions, [{ type: 'move', dir: 'up' }, { type: 'move', dir: 'up' }]);
});

test('solver: courier dev map needs its fold; unsolvable boards say so', () => {
  const m = DEV_MAPS.courier;
  const s = floor(m.rows, { charges: m.charges });
  const r = solve(s);
  assert.equal(r.solvable, true);
  assert.equal(r.folds, 1);
  const walled = floor(['E # .', '# # .', '. . @'], { charges: 0 });
  const none = solve(walled);
  assert.equal(none.solvable, false);
  assert.equal(none.capped, false);
});

test('solver: caps stop the search and are reported', () => {
  const s = floor(['. . . . .', '. . . . .', '# # # # #', '. . . . .', '. . @ . .'], { charges: 0 });
  const r = solve(s, { maxStates: 3 });
  assert.equal(r.solvable, false);
  assert.equal(r.capped, true);
});

test('solver: state key ignores turn and undo, sees charges, keys and creatures', () => {
  const s = floor(['. k .', '. @ m']);
  assert.equal(stateKey(s), stateKey({ ...s, turn: 9, undo: { state: s } }));
  assert.notEqual(stateKey(s), stateKey({ ...s, charges: s.charges - 1 }));
  assert.notEqual(stateKey(s), stateKey({ ...s, keys: 1 }));
  const moved = replay(s, ['l']).state;
  assert.notEqual(stateKey(s), stateKey(moved));
  // 4 moves + wait + 2 axes × 2 lines(3 wide: 2, 2 high: 1) × 2 sides
  assert.equal(candidateActions(s.board).length, 5 + (2 + 1) * 2);
  assert.equal(candidateActions(s.board, { noFolds: true }).length, 5);
});

test('replay codes: every action round-trips; unknown codes decode to null', () => {
  const actions = [
    { type: 'move', dir: 'up' }, { type: 'move', dir: 'down' }, { type: 'move', dir: 'left' },
    { type: 'move', dir: 'right' }, { type: 'wait' }, { type: 'undo' },
    { type: 'fold', fold: { axis: 'h', index: 3, side: 'after' } },
    { type: 'fold', fold: { axis: 'v', index: 12, side: 'before' } },
  ];
  for (const a of actions) assert.deepEqual(decodeAction(encodeAction(a)), a);
  assert.equal(encodeAction({ type: 'fold', fold: { axis: 'v', index: 1, side: 'x' } }), null);
  assert.equal(decodeAction('q'), null);
  assert.equal(decodeAction('fv1c'), null);
  assert.equal(decodeAction(7), null);
});

test('replay: refused actions are skipped and reported, others apply in order', () => {
  const s = floor(['# E', '. .', '@ .']);
  const r = replay(s, ['u', 'u', 'r', 'u']); // second 'u' hits the wall
  assert.deepEqual(r.refused, [1]);
  assert.equal(r.state.status, 'won');
  assert.equal(r.state.turn, 3);
});

// PR 58 audit: the Hint search runs on the player's real relics, so what
// those relics leave in the state must be in the key, and Pocket Fold's
// one-lane folds must be among the moves tried.
test('solver: state key sees Crease Traps and the guard, echo and rewind uses', () => {
  const s = floor(['. k .', '. @ m']);
  const trap = { cells: [{ col: 0, row: 1 }], turns: 2, hit: [] };
  assert.notEqual(stateKey(s), stateKey({ ...s, traps: [trap] }));
  assert.notEqual(stateKey({ ...s, traps: [trap] }), stateKey({ ...s, traps: [{ ...trap, turns: 1 }] }));
  assert.notEqual(stateKey({ ...s, traps: [trap] }), stateKey({ ...s, traps: [{ ...trap, hit: ['mite-0'] }] }));
  for (const u of [{ guard: true }, { echo: 1 }, { rewinds: 1 }]) {
    assert.notEqual(stateKey(s), stateKey({ ...s, uses: { ...s.uses, ...u } }), JSON.stringify(u));
  }
});

test('solver: with Pocket Fold it tries one-lane folds, and finds a line only they open', () => {
  const s = floor(['. k .', '. @ m']);
  // + per lane (3 columns for 'h' × 1 line, 2 rows for 'v' × 2 lines) × 2 sides
  assert.equal(candidateActions(s.board, { pocket: true }).length, 5 + (2 + 1) * 2 + (3 * 1 + 2 * 2) * 2);
  const rows = ['E # .', '. o .', '# @ #'];
  assert.equal(solve(floor(rows, { charges: 1 })).solvable, false);
  const r = solve(floor(rows, { charges: 1, rules: { pocket: true } }));
  assert.equal(r.solvable, true);
  assert.ok(r.actions.some((a) => a.type === 'fold' && a.fold.pocket != null));
});
