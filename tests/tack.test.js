// 2.2 (T2): Tack (docs/08-roadmap.md "2.x content (D1)"). A tack holds its
// layer and every layer under it on its cell in every fold and lift.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { topLayer, getCell, findCreature } from '../src/core/board.js';
import { TILE, tileDef } from '../src/core/tiles.js';
import { heldCount, foldMoves, validateFold } from '../src/core/fold.js';
import { createFloorState, act, PLAYER_ID } from '../src/core/turn.js';
import { parseMap } from '../src/core/maps.js';
import { buildFoldPreview, CELL } from '../src/render/preview.js';
import { buildFoldAnim } from '../src/render/fx.js';
import { emptyLevel, encodeLevel, decodeLevel, lintLevel, levelSetup, LEVEL_TILES } from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import { stateKey } from '../src/core/solver.js';
import { EDITOR_TOOLS } from '../src/core/editor.js';
import { boardHints, TILE_HINTS, HINTS } from '../src/core/hints.js';

const floor = (rows, opts = {}) => createFloorState({ ...parseMap(rows), ...opts });
const tiles = (board, col, row) => getCell(board, col, row).layers.map((l) => l.tile);
const heights = (board) => board.cells.map((c) => c.layers.length);
const fold = (axis, index, side) => ({ type: 'fold', fold: { axis, index, side } });
const TOP_DOWN = fold('h', 1, 'before'); // row 0 onto row 1
const MID_UP = fold('h', 1, 'after'); // rows 1-2 onto row 0 (row 2 clipped)
const GRID = ['. h .', '. . .', '. @ .'];

test('tack: a walkable tile, map letter h, appended to the level tiles, an editor tool', () => {
  const def = tileDef(TILE.TACK);
  assert.deepEqual({ walkable: def.walkable, hole: def.hole, tack: def.tack }, { walkable: true, hole: false, tack: true });
  assert.equal(parseMap(['@ h']).board.cells[1].layers[0].tile, TILE.TACK);
  assert.deepEqual(LEVEL_TILES[LEVEL_TILES.length - 1], { id: 'tack', tile: TILE.TACK, symbol: 'h' });
  assert.ok(EDITOR_TOOLS.some((t) => t.id === 'tack' && t.tile === 'tack' && t.key === 'h'));
});

test('heldCount: the top tack and everything under it', () => {
  const L = (tile) => ({ tile });
  assert.equal(heldCount([]), 0);
  assert.equal(heldCount([L('floor'), L('wall')]), 0);
  assert.equal(heldCount([L('tack')]), 1);
  assert.equal(heldCount([L('floor'), L('tack'), L('floor')]), 2);
});

test('a tacked cell stays put in a fold; the rest of its side folds', () => {
  const s = floor(GRID);
  const r = act(s, TOP_DOWN);
  assert.ok(r.ok);
  assert.deepEqual(tiles(r.state.board, 1, 0), [TILE.TACK]);
  assert.deepEqual(heights(r.state.board), [0, 1, 0, 2, 1, 2, 1, 1, 1]);
  const m = foldMoves(s.board, TOP_DOWN.fold).moves.find((x) => x.from.col === 1);
  assert.deepEqual({ count: m.count, held: m.held }, { count: 0, held: 1 });
});

test('a key on a tack stays put; so does a creature', () => {
  const s = floor(['. k .', '. . .', '. @ .']);
  getCell(s.board, 1, 0).layers[0].tile = TILE.TACK;
  const r = act(s, TOP_DOWN);
  assert.equal(topLayer(r.state.board, 1, 0).item, 'key');
  assert.ok(!topLayer(r.state.board, 1, 1).item);

  const { board } = parseMap(['. m .', '. . .', '. @ .']);
  getCell(board, 1, 0).layers[0].tile = TILE.TACK;
  const check = validateFold(board, TOP_DOWN.fold);
  assert.ok(check.ok);
  assert.ok(!check.moves.some((x) => x.count && x.from.col === 1), 'the Mite does not ride the fold');
});

