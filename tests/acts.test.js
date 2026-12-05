import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  actPlan, actFloor, actTier, actDef, atActGate, beginAct, bossesBeaten, clearedBefore, isLongRun, offerAct, runFloors, runMode,
  ACT_COUNT, ACT_FLOORS, ACT_LENGTH, ACT_HEAL, ACT_REST_FLOORS, BOSS_TIER, LONG_FLOORS,
} from '../src/core/acts.js';
import {
  createRun, finishFloor, rollOffer, takeOffer, BOSS_FLOOR,
} from '../src/core/run.js';
import { templateById, templatesFor, generateFloor } from '../src/core/floors.js';
import { canKeepFolding } from '../src/core/endless.js';
import { runScraps, SCRAP_RATES } from '../src/core/scraps.js';
import { runSummary } from '../src/core/summary.js';
import { recordRun, statsView } from '../src/core/stats.js';
import { createMeta } from '../src/core/meta.js';
import { encodeSaveCode, decodeSaveCode } from '../src/core/saveCode.js';
import { createSave, parseSave, saveSummary } from '../src/core/save.js';
import { createBoard } from '../src/core/board.js';
import { TITLE_ROWS, HOWTO_MODES } from '../src/ui/screens.js';
import { parseStats } from '../src/core/stats.js';

const SEEDS = ['12345', '777', '4000000000', '31337', '2026', '9'];

/** A floor won with no player on the board: the run keeps its HP. */
const WON = { status: 'won', board: createBoard(3, 3), foldKills: 1 };
const LOST = { status: 'lost', board: createBoard(3, 3), outcome: { cause: 'fall' } };

const longRun = (seed = '12345', extra = {}) => createRun({
  seed, spirit: 'fox', long: true, ...extra,
});

/** Clear floors until the run reaches `act`'s floor `floor` (offers: first relic, else rest). */
function playTo(run, act, floor) {
  let r = run;
  while (r.status === 'playing' && !(r.act.act === act && r.floor === floor && !r.act.gate)) {
    if (r.offer) r = takeOffer(r, r.offer.relics[0] ?? (r.offer.rest ? 'rest' : null));
    else if (atActGate(r)) r = beginAct(r);
    else r = finishFloor(r, WON);
  }
  return r;
}

test('acts: the boss tier is run.js BOSS_FLOOR; three acts, Paper, Foil, Card', () => {
  assert.equal(BOSS_TIER, BOSS_FLOOR);
  assert.equal(ACT_COUNT, 3);
  assert.deepEqual([1, 2, 3].map((k) => actDef(k).material), ['paper', 'foil', 'card']);
  assert.equal(actDef(4), null);
  assert.equal(LONG_FLOORS, 21);
});

test('acts: act k floor j draws tier min(8, j + 2(k-1)); the boss a Crane arena, act 3\'s a Grand Mantis one', () => {
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((j) => actTier(1, j)), [1, 2, 3, 4, 5, 6, 9]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((j) => actTier(2, j)), [3, 4, 5, 6, 7, 8, 9]);
  assert.deepEqual([1, 2, 3, 4, 5, 6, 7].map((j) => actTier(3, j)), [5, 6, 7, 8, 8, 8, 9]);
  for (const seed of SEEDS) {
    for (let k = 1; k <= ACT_COUNT; k++) {
      const plan = actPlan(seed, k);
      assert.deepEqual(plan, actPlan(seed, k), 'pure');
      assert.equal(plan.material, actDef(k).material);
      for (let j = 1; j <= ACT_LENGTH; j++) assert.equal(templateById(plan.floors[j]).floor, actTier(k, j), `${seed} act ${k} floor ${j}`);
      const boss = templateById(plan.floors[ACT_LENGTH]).rows.join('');
      assert.ok(boss.includes(k === 3 ? 'N' : 'G'), `${seed} act ${k}: its boss`);
    }
  }
});

test('acts: no template twice in a run while its tier has another left', () => {
  for (const seed of SEEDS) {
    const ids = [1, 2, 3].flatMap((k) => Object.values(actPlan(seed, k).floors));
    // Every tier holds enough templates for the three acts today.
    assert.equal(new Set(ids).size, ids.length, `${seed}: ${ids.join(' ')}`);
  }
  // Seeds differ.
  const plans = SEEDS.map((s) => JSON.stringify(actPlan(s, 2)));
  assert.ok(new Set(plans).size > 1);
});

test('acts: a tier that runs dry repeats rather than failing', () => {
  const pool = [1, 2, 3, 4, 5, 6, 7, 8].map((f) => templatesFor(f)[0]).concat(templatesFor(BOSS_TIER).slice(0, 1));
  for (let k = 1; k <= ACT_COUNT; k++) {
    const plan = actPlan('12345', k, pool);
    for (let j = 1; j <= ACT_LENGTH; j++) assert.equal(templateById(plan.floors[j]).floor, actTier(k, j));
  }
  assert.throws(() => actPlan('1', 0), /Not an act/);
});

