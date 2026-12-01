// 2.1 (T1): Ink (docs/08-roadmap.md "2.x content (D1)"). Stepping or
// soaking onto it hurts; plain floor folded onto it soaks it up; enemies
// never walk onto it.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { findCreature, topLayer, getCell } from '../src/core/board.js';
import { TILE, tileDef } from '../src/core/tiles.js';
import { createFloorState, act, soakCount, INK_DAMAGE, PLAYER_ID } from '../src/core/turn.js';
import { planEnemy, reachField, enemiesInReach, fieldAt, slidePath } from '../src/core/enemies.js';
import { parseMap } from '../src/core/maps.js';
import { buildFoldPreview } from '../src/render/preview.js';
import { emptyLevel, encodeLevel, decodeLevel, lintLevel, levelSetup, LEVEL_TILES } from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import { stateKey } from '../src/core/solver.js';

const floor = (rows, opts = {}) => createFloorState({ ...parseMap(rows), ...opts });
const types = (r) => r.events.map((e) => e.type);
const hp = (s, id = PLAYER_ID) => findCreature(s.board, id)?.creature.hp;
const fold = (axis, index, side) => ({ type: 'fold', fold: { axis, index, side } });
const COL0_ONTO_1 = fold('v', 1, 'before');

test('ink: a walkable tile, map letter i, appended to the level tiles', () => {
  const def = tileDef(TILE.INK);
  assert.deepEqual({ walkable: def.walkable, hole: def.hole, ink: def.ink }, { walkable: true, hole: false, ink: true });
  assert.equal(parseMap(['@ i']).board.cells[1].layers[0].tile, TILE.INK);
  assert.deepEqual(LEVEL_TILES.find((t) => t.id === 'ink'), { id: 'ink', tile: TILE.INK, symbol: 'i' });
});

test('stepping onto ink costs INK_DAMAGE; standing on it costs nothing more', () => {
  const s = floor(['@ i .']);
  const r = act(s, { type: 'move', dir: 'right' });
  assert.ok(r.ok);
  assert.ok(types(r).includes('ink') && types(r).includes('damage'));
  assert.equal(hp(r.state), 3 - INK_DAMAGE);
  const w = act(r.state, { type: 'wait' });
  assert.equal(hp(w.state), 3 - INK_DAMAGE);
  assert.ok(!types(w).includes('ink'));
});

test('ink is not a hit: Laminate does not block it, and it can end the floor', () => {
  const s = floor(['@ i .'], { rules: { wards: 1 }, hp: 1, maxHp: 1 });
  const r = act(s, { type: 'move', dir: 'right' });
  assert.ok(!types(r).includes('block'));
  assert.equal(r.state.status, 'lost');
});

test('enemies path around ink, and wait when ink is the only way', () => {
  const around = floor(['@ i m', '. . .']);
  const field = reachField(around.board, findCreature(around.board, PLAYER_ID));
  assert.deepEqual(planEnemy(around.board, 'mite-0', { field, player: findCreature(around.board, PLAYER_ID), fold: null }),
    { type: 'move', to: { col: 2, row: 1 } });
  const r = act(around, { type: 'wait' });
  assert.ok(!types(r).includes('ink'));

  const blocked = floor(['@ i m']);
  assert.deepEqual([...enemiesInReach(blocked.board, PLAYER_ID)], []);
  const w = act(blocked, { type: 'wait' });
  assert.ok(!types(w).includes('move'), 'the Mite waits rather than step onto ink');
});

test('an enemy a fold left on ink can walk off it', () => {
  const s = floor(['@ . . m']);
  getCell(s.board, 3, 0).layers[0].tile = TILE.INK;
  const player = findCreature(s.board, PLAYER_ID);
  const field = reachField(s.board, player);
  assert.equal(field[3], -1);
  assert.equal(fieldAt(s.board, field, 3, 0), 3);
  assert.deepEqual(planEnemy(s.board, 'mite-0', { field, player, fold: null }), { type: 'move', to: { col: 2, row: 0 } });
  assert.deepEqual([...enemiesInReach(s.board, PLAYER_ID)], ['mite-0']);
});

test('Creaseling slides stop before ink', () => {
  const { board } = parseMap(['. . . .', '. . . .', '. i . .', '. . . .']);
  assert.deepEqual(slidePath(board, { col: 1, row: 0 }, { axis: 'v', index: 3 }, { col: 1, row: 3 }, 3), [{ col: 1, row: 1 }]);
});

test('soaking: plain floor folded onto ink turns to ink; a wall covers it', () => {
  const s = floor(['. i @', '. . .']);
  const r = act(s, COL0_ONTO_1);
  assert.ok(r.ok);
  assert.equal(topLayer(r.state.board, 1, 0).tile, TILE.INK);
  assert.deepEqual(r.events.find((e) => e.type === 'soak'), { type: 'soak', at: { col: 1, row: 0 }, layers: 1 });
  assert.equal(topLayer(r.state.board, 1, 1).tile, TILE.FLOOR, 'no ink under row 1: nothing soaks');

  const walled = act(floor(['# i @', '. . .']), COL0_ONTO_1);
  assert.equal(topLayer(walled.state.board, 1, 0).tile, TILE.WALL);
  assert.ok(!types(walled).includes('soak'));
});