test('paper folded onto a tack moves again later; the tack stays', () => {
  const { board, player } = parseMap(GRID, { under: [['_ h _', '_ _ _', '_ _ _']] });
  getCell(board, 1, 0).layers[1].tile = TILE.FLOOR; // tack under plain paper
  const s = createFloorState({ board, player });
  assert.deepEqual(tiles(s.board, 1, 0), [TILE.TACK, TILE.FLOOR]);
  const r = act(s, TOP_DOWN);
  assert.ok(r.ok);
  assert.deepEqual(tiles(r.state.board, 1, 0), [TILE.TACK]);
  assert.deepEqual(tiles(r.state.board, 1, 1), [TILE.FLOOR, TILE.FLOOR]);
});

test('lifting a flap off a tack carries only the flap', () => {
  const s = floor(GRID);
  const up = act(s, MID_UP);
  assert.ok(up.ok);
  assert.deepEqual(tiles(up.state.board, 1, 0), [TILE.TACK, TILE.FLOOR]);
  assert.equal(getCell(up.state.board, 1, 1).layers.length, 0);
  const lift = act(up.state, TOP_DOWN);
  assert.ok(lift.ok);
  assert.ok(foldMoves(up.state.board, TOP_DOWN.fold).lift);
  assert.deepEqual(tiles(lift.state.board, 1, 0), [TILE.TACK]);
  assert.deepEqual(tiles(lift.state.board, 1, 1), [TILE.FLOOR]);
});

test('free undo puts a tacked fold back exactly', () => {
  const s = floor(GRID);
  const r = act(s, TOP_DOWN);
  const u = act(r.state, { type: 'undo' });
  assert.ok(u.ok);
  assert.equal(stateKey(u.state), stateKey(s));
});

test('enemies walk over tacks', () => {
  const s = floor(['@ h m']);
  const w = act(s, { type: 'wait' });
  assert.equal(findCreature(w.state.board, 'mite-0').col, 1);
});

test('fold preview: a held cell is HELD, moves nothing and sends nothing', () => {
  const pv = buildFoldPreview(floor(GRID).board, TOP_DOWN.fold);
  assert.equal(pv.state[1], CELL.HELD);
  assert.equal(pv.moving[1], 0);
  assert.equal(pv.state[4], CELL.NONE, 'its mirror cell receives nothing');
  assert.equal(pv.state[3], CELL.LANDING);
  const { board } = parseMap(GRID, { under: [['_ h _', '_ _ _', '_ _ _']] });
  getCell(board, 1, 0).layers[1].tile = TILE.FLOOR;
  const part = buildFoldPreview(board, TOP_DOWN.fold);
  assert.equal(part.state[1], CELL.LEAVING);
  assert.equal(part.moving[1], 1);
  const anim = buildFoldAnim(board, TOP_DOWN.fold);
  const sheet = anim.sheets.find((x) => x.index === 1);
  assert.equal(sheet.keep, 1);
  assert.deepEqual(anim.base.cells[1].layers.map((l) => l.tile), [TILE.TACK]);
});

test('levels: tacks round-trip through a level code, lint and prove', () => {
  const level = emptyLevel(4, 4);
  level.cells[1 * 4 + 1].tile = 'tack';
  level.cells[2 * 4 + 2] = { ...level.cells[2 * 4 + 2], tile: 'tack', height: 2 };
  assert.deepEqual(lintLevel(level), []);
  const back = decodeLevel(encodeLevel(level));
  assert.ok(back.ok, back.reason);
  assert.deepEqual(back.level.cells.map((c) => [c.tile, c.height]), level.cells.map((c) => [c.tile, c.height]));
  const setup = levelSetup(level);
  assert.deepEqual(tiles(setup.board, 2, 2), [TILE.FLOOR, TILE.TACK]);
  assert.equal(proveLevel(level).status, 'won');
});

test('levels with ink or tacks show those tiles\' hints (boardHints)', () => {
  const level = emptyLevel(4, 4);
  assert.deepEqual(boardHints(levelSetup(level).board), []);
  level.cells[5].tile = 'tack';
  level.cells[6].tile = 'ink';
  assert.deepEqual(boardHints(levelSetup(level).board), ['ink', 'tack']);
  for (const id of Object.values(TILE_HINTS)) assert.equal(HINTS[id].on, 'start');
});