test('acts: actFloor builds the planned template on its own stream', () => {
  const plan = actPlan('777', 2);
  const out = actFloor(3, '777', 2);
  assert.equal(out.info.templateId, plan.floors[3]);
  // A3: act 2 is foil (its floors carry foil's rules).
  assert.deepEqual([out.info.floor, out.info.act, out.info.material], [3, 2, 'foil']);
  assert.deepEqual(out.setup.rules, { noLifts: true });
  assert.deepEqual(out, actFloor(3, '777', 2), 'pure');
  const own = generateFloor(3, '777', { template: templateById(plan.floors[3]), stream: 'act-2-floor-3' });
  assert.deepEqual(out.setup, own.setup);
});

test('acts: a Long Fold run starts on act 1 with 7-floor acts; daily and Short Runs have no act', () => {
  const run = longRun();
  assert.deepEqual([run.act, run.floor, run.lastFloor], [{ act: 1 }, 1, ACT_LENGTH]);
  assert.ok(isLongRun(run));
  assert.equal(createRun({ seed: '1' }).act, undefined);
  assert.equal(createRun({ daily: '2026-12-04', long: true }).act, undefined);
  assert.equal(runFloors(run), 21);
  assert.equal(runFloors(createRun({ seed: '1' })), BOSS_FLOOR);
});

test('acts: rest after act floors 3 and 6; act offers draw from their own streams', () => {
  let run = longRun('31337');
  for (let j = 1; j < ACT_LENGTH; j++) {
    run = finishFloor(run, WON);
    assert.equal(run.offer.rest, ACT_REST_FLOORS.includes(j), `floor ${j}`);
    assert.equal(run.offer.floor, j);
    run = takeOffer(run, run.offer.relics[0] ?? 'rest');
  }
  assert.deepEqual(ACT_REST_FLOORS, [3, 6]);
  // Act 2's offers aren't act 1's (nor a Short Run's) on the same floor.
  const differs = SEEDS.some((seed) => {
    const a1 = finishFloor(longRun(seed), WON).offer.relics;
    const a2 = finishFloor(playTo(longRun(seed), 2, 1), WON).offer.relics;
    return JSON.stringify(a1) !== JSON.stringify(a2);
  });
  assert.ok(differs);
  const short = finishFloor(createRun({ seed: '12345', spirit: 'fox' }), WON).offer;
  assert.deepEqual(short, rollOffer(createRun({ seed: '12345', spirit: 'fox' }), 1));
});

test('acts: a boss win heals 2 and waits between acts on a relic offer, no rest', () => {
  let run = playTo(longRun('2026'), 1, ACT_LENGTH);
  run = { ...run, hp: 1 };
  run = finishFloor(run, WON);
  assert.ok(atActGate(run));
  assert.deepEqual([run.act, run.floor, run.cleared], [{ act: 2, gate: true }, 1, ACT_LENGTH]);
  assert.equal(run.hp, Math.min(run.maxHp, 1 + 1 + ACT_HEAL), 'clean heal, then +2');
  assert.equal(run.offer.rest, false);
  assert.equal(run.offer.floor, ACT_LENGTH);
  assert.equal(offerAct(run), 1);
  assert.equal(beginAct(run), run, 'the offer comes first');
  run = takeOffer(run, run.offer.relics[0]);
  assert.ok(atActGate(run));
  run = beginAct(run);
  assert.deepEqual([run.act, atActGate(run)], [{ act: 2 }, false]);
  assert.equal(bossesBeaten(run), 1);
});

test('acts: the run is won after act 3\'s boss; scraps, summary and stats count 21 floors and 3 bosses', () => {
  let run = playTo(longRun('12345'), 3, ACT_LENGTH);
  assert.equal(run.cleared, clearedBefore(3, ACT_LENGTH));
  run = finishFloor(run, WON);
  assert.equal(run.status, 'won');
  assert.equal(run.cleared, 21);
  assert.equal(bossesBeaten(run), 3);
  assert.equal(canKeepFolding(run), false, 'endless stays Short Run\'s');
  const boss = runScraps(run).lines.find((l) => l.id === 'boss');
  assert.deepEqual([boss.count, boss.each, boss.label], [3, SCRAP_RATES.boss, 'Act bosses']);
  const sum = runSummary(run);
  assert.equal(sum.rows.find((r) => r.id === 'floors').value, '21 / 21');
  assert.match(sum.text, /three acts/);
  const meta = recordRun(createMeta(), run, 'won', 0, 1);
  // B1: acts 1-2 end with the Crane, act 3 with the Grand Mantis.
  assert.deepEqual([meta.stats.crane, meta.stats.mantis], [2, 1]);
  assert.ok(statsView(meta).sections[0].rows.some((r) => r.label === 'Grand Mantis beaten' && r.value === '1'));
  const torn = recordRun(createMeta(), finishFloor(playTo(longRun('777'), 3, ACT_LENGTH), LOST), 'lost', 0, 1);
  assert.deepEqual([torn.stats.crane, torn.stats.mantis], [2, 0], 'torn at the Mantis: two Cranes beaten');
  assert.equal(meta.stats.recent[0].lastFloor, 21);
});