test('soaking stops at the first tile that isn\'t plain floor', () => {
  const { board, player } = parseMap(['. i @'], { under: [['# _ _']] });
  const s = createFloorState({ board, player });
  assert.equal(soakCount(s.board, { col: 0, row: 0 }, { col: 1, row: 0 }, 2), 0, 'a wall at the bottom covers the ink');
  const { board: b2, player: p2 } = parseMap(['# i @'], { under: [['. _ _']] });
  const s2 = createFloorState({ board: b2, player: p2 });
  assert.equal(soakCount(s2.board, { col: 0, row: 0 }, { col: 1, row: 0 }, 2), 1, 'the floor soaks, the wall above covers');
  const r = act(s2, COL0_ONTO_1);
  const layers = getCell(r.state.board, 1, 0).layers.map((l) => l.tile);
  assert.deepEqual(layers, [TILE.INK, TILE.INK, TILE.WALL]);
});

test('a creature riding paper that soaks takes ink damage (a fold kill for a Mite)', () => {
  const s = floor(['m i @', '. . .']);
  const r = act(s, COL0_ONTO_1);
  assert.ok(types(r).includes('ink'));
  assert.ok(types(r).includes('death'));
  assert.equal(r.state.foldKills, 1);
  const self = floor(['@ i .', '. . .']);
  const r2 = act(self, COL0_ONTO_1);
  assert.equal(hp(r2.state), 3 - INK_DAMAGE, 'the player too');
});

test('stains stay with the paper; free undo puts everything back', () => {
  const s = floor(['. i @', '. . .']);
  const r = act(s, COL0_ONTO_1);
  const u = act(r.state, { type: 'undo' });
  assert.ok(u.ok);
  assert.equal(topLayer(u.state.board, 0, 0).tile, TILE.FLOOR);
  assert.equal(topLayer(u.state.board, 1, 0).tile, TILE.INK);
  assert.equal(stateKey(u.state), stateKey(s));
  // Lifting the flap back carries the stained paper home.
  const lift = act(r.state, fold('v', 1, 'after'));
  assert.ok(lift.ok);
  assert.equal(topLayer(lift.state.board, 0, 0).tile, TILE.INK);
  assert.equal(topLayer(lift.state.board, 1, 0).tile, TILE.INK);
});

test('fold preview marks a landing that soaks all the way up', () => {
  const pv = buildFoldPreview(floor(['. i @', '. . .']).board, COL0_ONTO_1.fold);
  assert.equal(pv.soak[1], 1);
  assert.equal(pv.soak[4], 0);
  const walled = buildFoldPreview(floor(['# i @', '. . .']).board, COL0_ONTO_1.fold);
  assert.equal(walled.soak[1], 0);
});

test('levels: ink round-trips through a level code, lints and proves', () => {
  const level = emptyLevel(4, 4);
  level.cells[1 * 4 + 1].tile = 'ink';
  level.cells[2 * 4 + 2].tile = 'ink';
  assert.deepEqual(lintLevel(level), []);
  const back = decodeLevel(encodeLevel(level));
  assert.ok(back.ok, back.reason);
  assert.deepEqual(back.level.cells.map((c) => c.tile), level.cells.map((c) => c.tile));
  const setup = levelSetup(level);
  assert.equal(topLayer(setup.board, 1, 1).tile, TILE.INK);
  assert.equal(proveLevel(level).status, 'won');
});

// 2.4 (F1): the ink relics. Both only help.
test('Blotting Paper: ink never hurts you, stepping or soaking', () => {
  const step = act(floor(['@ i .'], { rules: { blotting: true } }), { type: 'move', dir: 'right' });
  assert.ok(step.ok);
  assert.equal(hp(step.state), 3);
  assert.ok(step.events.find((e) => e.type === 'ink' && e.blotted));
  assert.ok(!types(step).includes('damage'));
  const soaked = act(floor(['@ i', '. .'], { rules: { blotting: true }, hp: 1 }), COL0_ONTO_1);
  assert.ok(types(soaked).includes('soak'));
  assert.equal(soaked.state.status, 'playing');
  assert.equal(hp(soaked.state), 1);
  // Enemies still take it.
  const mite = act(floor(['m i', '. .', '@ .'], { rules: { blotting: true } }), COL0_ONTO_1);
  assert.equal(findCreature(mite.state.board, 'mite-0'), null);
});

test('Wet Ink: an enemy hurt by ink takes 1 more; you do not', () => {
  const plain = act(floor(['C i', '. .', '@ .']), COL0_ONTO_1);
  assert.equal(findCreature(plain.state.board, 'creaseling-0').creature.hp, 1);
  const wet = act(floor(['C i', '. .', '@ .'], { rules: { wetInk: 1 } }), COL0_ONTO_1);
  assert.equal(findCreature(wet.state.board, 'creaseling-0'), null);
  assert.equal(wet.state.foldKills, 1);
  const you = act(floor(['@ i .'], { rules: { wetInk: 1 } }), { type: 'move', dir: 'right' });
  assert.equal(hp(you.state), 3 - INK_DAMAGE);
});

test('ink relics: rule fields from their hooks, codes appended', async () => {
  const { RELIC_DEFS } = await import('../src/core/relics.js');
  const { CODE_RELICS } = await import('../src/core/saveCode.js');
  const { DEFAULT_RULES } = await import('../src/core/turn.js');
  assert.equal(RELIC_DEFS['blotting-paper'].hooks.rules(DEFAULT_RULES).blotting, true);
  assert.equal(RELIC_DEFS['wet-ink'].hooks.rules(DEFAULT_RULES).wetInk, 1);
  assert.deepEqual(CODE_RELICS.slice(-2), ['blotting-paper', 'wet-ink']);
  assert.deepEqual([RELIC_DEFS['blotting-paper'].rarity, RELIC_DEFS['wet-ink'].rarity], ['common', 'uncommon']);
});
