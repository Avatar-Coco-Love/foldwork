// 2.6 (M1): the Paper Moth (docs/08-roadmap.md "2.x content (D1)"). 1 HP,
// steps like a Scrap Mite, but flies (def `fly`): it crosses voids (and
// glides over empty cells), a void folded onto it can't drop it (it rises
// onto it), and ink never hurts it. Pins and bumps still work. Level codes
// get version 2 (4-bit creatures) for it; older codes keep reading.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { findCreature, topLayer, getCell } from '../src/core/board.js';
import { TILE } from '../src/core/tiles.js';
import { CREATURE_DEFS, isFlyer } from '../src/core/creatures.js';
import { createFloorState, act, coverEffect, PLAYER_ID } from '../src/core/turn.js';
import { reachField, enemiesInReach, planEnemy, flyStep } from '../src/core/enemies.js';
import { parseMap, MAP_LEGEND } from '../src/core/maps.js';
import { buildFoldPreview, EFFECT } from '../src/render/preview.js';
import {
  emptyLevel, encodeLevel, decodeLevel, levelSetup, LEVEL_CREATURES, LEVEL_CODE_VERSION,
} from '../src/core/level.js';
import { toolForKey } from '../src/core/editor.js';
import { proveLevel } from '../src/core/prove.js';
import { puzzleKey } from '../src/core/puzzles.js';
import { CAMPAIGN } from '../src/core/puzzleCampaign.js';
import { HINTS, boardHints, CREATURE_HINTS } from '../src/core/hints.js';
import { templateById } from '../src/core/floors.js';
import { solve, stateKey } from '../src/core/solver.js';

const floor = (rows, opts = {}) => createFloorState({ ...parseMap(rows), ...opts });
const types = (r) => r.events.map((e) => e.type);
const at = (s, id) => {
  const c = findCreature(s.board, id);
  return c ? [c.col, c.row] : null;
};
const fold = (axis, index, side) => ({ type: 'fold', fold: { axis, index, side } });
const COL0_ONTO_1 = fold('v', 1, 'before');
const WAIT = { type: 'wait' };

test('moth: 1 HP chaser that flies, map letter M, editor key M, a level creature', () => {
  const def = CREATURE_DEFS.moth;
  assert.deepEqual({ team: def.team, hp: def.hp, attack: def.attack, ai: def.ai, fly: def.fly }, { team: 'enemy', hp: 1, attack: 1, ai: 'chase', fly: true });
  assert.ok(isFlyer({ kind: 'moth' }) && !isFlyer({ kind: 'mite' }));
  assert.equal(MAP_LEGEND.M.enemy, 'moth');
  assert.deepEqual(toolForKey('M'), { tool: 'moth' });
  assert.equal(LEVEL_CREATURES[8], 'moth');
});

test('moth: flies over voids to reach you, where a Mite is stranded', () => {
  const moth = floor(['M o o . @']);
  assert.deepEqual([...enemiesInReach(moth.board, PLAYER_ID)], ['moth-0']);
  let s = moth;
  const r = act(s, WAIT);
  assert.deepEqual(at(r.state, 'moth-0'), [1, 0]);
  assert.equal(topLayer(r.state.board, 1, 0).tile, TILE.VOID, 'it hovers on the void');
  assert.ok(!types(r).includes('fall'));
  s = r.state;
  for (let k = 0; k < 2; k++) s = act(s, WAIT).state;
  assert.deepEqual(at(s, 'moth-0'), [3, 0]);
  const bite = act(s, WAIT);
  assert.ok(types(bite).includes('bump') && types(bite).includes('damage'));

  const mite = floor(['m o o . @']);
  assert.deepEqual([...enemiesInReach(mite.board, PLAYER_ID)], [], 'the Mite has no path');
  assert.ok(!types(act(mite, WAIT)).includes('move'));
});

