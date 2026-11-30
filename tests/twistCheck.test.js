// E4: checked twists (Swarm, Foil; core/twistCheck.js and its table).
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { FLOOR_TEMPLATES, allVariants, buildFloor } from '../src/core/floors.js';
import {
  CHECKED_TWISTS, variantKey, swarmSpots, checkedFor, applyCheckedTwists, checkedFromLoadout, tableEntry,
} from '../src/core/twistCheck.js';
import { TWIST_TABLE } from '../src/core/twistTable.js';
import { TWIST_DEFS, twistChoices, addTwist } from '../src/core/twists.js';
import { enterEndless } from '../src/core/endless.js';
import { createRun, BOSS_FLOOR } from '../src/core/run.js';
import { createBoard } from '../src/core/board.js';
import { createFloorState, act, foldCheck } from '../src/core/turn.js';

test('twistCheck: the checked twists are twist defs flagged `checked`', () => {
  assert.deepEqual(Object.values(TWIST_DEFS).filter((t) => t.checked).map((t) => t.id), [...CHECKED_TWISTS]);
});

test('twistCheck: the table covers every variant of every template, and nothing else', () => {
  // A template changed without re-running `node tools/twist-table.js <id>` fails here.
  assert.deepEqual(Object.keys(TWIST_TABLE), FLOOR_TEMPLATES.map((t) => t.id));
  for (const t of FLOOR_TEMPLATES) {
    const keys = allVariants(t).map(variantKey);
    assert.deepEqual(Object.keys(TWIST_TABLE[t.id]).sort(), keys.slice().sort(), t.id);
    for (const v of allVariants(t)) {
      const e = tableEntry(t.id, v);
      const spots = swarmSpots(buildFloor(t, v)).map((s) => s.join());
      for (const spot of [e.s, e.b].filter(Boolean)) assert.ok(spots.includes(spot.join()), `${t.id} ${variantKey(v)} spot`);
      assert.ok(!e.b || (e.s && e.f), `${t.id} ${variantKey(v)}: both only when each is`);
    }
  }
});

test('twistCheck: Swarm and Foil are on for most floors', () => {
  const entries = Object.values(TWIST_TABLE).flatMap((t) => Object.values(t));
  const share = (f) => entries.filter(f).length / entries.length;
  assert.ok(share((e) => e.s) > 0.6, `Swarm on ${share((e) => e.s)}`);
  assert.ok(share((e) => e.f) > 0.6, `Foil on ${share((e) => e.f)}`);
});

test('twistCheck: Foil refuses a fold that lifts a flap back', () => {
  const fold = { type: 'fold', fold: { axis: 'v', index: 1, side: 'before' } };
  const lift = { type: 'fold', fold: { axis: 'v', index: 1, side: 'after' } };
  const start = (rules) => createFloorState({ board: createBoard(5, 5), charges: 3, rules });
  const foil = act(start({ noLifts: true }), fold);
  assert.equal(foil.ok, true, 'a new fold is fine');
  const refused = act(foil.state, lift);
  assert.equal(refused.ok, false);
  assert.equal(refused.reason, 'no-lift');
  assert.equal(foldCheck(foil.state, lift.fold).reasons[0].code, 'no-lift');
  assert.equal(act(act(start({}), fold).state, lift).ok, true, 'without Foil the lift works');
});

test('twistCheck: which checked twists are on', () => {
  const v = { transform: 'id', picks: [], anchors: [0] };
  const table = {
    all: { [variantKey(v)]: { s: [1, 2], f: 1, b: [3, 4] } },
    apart: { [variantKey(v)]: { s: [1, 2], f: 1, b: null } },
    foilOnly: { [variantKey(v)]: { s: null, f: 1, b: null } },
  };
  assert.deepEqual(checkedFor(['no-rest'], 'all', v, table), { swarm: null, foil: false, off: [] });
  assert.deepEqual(checkedFor(['swarm'], 'all', v, table), { swarm: [1, 2], foil: false, off: [] });
  assert.deepEqual(checkedFor(['foil', 'swarm'], 'all', v, table), { swarm: [3, 4], foil: true, off: [] });
  // Not both at once: the one taken first stays on.
  assert.deepEqual(checkedFor(['foil', 'swarm'], 'apart', v, table), { swarm: null, foil: true, off: ['swarm'] });
  assert.deepEqual(checkedFor(['swarm', 'foil'], 'apart', v, table), { swarm: [1, 2], foil: false, off: ['foil'] });
  assert.deepEqual(checkedFor(['swarm', 'foil'], 'foilOnly', v, table), { swarm: null, foil: true, off: ['swarm'] });
  // A floor the table doesn't know: all off.
  assert.deepEqual(checkedFor(['swarm'], 'nope', v, table), { swarm: null, foil: false, off: ['swarm'] });
  assert.deepEqual(checkedFor(['swarm'], null, null, table).off, ['swarm']);
});

test('twistCheck: applied to a floor setup, and rebuilt from the loadout', () => {
  const t = FLOOR_TEMPLATES[0];
  const built = buildFloor(t, allVariants(t)[0]);
  const { template, variant, ...base } = built;
  const info = { templateId: t.id, variant };
  const e = tableEntry(t.id, variant);
  const { setup, checked } = applyCheckedTwists(base, ['swarm', 'foil'], info);
  assert.equal(setup.enemies.length, base.enemies.length + (checked.swarm ? 1 : 0));
  assert.deepEqual(checked.swarm, e.b || e.s);
  const last = setup.enemies[setup.enemies.length - 1];
  if (checked.swarm) assert.deepEqual([last.kind, last.col, last.row], ['mite', ...checked.swarm]);
  assert.equal(!!(setup.rules && setup.rules.noLifts), checked.foil);
  assert.deepEqual(checkedFromLoadout(base, { checked }), setup);
  assert.equal(checkedFromLoadout(base, {}), base);
  assert.deepEqual(applyCheckedTwists(base, ['no-rest'], info).setup, base);
});

test('twistCheck: Foil is never offered to the Crab', () => {
  for (let n = 0; n < 30; n++) {
    let run = enterEndless({ ...createRun({ seed: `${1000 + n}`, spirit: 'crab' }), floor: BOSS_FLOOR, cleared: 9, status: 'won' });
    for (let loop = 2; loop < 10; loop++) {
      const offered = twistChoices(run, loop);
      assert.ok(!offered.includes('foil'), `seed ${n} loop ${loop}`);
      if (offered.length) run = addTwist(run, offered[0]);
    }
  }
});
