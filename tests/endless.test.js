import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  loopPlan, loopFloor, loopArena, loopOf, canKeepFolding, enterEndless, beginLoop, atGate, canEndHere, endHere,
  endlessReach, cranesAgain, loopTwists, FIRST_LOOP,
} from '../src/core/endless.js';
import {
  createRun, finishFloor, rollOffer, takeOffer, BOSS_FLOOR, RUN_FLOORS,
} from '../src/core/run.js';
import { generateFloor, templateById, templatesFor, FLOOR_TEMPLATES } from '../src/core/floors.js';
import { runScraps, SCRAP_RATES } from '../src/core/scraps.js';
import { runSummary } from '../src/core/summary.js';
import { encodeSaveCode, decodeSaveCode } from '../src/core/saveCode.js';
import { createSave, parseSave, saveSummary } from '../src/core/save.js';
import { createBoard } from '../src/core/board.js';

const SEEDS = ['12345', '777', '4000000000', '31337', '2026'];

/** A floor won with no player on the board: the run keeps its HP. */
const WON = { status: 'won', board: createBoard(3, 3), foldKills: 1 };
const LOST = { status: 'lost', board: createBoard(3, 3), outcome: { cause: 'hp' } };

/** Leave the loop screen taking the first twist offered (if any). */
const begin = (run) => beginLoop(run, loopTwists(run)[0] ?? null);

/** A run of `seed` just after beating the Crane. */
function wonRun(seed = '12345', extra = {}) {
  return {
    ...createRun({ seed, spirit: 'fox' }), floor: BOSS_FLOOR, cleared: 9, foldKills: 5, status: 'won', ...extra,
  };
}

test('endless: loop 1 floors are generateFloor\'s, unchanged', () => {
  for (const seed of SEEDS.slice(0, 2)) {
    for (let k = 1; k <= BOSS_FLOOR; k++) assert.deepEqual(loopFloor(k, seed, 1), generateFloor(k, seed), `${seed} floor ${k}`);
    assert.equal(loopArena(seed, 1), generateFloor(BOSS_FLOOR, seed).info.templateId);
  }
});

test('endless: a normal run never gains an endless field, and its offers keep their stream', () => {
  let run = createRun({ seed: '12345', spirit: 'fox' });
  for (let k = 1; k < BOSS_FLOOR; k++) {
    run = finishFloor(run, WON);
    assert.equal(run.endless, undefined);
    assert.deepEqual(run.offer, rollOffer({ ...run, endless: { loop: 1 } }, k));
    run = takeOffer(run, run.offer.relics[0] ?? 'rest');
  }
  run = finishFloor(run, WON);
  assert.equal(run.status, 'won');
  assert.equal(run.endless, undefined);
});

test('endless: loop plans draw floor k from floors k..min(8, k+L-1), no repeats, arena rotates', () => {
  for (const seed of SEEDS) {
    for (let loop = FIRST_LOOP; loop <= 10; loop++) {
      const plan = loopPlan(seed, loop);
      assert.deepEqual(plan, loopPlan(seed, loop), 'pure');
      const ids = [];
      for (let k = 1; k <= RUN_FLOORS; k++) {
        const t = templateById(plan[k]);
        assert.ok(t.floor >= k && t.floor <= Math.min(RUN_FLOORS, k + loop - 1), `${seed} L${loop} F${k}: ${t.id}`);
        ids.push(t.id);
      }
      assert.equal(templateById(plan[RUN_FLOORS]).floor, RUN_FLOORS, 'floor 8 is an F8 layout');
      assert.equal(new Set(ids).size, ids.length, `${seed} L${loop}: no repeats`);
      assert.equal(templateById(plan[BOSS_FLOOR]).floor, BOSS_FLOOR);
      if (templatesFor(BOSS_FLOOR).length > 1) assert.notEqual(plan[BOSS_FLOOR], loopArena(seed, loop - 1), 'a new arena');
    }
  }
  assert.throws(() => loopPlan('1', 1));
});

// Endless draws paper only (A2): material templates aren't in its pool.
function templateFloorsPaper() {
  return FLOOR_TEMPLATES.filter((t) => t.floor <= RUN_FLOORS && !t.material);
}

test('endless: loop 2 can reach deeper templates, and later loops reach every F1-F8 layout', () => {
  const seen = new Set();
  for (let i = 0; i < 40; i++) {
    const plan = loopPlan(`s${i}`, 8);
    for (let k = 1; k <= RUN_FLOORS; k++) seen.add(plan[k]);
  }
  const all = templateFloorsPaper().length;
  assert.ok(seen.size > all * 0.8, `${seen.size} of ${all}`);
  const deeper = Array.from({ length: 20 }, (_, i) => templateById(loopPlan(`d${i}`, 2)[1]).floor);
  assert.ok(deeper.includes(1) && deeper.includes(2));
});

