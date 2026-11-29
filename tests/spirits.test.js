import assert from 'node:assert/strict';
import { test } from './harness.js';
import { createBoard, findCreature, cellIndex } from '../src/core/board.js';
import { createFloorState, act, canUndo, playerOf, PLAYER_ID } from '../src/core/turn.js';
import { SPIRIT_DEFS, spiritDef, isSpirit } from '../src/core/spirits.js';
import { RELIC_DEFS } from '../src/core/relics.js';
import { createRun, floorSetupFor, rollOffer, runTag } from '../src/core/run.js';
import { generateFloor, templateFloors, templateById } from '../src/core/floors.js';
import { solve, candidateActions } from '../src/core/solver.js';
import { encodeAction, decodeAction, replay } from '../src/core/replay.js';

const HOOKS = ['gain', 'setup', 'rules'];
const diag = { type: 'fold', fold: { axis: 'd', index: 4, side: 'before' } }; // 5x5 main diagonal

test('spirits: defs are well-formed data', () => {
  assert.deepEqual(Object.keys(SPIRIT_DEFS), ['fox', 'frog', 'turtle', 'crab', 'heron']);
  for (const [id, def] of Object.entries(SPIRIT_DEFS)) {
    assert.equal(def.id, id);
    assert.ok(def.name && def.perk && def.glyph, id);
    assert.ok(Number.isInteger(def.hp) && def.hp > 0, id);
    for (const hook of Object.keys(def.hooks)) assert.ok(HOOKS.includes(hook), `${id}.${hook}`);
    for (const relic of def.covers) assert.ok(RELIC_DEFS[relic], `${id} covers ${relic}`);
  }
  assert.equal(isSpirit('frog'), true);
  assert.equal(isSpirit('toString'), false);
  assert.throws(() => spiritDef('owl'));
});

test('spirits: a run starts with the spirit\'s HP; no spirit keeps 3', () => {
  for (const [id, hp] of [['fox', 3], ['frog', 2], ['turtle', 4], ['crab', 3], ['heron', 3]]) {
    const run = createRun({ seed: 's', spirit: id });
    assert.deepEqual([run.spirit, run.hp, run.maxHp], [id, hp, hp]);
    assert.equal(runTag(run).spirit, id);
  }
  assert.deepEqual([createRun({ seed: 's' }).hp, createRun({ seed: 's' }).spirit], [3, null]);
  // Relics still stack on top (Paper Heart: +1 max, heal 1).
  const frog = createRun({ seed: 's', spirit: 'frog', relics: ['paper-heart'] });
  assert.deepEqual([frog.hp, frog.maxHp], [3, 3]);
});

test('spirits: perks reach the floor through floorSetupFor', () => {
  const { setup } = generateFloor(1, 'perks');
  const floor = (spirit, relics = []) => createFloorState(floorSetupFor(createRun({ seed: 'perks', spirit, relics }), setup));
  assert.equal(floor('fox').maxCharges, setup.charges + 1);
  assert.equal(floor('fox', ['extra-crease']).maxCharges, setup.charges + 2);
  assert.equal(floor('frog').rules.diagonal, true);
  assert.equal(floor('frog').maxCharges, setup.charges);
  assert.equal(floor('turtle').rules.undoDepth, 2);
  assert.equal(floor('turtle', ['spring-crease']).rules.undoDepth, 2);
  assert.deepEqual([playerOf(floor('turtle')).hp, playerOf(floor('frog')).maxHp], [4, 2]);
  assert.equal(floor(null).rules.diagonal, false);
  assert.equal(floor('heron').rules.pinDamage, 1);
  assert.equal(floor('heron', ['sharp-edge']).rules.pinDamage, 1);
  assert.equal(floor(null).rules.pinDamage, 0);
  // A telemetry loadout rebuilds the same floor (tools/replay-check.js).
  const loadout = { spirit: 'frog', relics: [], hp: 2, maxHp: 2 };
  assert.equal(createFloorState(floorSetupFor(loadout, setup)).rules.diagonal, true);
});

test('diagonal folds need rules.diagonal; refused ones take no turn', () => {
  const s = createFloorState({ board: createBoard(5, 5), player: { col: 0, row: 1 } });
  const refused = act(s, diag);
  assert.deepEqual([refused.ok, refused.reason], [false, 'no-diagonal']);
  assert.equal(refused.state, s);

  const frog = createFloorState({ board: createBoard(5, 5), player: { col: 0, row: 1 }, rules: { diagonal: true } });
  const r = act(frog, diag);
  assert.equal(r.ok, true);
  assert.equal(r.state.charges, frog.charges - 1);
  const me = findCreature(r.state.board, PLAYER_ID);
  assert.deepEqual([me.col, me.row], [1, 0]); // rode the sheet across the line
  assert.equal(r.state.board.cells[cellIndex(r.state.board, 2, 2)].layers.length, 1, 'hinge stays put');
  assert.equal(r.state.board.cells[cellIndex(r.state.board, 0, 4)].layers.length, 0, 'source emptied');
  assert.ok(canUndo(r.state));
  assert.deepEqual(act(r.state, { type: 'undo' }).state.board, frog.board);
});