test('moth: glides over empty cells (no paper) to the next sheet in one move', () => {
  const s = floor(['M . . . @']);
  getCell(s.board, 1, 0).layers = [];
  getCell(s.board, 2, 0).layers = [];
  assert.deepEqual(flyStep(s.board, { col: 0, row: 0 }, { dc: 1, dr: 0 }), { col: 3, row: 0, glide: true });
  const field = reachField(s.board, findCreature(s.board, PLAYER_ID), true);
  assert.equal(field[0], 2);
  const r = act(s, WAIT);
  assert.deepEqual(r.events.find((e) => e.type === 'move'), { type: 'move', id: 'moth-0', from: { col: 0, row: 0 }, to: { col: 3, row: 0 } });
  // It never bites across a gap: with the player just past it, it waits.
  const gap = floor(['M . @']);
  getCell(gap.board, 1, 0).layers = [];
  assert.deepEqual([...enemiesInReach(gap.board, PLAYER_ID)], []);
  assert.deepEqual(planEnemy(gap.board, 'moth-0', { field: null, player: findCreature(gap.board, PLAYER_ID), fold: null }), { type: 'wait' });
  // Walls still stop it.
  assert.deepEqual([...enemiesInReach(floor(['M # @']).board, PLAYER_ID)], []);
});

test('moth: a void folded onto it can\'t drop it: it rises onto the void (a Mite falls)', () => {
  const s = floor(['o M . . . @']);
  assert.equal(coverEffect(s.board, { col: 0, row: 0 }, { col: 1, row: 0 }), 'rise');
  const r = act(s, COL0_ONTO_1);
  assert.ok(r.ok);
  assert.deepEqual(r.events[1], { type: 'rise', id: 'moth-0', at: { col: 1, row: 0 } });
  assert.ok(!types(r).includes('fall') && !types(r).includes('pin'));
  const top = getCell(r.state.board, 1, 0).layers;
  assert.equal(top.length, 2);
  assert.equal(top[1].tile, TILE.VOID);
  assert.ok(findCreature(r.state.board, 'moth-0'), 'still on the board');
  assert.ok(!r.state.foldKills, 'not a fold kill');

  const mite = floor(['o m . . . @']);
  assert.equal(coverEffect(mite.board, { col: 0, row: 0 }, { col: 1, row: 0 }), 'drop');
  assert.ok(types(act(mite, COL0_ONTO_1)).includes('fall'));
});

test('moth: a void sheet that carries another Moth pins it instead', () => {
  const s = floor(['M M . . . . @']);
  topLayer(s.board, 0, 0).tile = TILE.VOID; // the first Moth hovers on a void
  assert.equal(coverEffect(s.board, { col: 0, row: 0 }, { col: 1, row: 0 }), 'pin');
  const r = act(s, COL0_ONTO_1);
  assert.deepEqual(r.events.find((e) => e.type === 'pin'), { type: 'pin', id: 'moth-1', at: { col: 1, row: 0 } });
  assert.ok(!types(r).includes('fall'));
});

test('moth: ink never hurts it, stepped or soaked onto, and it paths over ink', () => {
  const step = floor(['M i i . @']);
  const r = act(step, WAIT);
  assert.deepEqual(at(r.state, 'moth-0'), [1, 0]);
  assert.ok(!types(r).includes('ink') && !types(r).includes('damage'));
  const soak = floor(['M i . . . @']);
  const f = act(soak, COL0_ONTO_1);
  assert.ok(types(f).includes('soak'), 'its paper soaks the ink up');
  assert.ok(!types(f).includes('ink') && !types(f).includes('death'));
  assert.equal(findCreature(f.state.board, 'moth-0').creature.hp, 1);
  // A Mite in its place soaks and dies.
  assert.ok(types(act(floor(['m i . . . @']), COL0_ONTO_1)).includes('death'));
});

test('moth: paper folded onto it pins it (Sharp Edge kills it); a bump kills it', () => {
  const s = floor(['. M . . . @']);
  assert.equal(coverEffect(s.board, { col: 0, row: 0 }, { col: 1, row: 0 }), 'pin');
  const r = act(s, COL0_ONTO_1);
  assert.ok(types(r).includes('pin'));
  assert.ok(!findCreature(r.state.board, 'moth-0').top, 'pinned under the paper');
  assert.ok(!types(act(r.state, WAIT)).includes('move'), 'pinned: it can\'t act');
  const sharp = act(floor(['. M . . . @'], { rules: { pinDamage: 1 } }), COL0_ONTO_1);
  assert.ok(types(sharp).includes('death'));
  assert.equal(findCreature(sharp.state.board, 'moth-0'), null);

  const bump = act(floor(['@ M']), { type: 'move', dir: 'right' });
  assert.ok(types(bump).includes('death'));
  // Even over a void: the player hits it without stepping in.
  const over = act(floor(['@ M']), WAIT); // stays next to the player, bites
  assert.ok(types(over).includes('bump'));
  const s2 = floor(['@ o M']);
  const near = act(s2, WAIT).state; // the Moth flies onto the void beside you
  assert.equal(topLayer(near.board, 1, 0).tile, TILE.VOID);
  const hit = act(near, { type: 'move', dir: 'right' });
  assert.ok(types(hit).includes('death'));
  assert.deepEqual(at(hit.state, PLAYER_ID), [0, 0], 'you stay put');
});