test('endless: loop floors build their planned template, tagged with the loop', () => {
  const { setup, info } = loopFloor(3, '12345', 4);
  assert.equal(info.templateId, loopPlan('12345', 4)[3]);
  assert.deepEqual([info.floor, info.loop], [3, 4]);
  assert.deepEqual(loopFloor(3, '12345', 4), { setup, info });
  assert.ok(setup.board);
});

test('endless: Keep folding is offered for won runs only (not daily, not twice)', () => {
  assert.equal(canKeepFolding(wonRun()), true);
  assert.equal(canKeepFolding({ ...wonRun(), status: 'lost' }), false);
  assert.equal(canKeepFolding(wonRun('2026-11-29', { daily: '2026-11-29' })), false);
  assert.equal(canKeepFolding({ ...wonRun(), lastFloor: 5 }), false);
  const e = enterEndless(wonRun());
  assert.equal(canKeepFolding(e), false);
  assert.deepEqual([e.status, e.floor, loopOf(e), atGate(e)], ['playing', 1, 2, true]);
  assert.deepEqual(e.endless.won, { cleared: 9, foldKills: 5 });
});

test('endless: a loop runs floors 1-9 with offers, then wraps to the next loop screen', () => {
  let run = begin(enterEndless(wonRun()));
  assert.equal(atGate(run), false);
  assert.equal(canEndHere(enterEndless(wonRun())), false, 'no End here before a loop is played');
  for (let k = 1; k < BOSS_FLOOR; k++) {
    run = finishFloor(run, WON);
    assert.equal(run.offer.floor, k);
    assert.deepEqual(run.offer, rollOffer(run, k));
    run = takeOffer(run, run.offer.relics[0] ?? 'rest');
  }
  run = finishFloor(run, WON);
  assert.deepEqual([run.status, run.floor, loopOf(run), atGate(run), run.offer], ['playing', 1, 3, true, null]);
  assert.deepEqual(endlessReach(run), { loop: 2, floor: BOSS_FLOOR });
  assert.equal(cranesAgain(run), 1);
  assert.equal(canEndHere(run), true);
  const ended = endHere(run);
  assert.equal(ended.status, 'ended');
  const scraps = runScraps(ended);
  assert.equal(scraps.total, 9 * SCRAP_RATES.floor + 9 * SCRAP_RATES.foldKill + SCRAP_RATES.boss + 9 * SCRAP_RATES.twist);
  const sum = runSummary(ended);
  assert.equal(sum.rows.find((r) => r.id === 'endless').value, 'Loop 2 · Floor 9');
});

test('endless: a loss mid-loop earns only what came after the win', () => {
  let run = begin(enterEndless(wonRun()));
  run = takeOffer(finishFloor(run, WON), null);
  run = finishFloor({ ...run, offer: null }, LOST);
  assert.equal(run.status, 'lost');
  const scraps = runScraps(run);
  assert.deepEqual(scraps.lines.map((l) => [l.id, l.count]), [['floors', 1], ['foldKills', 1], ['twists', 1]]);
  const sum = runSummary(run, { earned: scraps, total: 100, banked: true });
  assert.equal(sum.rows.find((r) => r.id === 'endless').value, 'Loop 2 · Floor 2');
  assert.ok(sum.rows.some((r) => r.id === 'scraps'));
});

test('endless: offers past loop 1 draw from their own stream', () => {
  const run = createRun({ seed: '12345', spirit: 'fox' });
  const differ = [1, 2, 3, 4, 5, 6, 7, 8].some((k) => JSON.stringify(rollOffer({ ...run, endless: { loop: 2 } }, k))
    !== JSON.stringify(rollOffer(run, k)));
  assert.ok(differ);
});

test('endless: saves keep the loop; the title says so', () => {
  const run = enterEndless(wonRun());
  const save = parseSave(JSON.parse(JSON.stringify(createSave({ run, at: 1 }))));
  assert.deepEqual(save.run.endless, run.endless);
  const sum = saveSummary(save);
  assert.deepEqual([sum.loop, sum.gate], [2, true]);
});

test('endless: save codes carry the loop, the gate and the win totals', () => {
  // On the loop screen.
  let run = enterEndless(wonRun());
  const atLoop = decodeSaveCode(encodeSaveCode(run));
  assert.equal(atLoop.ok, true);
  assert.deepEqual(atLoop.run, run);
  // Mid-loop on a waiting offer, several loops in.
  run = begin(run);
  for (let i = 0; i < BOSS_FLOOR + 3; i++) {
    run = finishFloor(run, WON);
    if (atGate(run)) run = begin(run);
    else if (i < BOSS_FLOOR + 2) run = takeOffer(run, run.offer.relics[0] ?? 'rest');
  }
  assert.ok(run.offer);
  const mid = decodeSaveCode(encodeSaveCode(run));
  assert.equal(mid.ok, true);
  assert.deepEqual(mid.run, run);
  assert.equal(loopOf(mid.run), 3);
});