test('acts: a loss names the act and floor', () => {
  const run = finishFloor(playTo(longRun('777'), 2, 3), LOST);
  assert.equal(run.status, 'lost');
  assert.match(runSummary(run).text, /floor 3 of act 2/);
  assert.equal(runSummary(run).rows.find((r) => r.id === 'act').value, 'Act 2 of 3');
  assert.equal(bossesBeaten(run), 1);
});

test('acts: save codes carry the act, between acts too (offer rolled again)', () => {
  const seed = '4000000000';
  const cases = [
    longRun(seed),
    playTo(longRun(seed), 1, 4),
    playTo(longRun(seed), 2, 5),
    playTo(longRun(seed), 3, ACT_LENGTH),
  ];
  // Between acts, with the offer waiting and once it is taken.
  let gate = finishFloor(playTo(longRun(seed), 2, ACT_LENGTH), WON);
  cases.push(gate);
  gate = takeOffer(gate, gate.offer.relics[0]);
  cases.push(gate);
  // On an act floor's offer.
  cases.push(finishFloor(playTo(longRun(seed), 3, 3), WON));
  for (const run of cases) {
    const code = encodeSaveCode(run);
    assert.ok(code, JSON.stringify(run.act));
    const back = decodeSaveCode(code);
    assert.ok(back.ok, code);
    assert.deepEqual(back.run, run);
  }
  // A Short Run's code has no act.
  assert.equal(decodeSaveCode(encodeSaveCode(createRun({ seed: '5' }))).run.act, undefined);
  // Cleared floors must match the act's floor (they are derived).
  assert.equal(encodeSaveCode({ ...playTo(longRun(seed), 2, 2), cleared: 3 }), null);
});

test('acts: saves keep the act; the title summary shows it', () => {
  const run = finishFloor(playTo(longRun('9'), 1, ACT_LENGTH), WON);
  const save = parseSave(JSON.parse(JSON.stringify(createSave({ run, at: 1 }))));
  assert.deepEqual(save.run, run);
  const sum = saveSummary(save);
  assert.deepEqual([sum.act, sum.actGate], [2, true]);
  assert.deepEqual([saveSummary(createSave({ run: createRun({ seed: '1' }) })).act], [0]);
});

test('acts: ACT_FLOORS floors and a boss', () => {
  assert.equal(ACT_LENGTH, ACT_FLOORS + 1);
});

test('Long Fold (3.0.0): the title row opens after a Crane win and starts a Long Fold spirit pick', () => {
  const row = TITLE_ROWS.find((r) => r.id === 'long-fold');
  assert.ok(row, 'a Long Fold row');
  assert.equal(row.label, 'Long Fold');
  // After New Run, before the daily.
  const ids = TITLE_ROWS.map((r) => r.id);
  assert.equal(ids.indexOf('long-fold'), ids.indexOf('new-run') + 1);
  const c = (extra) => ({ stats: parseStats(null), long: true, save: null, ...extra });
  assert.equal(row.show(c({ long: false })), false);
  assert.equal(row.show(c()), true);
  assert.match(row.note(c()), /paper, foil, card/);
  assert.match(row.note(c({ stats: parseStats({ long: { runs: 2, won: 0, best: 2 } }) })), /best: act 2 of 3: foil/);
  assert.match(row.note(c({ stats: parseStats({ long: { runs: 2, won: 1, best: 3 } }) })), /won once/);
  // New Run's note tells the two apart only once Long Fold is open.
  const newRun = TITLE_ROWS.find((r) => r.id === 'new-run');
  assert.equal(newRun.note(c({ long: false })), null);
  assert.match(newRun.note(c()), /Short Run/);
  // It opens the spirit pick for a Long Fold run, asking first over a saved run.
  const went = [];
  const ctx = { router: { go: (name, params) => went.push([name, params]) } };
  row.go(ctx, c());
  assert.deepEqual(went, [['spirit', { long: true }]]);
  let asked = null;
  row.go(ctx, c({ save: {}, confirmNewRun: (start) => { asked = start; } }));
  assert.equal(went.length, 1, 'asks before replacing the saved run');
  asked();
  assert.deepEqual(went[1], ['spirit', { long: true }]);
});

test('Long Fold (3.0.0): run mode for telemetry; How to Play line; summary says when it opens', () => {
  assert.equal(runMode(longRun()), 'long');
  assert.equal(runMode(createRun({ seed: '1' })), 'short');
  assert.equal(runMode(createRun({ seed: '1', long: true, daily: '2026-12-05' })), 'short', 'a daily is never Long Fold');
  assert.ok(HOWTO_MODES.some((m) => m.title === 'Long Fold' && /Grand Mantis/.test(m.text)));
  const won = { ...createRun({ seed: '1' }), status: 'won', floor: BOSS_FLOOR, cleared: BOSS_FLOOR };
  const scraps = { earned: { lines: [], total: 0 }, total: 0, banked: true };
  assert.equal(runSummary(won, scraps).rows.some((r) => r.id === 'opened'), false);
  assert.ok(runSummary(won, { ...scraps, longFold: true }).rows.some((r) => r.id === 'opened' && /Long Fold/.test(r.value)));
});