test('moth: a fold that cuts off its flight strands it', () => {
  // The wall in column 2 leaves row 1 as its only way round; folding the
  // wall row up onto row 1 closes it (walls are no footing, even for a Moth).
  const s = floor([
    'M . # . @',
    '. . . . .',
    '# # # # #',
  ]);
  assert.deepEqual([...enemiesInReach(s.board, PLAYER_ID)], ['moth-0']);
  const r = act(s, fold('h', 2, 'after'));
  assert.ok(r.ok, r.reason);
  assert.deepEqual(r.events.find((e) => e.type === 'strand'), { type: 'strand', id: 'moth-0', at: { col: 0, row: 0 } });
  assert.ok(!types(r).includes('move'), 'stranded, it waits');
});

test('moth: the fold preview marks a rise (↑), not a drop', () => {
  const s = floor(['o M . . . @', 'o m . . . .']);
  const pv = buildFoldPreview(s.board, COL0_ONTO_1.fold);
  assert.equal(pv.effect[1], EFFECT.RISE);
  assert.equal(pv.effect[7], EFFECT.DROP);
});

test('moth: the solver tells a Moth from a Mite (stateKey) and wins a Moth floor', () => {
  assert.notEqual(stateKey(floor(['M . @'])), stateKey(floor(['m . @'])));
  const lv = emptyLevel(5, 5);
  lv.cells[7].creature = 'moth';
  assert.ok(solve(createFloorState(levelSetup(lv))).solvable);
});

test('level codes: a Moth level is code version 2 and round-trips', () => {
  assert.equal(LEVEL_CODE_VERSION, 2);
  const level = emptyLevel(5, 5);
  level.cells[7].creature = 'moth';
  level.cells[12].tile = 'void';
  const code = encodeLevel(level);
  assert.ok(code.startsWith('FL-4') || code.startsWith('FL-5'), code);
  assert.deepEqual(decodeLevel(code), { ok: true, level });
  assert.equal(encodeLevel(level, { version: 1 }), null, 'a version 1 code has no room for a Moth');
  const proved = proveLevel(level);
  assert.equal(proved.status, 'won');
  assert.deepEqual(decodeLevel(encodeLevel(proved.level)).level, proved.level);
  // Moth levels show its hint.
  const setup = levelSetup(level);
  assert.deepEqual(boardHints(setup.board, setup.enemies), ['moth-fly']);
  assert.equal(HINTS[CREATURE_HINTS.moth].on, 'start');
});

test('level codes: a level without a Moth keeps its version 1 code (and its puzzleKey); version 2 reads it too', () => {
  const level = emptyLevel(5, 5);
  level.cells[7].creature = 'bloom';
  const v1 = encodeLevel(level);
  assert.ok(v1.startsWith('FL-2') || v1.startsWith('FL-3'), v1);
  const v2 = encodeLevel(level, { version: 2 });
  assert.notEqual(v1, v2);
  assert.deepEqual(decodeLevel(v1), { ok: true, level });
  assert.deepEqual(decodeLevel(v2), { ok: true, level });
  // Every pre-2.6 campaign level reads and writes back to the same code,
  // so its puzzleKey (stars) is unchanged.
  for (const entry of CAMPAIGN.filter((e) => e.chapter <= 3)) {
    const read = decodeLevel(entry.code);
    assert.ok(read.ok, entry.id);
    assert.equal(encodeLevel(read.level), entry.code, entry.id);
  }
  const key = (id) => puzzleKey(decodeLevel(CAMPAIGN.find((e) => e.id === id).code).level);
  assert.equal(key('c1-1'), 'p92f90707', 'stars keys from before 2.6');
  assert.equal(key('c3-1'), 'p1d6af975');
});

test('f7-moat teaches the Moth: its hints, and with Mites the moat would keep you safe', () => {
  const t = templateById('f7-moat');
  assert.ok(t.hints.includes('moth-fly'));
  const s = floor(t.rows);
  assert.equal(enemiesInReach(s.board, PLAYER_ID).size, 2);
  const mites = floor(t.rows.map((r) => r.replace(/M/g, 'm')));
  assert.equal(enemiesInReach(mites.board, PLAYER_ID).size, 0);
});