test('diagonal folds have replay codes', () => {
  for (const axis of ['d', 'a']) {
    const a = { type: 'fold', fold: { axis, index: 7, side: 'after' } };
    assert.deepEqual(decodeAction(encodeAction(a)), a);
  }
  assert.equal(encodeAction(diag), 'fd4b');
});

test('solver: diagonal candidates only with rules.diagonal; Frog floors stay winnable', () => {
  const b = createBoard(5, 5);
  assert.equal(candidateActions(b).length, 5 + 4 * 2 * 2);
  assert.equal(candidateActions(b, { diagonal: true }).length, 5 + 4 * 2 * 2 + 7 * 2 * 2);
  for (const floor of templateFloors()) {
    const run = createRun({ seed: 'frog-proof', spirit: 'frog', floor });
    const { setup, info } = generateFloor(floor, run.seed);
    const state = createFloorState(floorSetupFor(run, setup));
    const stored = templateById(info.templateId).line;
    if (stored) { // the boss arena carries its line (too big to search)
      assert.equal(replay(state, stored).state.status, 'won', `floor ${floor}`);
      continue;
    }
    // Straight folds are a subset of the Frog's moves, so a straight line
    // at its lower HP proves the floor; diagonals widen the search a lot
    // on 7x7 floors, so they only get searched on floor 1.
    const searched = floor === 1 ? state : { ...state, rules: { ...state.rules, diagonal: false } };
    const result = solve(searched, { maxStates: 40000 });
    assert.equal(result.solvable, true, `floor ${floor}`);
  }
});

test('offers skip relics the spirit already covers', () => {
  for (const [spirit, covered] of [['frog', 'diagonal-crease'], ['turtle', 'spring-crease'], ['heron', 'sharp-edge']]) {
    for (let n = 0; n < 40; n++) {
      const run = createRun({ seed: `cover-${n}`, spirit });
      assert.ok(!rollOffer(run, 1).relics.includes(covered), `${spirit} seed ${n}`);
    }
  }
  const seen = new Set();
  for (let n = 0; n < 40; n++) for (const id of rollOffer(createRun({ seed: `cover-${n}`, spirit: 'fox' }), 1).relics) seen.add(id);
  assert.ok(seen.has('diagonal-crease') || seen.has('spring-crease'), 'other spirits still see them');
});

// S1: the Crab's lifts are instant (rules.quickLifts): enemies don't act,
// the turn doesn't advance, and the charge is still spent.
test('crab: lifting a flap back takes no turn; a new fold still does', () => {
  const fold = { type: 'fold', fold: { axis: 'v', index: 1, side: 'before' } };
  const lift = { type: 'fold', fold: { axis: 'v', index: 1, side: 'after' } };
  const start = (rules = {}) => createFloorState({
    board: createBoard(5, 5), charges: 3, rules, enemies: [{ kind: 'mite', col: 4, row: 0 }],
  });
  const mite = (s) => { const m = findCreature(s.board, 'mite-0'); return [m.col, m.row]; };
  const crab = act(start(spiritDef('crab').hooks.rules({})), fold);
  assert.deepEqual([crab.state.turn, crab.state.charges], [1, 2]);
  const moved = mite(crab.state);
  const lifted = act(crab.state, lift);
  assert.equal(lifted.ok, true);
  assert.deepEqual([lifted.state.turn, lifted.state.charges], [1, 1], 'no turn, one charge');
  assert.deepEqual(mite(lifted.state), moved, 'the Mite did not act');
  assert.equal(lifted.state.board.cells[cellIndex(lifted.state.board, 1, 0)].layers.length, 1, 'flap lifted back');
  assert.deepEqual(lifted.events.map((e) => e.type), ['fold', 'echo']);
  assert.equal('lifted' in lifted.state, false);
  // A new fold still takes a turn; without the perk a lift does too.
  assert.equal(act(lifted.state, { type: 'fold', fold: { axis: 'h', index: 1, side: 'before' } }).state.turn, 2);
  assert.equal(act(act(start(), fold).state, lift).state.turn, 2);
  // An Echo Fold use is kept for a real fold.
  const both = act(start({ quickLifts: true, echoFolds: 1 }), fold).state; // the echo goes on the first fold
  assert.equal(both.uses.echo, 0);
  const echoFirst = act(act(createFloorState({ board: createBoard(5, 5), charges: 3, rules: { quickLifts: true, echoFolds: 2 } }), fold).state, lift).state;
  assert.equal(echoFirst.uses.echo, 1);
});

// S2: the Heron's folds spear what they pin (rules.pinDamage 1): a pinned
// Mite (1 HP) is gone; without the perk it is only pinned.
test('heron: an enemy your fold pins takes 1 damage', () => {
  const fold = { type: 'fold', fold: { axis: 'v', index: 1, side: 'after' } }; // the right flap lands on col 0
  const start = (rules = {}) => createFloorState({
    board: createBoard(5, 5), player: { col: 2, row: 4 }, charges: 2, rules, enemies: [{ kind: 'mite', col: 0, row: 0 }],
  });
  const heron = act(start(spiritDef('heron').hooks.rules({ pinDamage: 0 })), fold);
  assert.equal(heron.ok, true);
  assert.equal(findCreature(heron.state.board, 'mite-0'), null, 'speared');
  const plain = act(start(), fold);
  assert.ok(findCreature(plain.state.board, 'mite-0'), 'only pinned');
});
