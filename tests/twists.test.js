import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  TWIST_DEFS, twistChoices, addTwist, twistsOf, TWIST_CHOICES,
} from '../src/core/twists.js';
import { enterEndless, beginLoop, loopTwists } from '../src/core/endless.js';
import {
  createRun, finishFloor, rollOffer, floorSetupFor, OFFER_SIZE, BOSS_FLOOR,
} from '../src/core/run.js';
import { CODE_TWISTS } from '../src/core/saveCode.js';
import { createBoard } from '../src/core/board.js';
import { createFloorState, act, playerOf } from '../src/core/turn.js';

const WON = { status: 'won', board: createBoard(3, 3) };

/** A run on loop 2's screen, as `spirit`. */
function atLoop(seed = '12345', spirit = 'fox') {
  return enterEndless({
    ...createRun({ seed, spirit }), floor: BOSS_FLOOR, cleared: 9, status: 'won',
  });
}
const withTwists = (ids, run = atLoop()) => ids.reduce((r, id) => addTwist(r, id), run);

test('twists: every twist has a code slot', () => {
  for (const id of Object.keys(TWIST_DEFS)) assert.ok(CODE_TWISTS.includes(id), id);
});

test('twists: choices are seeded, unheld, and run out', () => {
  const run = atLoop();
  const a = twistChoices(run, 2);
  assert.equal(a.length, TWIST_CHOICES);
  assert.deepEqual(a, twistChoices(run, 2));
  assert.deepEqual(loopTwists(run), a);
  const held = withTwists(['brittle-paper', 'no-rest', 'glass-heart', 'lean-offers', 'swarm', 'foil']);
  const left = twistChoices(held, 6);
  assert.deepEqual(left.slice().sort(), ['quiet-spirits', 'sharp-teeth']);
  assert.deepEqual(twistChoices(withTwists(Object.keys(TWIST_DEFS)), 8), []);
});

test('twists: a loop begins only with one of the twists offered', () => {
  const run = atLoop();
  const [first] = loopTwists(run);
  assert.equal(beginLoop(run), run);
  const notOffered = Object.keys(TWIST_DEFS).find((id) => !loopTwists(run).includes(id));
  assert.equal(beginLoop(run, notOffered), run);
  const begun = beginLoop(run, first);
  assert.deepEqual(twistsOf(begun), [first]);
  // None left: begins with no twist, and refuses one.
  const all = withTwists(Object.keys(TWIST_DEFS));
  assert.equal(beginLoop(all, 'no-rest'), all);
  assert.equal(beginLoop(all).endless.gate, undefined);
});

test('twists: Brittle Paper takes away the clean-floor heal', () => {
  const run = { ...beginLoop(atLoop(), loopTwists(atLoop())[0]), hp: 2, maxHp: 3 };
  const plain = { ...run, endless: { ...run.endless, twists: [] } };
  assert.equal(finishFloor(plain, WON).hp, 3);
  assert.equal(finishFloor({ ...plain, endless: { ...plain.endless, twists: ['brittle-paper'] } }, WON).hp, 2);
});

test('twists: No Rest and Lean Offers shape offers', () => {
  const run = atLoop();
  assert.equal(rollOffer(run, 4).rest, true);
  assert.equal(rollOffer(withTwists(['no-rest']), 4).rest, false);
  assert.equal(rollOffer(withTwists(['lean-offers']), 2).relics.length, OFFER_SIZE - 1);
  const lucky = { ...withTwists(['lean-offers']), relics: ['origami-luck'] };
  assert.equal(rollOffer(lucky, 2).relics.length, 3, 'after the relics');
});

test('twists: Glass Heart lowers max HP, never below 1', () => {
  const run = { ...atLoop(), hp: 3, maxHp: 3 };
  assert.deepEqual([addTwist(run, 'glass-heart').maxHp, addTwist(run, 'glass-heart').hp], [2, 2]);
  const one = addTwist({ ...run, hp: 1, maxHp: 1 }, 'glass-heart');
  assert.deepEqual([one.maxHp, one.hp], [1, 1]);
});

test('twists: Sharp Teeth adds 1 to an enemy hit; loadouts carry twists', () => {
  const loadout = { spirit: null, relics: [], hp: 3, maxHp: 3, twists: ['sharp-teeth', 'quiet-spirits'] };
  const setup = floorSetupFor(loadout, { board: createBoard(5, 5), player: { col: 2, row: 2 }, enemies: [{ kind: 'mite', col: 3, row: 2 }] });
  assert.deepEqual([setup.rules.enemyDamage, setup.rules.noHints], [1, true]);
  const hit = (rules) => {
    const s = act(createFloorState({ ...setup, rules }), { type: 'wait' }).state;
    return 3 - playerOf(s).hp;
  };
  assert.equal(hit(setup.rules), 2);
  assert.equal(hit({ ...setup.rules, enemyDamage: 0 }), 1);
  assert.equal(floorSetupFor({ ...loadout, twists: undefined }, { board: createBoard(3, 3) }).rules.enemyDamage, 0);
});

test('twists: each floor cleared adds the twists held to twistFloors', () => {
  let run = withTwists(['no-rest', 'sharp-teeth']);
  run = beginLoop({ ...run, endless: { ...run.endless, twists: [] } }, loopTwists(run)[0]);
  run = { ...run, endless: { ...run.endless, twists: ['no-rest', 'sharp-teeth'] } };
  run = finishFloor(run, WON);
  assert.equal(run.endless.twistFloors, 2);
});

test('twists: the Crane arenas\' stored lines still win at 1 HP with Sharp Teeth', async () => {
  const { FLOOR_TEMPLATES, buildFloor } = await import('../src/core/floors.js');
  const { replay } = await import('../src/core/replay.js');
  for (const t of FLOOR_TEMPLATES.filter((x) => x.line)) {
    const { template, variant, ...setup } = buildFloor(t);
    const rules = floorSetupFor({ hp: 1, maxHp: 1, relics: [], twists: ['sharp-teeth'] }, setup).rules;
    const { state } = replay(createFloorState({ ...setup, hp: 1, maxHp: 1, rules }), t.line);
    assert.equal(state.status, 'won', t.id);
  }
});
