import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  EDITOR_TOOLS, toolForKey, paint, resizeLevel, setCharges, setSpirit, setVerb, setTitle, createEditor, commit, paintCell,
  setLink, undo, redo, canUndo, canRedo, previewBoard, HISTORY_MAX, LEVEL_SPIRITS,
} from '../src/core/editor.js';
import {
  emptyLevel, plainCell, lintLevel, levelSetup, encodeLevel, LEVEL_TILES, LEVEL_CREATURES, MAX_HEIGHT, MAX_CHARGES,
} from '../src/core/level.js';
import { createFloorState, PLAYER_ID } from '../src/core/turn.js';
import { findCreature } from '../src/core/board.js';
import { SPIRIT_DEFS } from '../src/core/spirits.js';
import { createLevelStore, entryLevel, LEVELS_KEY, LEVELS_MAX } from '../src/ui/levelStore.js';
import { TITLE_ROWS } from '../src/ui/screens.js';

const at = (level, col, row) => level.cells[row * level.w + col];
const idx = (level, col, row) => row * level.w + col;
const players = (level) => level.cells.filter((c) => c.creature === 'player').length;
/** A proven-looking level (any line will do: editing must drop it). */
const proven = (level = emptyLevel()) => ({ ...level, line: ['u', 'u'] });

function fakeStorage() {
  const data = new Map();
  return {
    data,
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

test('tools: the spec\'s palette, each with a unique key and label', () => {
  assert.deepEqual(EDITOR_TOOLS.map((t) => t.id), [
    'floor', 'wall', 'void', 'ink', 'tack', 'exit', 'lock', 'key', 'plate', 'gate', 'thicker', 'thinner',
    'player', 'mite', 'wasp', 'brute', 'creaseling', 'lockjaw', 'bloom', 'moth', 'eraser',
  ]);
  assert.equal(new Set(EDITOR_TOOLS.map((t) => t.key)).size, EDITOR_TOOLS.length);
  assert.deepEqual(EDITOR_TOOLS.map((t) => t.key).join(' '), '. # o i h E L k 1 a + - @ m W B C J S M x');
  // Every enemy a level can hold has a tool.
  const kinds = EDITOR_TOOLS.filter((t) => t.kind === 'creature').map((t) => t.creature);
  assert.deepEqual(kinds, LEVEL_CREATURES.filter(Boolean));
  // Tile tools name real level tiles.
  for (const t of EDITOR_TOOLS.filter((d) => d.kind === 'tile')) assert.ok(LEVEL_TILES.some((d) => d.id === t.tile), t.id);
});

test('keys: map letters pick tools, case-forgiving where it is free', () => {
  assert.deepEqual(toolForKey('#'), { tool: 'wall' });
  assert.deepEqual(toolForKey('C'), { tool: 'creaseling' });
  assert.deepEqual(toolForKey('c'), { tool: 'gate', link: 3 });
  assert.deepEqual(toolForKey('2'), { tool: 'plate', link: 2 });
  assert.deepEqual(toolForKey('e'), { tool: 'exit' });
  assert.deepEqual(toolForKey('w'), { tool: 'wasp' });
  assert.deepEqual(toolForKey('='), { tool: 'thicker' });
  assert.deepEqual(toolForKey('X'), { tool: 'eraser' });
  assert.deepEqual(toolForKey('h'), { tool: 'tack' });
  assert.deepEqual(toolForKey('M'), { tool: 'moth' });
  assert.deepEqual(toolForKey('m'), { tool: 'mite' });
  for (const k of ['z', 'y', 't', 'Z', 'ArrowUp', '', null]) assert.equal(toolForKey(k), null, String(k));
});

test('paint: tiles, and the latest paint wins over what it conflicts with', () => {
  let lv = emptyLevel(5, 5);
  lv = paint(lv, idx(lv, 1, 1), 'mite');
  lv = paint(lv, idx(lv, 1, 1), 'key');
  assert.deepEqual(at(lv, 1, 1), { height: 1, tile: 'floor', key: true, creature: 'mite' });
  // A wall clears the mite and the key.
  lv = paint(lv, idx(lv, 1, 1), 'wall');
  assert.deepEqual(at(lv, 1, 1), { height: 1, tile: 'wall', key: false, creature: null });
  // A creature on a wall makes it floor (never refused).
  lv = paint(lv, idx(lv, 1, 1), 'brute');
  assert.deepEqual(at(lv, 1, 1), { height: 1, tile: 'floor', key: false, creature: 'brute' });
  // A key on a void makes it floor too.
  lv = paint(lv, idx(lv, 2, 2), 'void');
  lv = paint(lv, idx(lv, 2, 2), 'key');
  assert.equal(at(lv, 2, 2).tile, 'floor');
  // The exit takes the player off; the player on the exit makes it floor.
  const exitAt = lv.cells.findIndex((c) => c.tile === 'exit');
  const withPlayer = paint(lv, exitAt, 'player');
  assert.equal(withPlayer.cells[exitAt].tile, 'floor');
  assert.equal(withPlayer.cells[exitAt].creature, 'player');
  assert.equal(paint(withPlayer, exitAt, 'exit').cells[exitAt].creature, null);
  // Enemies may stand on the exit.
  assert.equal(paint(lv, exitAt, 'wasp').cells[exitAt].tile, 'exit');
  // Whatever is painted, the cell never trips the lint's footing rules.
  for (const t of EDITOR_TOOLS) {
    for (const base of ['wall', 'void', 'lock', 'gate', 'exit', 'mite', 'key']) {
      const painted = paint(paint(emptyLevel(5, 5), 7, base), 7, t.id);
      const codes = lintLevel(painted).map((p) => p.code);
      assert.ok(!codes.some((c) => c.endsWith('footing') || c === 'player-exit'), `${base} then ${t.id}: ${codes}`);
    }
  }
});

test('paint: one player, eraser, thicker and thinner within 1-3', () => {
  let lv = emptyLevel(6, 6);
  lv = paint(lv, idx(lv, 0, 0), 'player');
  assert.equal(players(lv), 1);
  assert.equal(at(lv, 0, 0).creature, 'player');
  assert.equal(at(lv, 3, 5).creature, null);
  for (let i = 0; i < 5; i++) lv = paint(lv, idx(lv, 2, 2), 'thicker');
  assert.equal(at(lv, 2, 2).height, MAX_HEIGHT);
  for (let i = 0; i < 5; i++) lv = paint(lv, idx(lv, 2, 2), 'thinner');
  assert.equal(at(lv, 2, 2).height, 1);
  lv = paint(paint(paint(lv, idx(lv, 3, 3), 'thicker'), idx(lv, 3, 3), 'gate'), idx(lv, 3, 3), 'eraser');
  assert.deepEqual(at(lv, 3, 3), plainCell());
  // Painting what is already there changes nothing (same object back).
  const same = paint(lv, idx(lv, 2, 2), 'thinner');
  assert.equal(same, lv);
});

test('paint: tapping again cycles plates 1-3 and gates a-c, and takes pieces off', () => {
  let lv = emptyLevel(5, 5);
  const i = idx(lv, 1, 2);
  lv = paint(lv, i, 'plate');
  assert.equal(lv.cells[i].tile, 'plate-1');
  const seen = [];
  for (let n = 0; n < 3; n++) {
    lv = paint(lv, i, 'plate');
    seen.push(lv.cells[i].tile);
  }
  assert.deepEqual(seen, ['plate-2', 'plate-3', 'plate-1']);
  lv = paint(lv, i, 'gate', { link: 2 });
  assert.equal(lv.cells[i].tile, 'gate-b');
  lv = paint(lv, i, 'gate');
  assert.equal(lv.cells[i].tile, 'gate-c');
  // A drag crossing it (cycle off) paints the link it carries.
  assert.equal(paint(lv, i, 'gate', { cycle: false, link: 3 }), lv);
  assert.equal(paint(lv, i, 'gate', { cycle: false, link: 1 }).cells[i].tile, 'gate-a');
  // Key and creatures come off on a second tap, not on a drag.
  const j = idx(lv, 3, 3);
  lv = paint(lv, j, 'key');
  assert.equal(paint(lv, j, 'key', { cycle: false }), lv);
  assert.equal(paint(lv, j, 'key').cells[j].key, false);
  lv = paint(lv, j, 'lockjaw');
  assert.equal(paint(lv, j, 'lockjaw').cells[j].creature, null);
  assert.equal(paint(lv, j, 'lockjaw', { cycle: false }), lv);
});

test('editing clears the proof; the title keeps it', () => {
  const lv = proven();
  assert.equal(paint(lv, 0, 'wall').line, null);
  assert.equal(resizeLevel(lv, 5, 6).line, null);
  assert.equal(setCharges(lv, 5).line, null);
  assert.equal(setSpirit(lv, 'frog').line, null);
  assert.deepEqual(setTitle(lv, 'my level!').line, ['u', 'u']);
  assert.equal(setTitle(lv, 'my level!').title, 'MY LEVEL!');
  // No change: no new object, the proof stays.
  assert.equal(paint(lv, 1, 'floor'), lv);
  assert.equal(setCharges(lv, lv.charges), lv);
});

test('charges 0-9 and spirits from the level code list', () => {
  const lv = emptyLevel();
  assert.equal(setCharges(lv, 12).charges, MAX_CHARGES);
  assert.equal(setCharges(lv, -1).charges, 0);
  for (const id of Object.keys(SPIRIT_DEFS)) {
    assert.ok(LEVEL_SPIRITS.includes(id), id);
    assert.equal(setSpirit(lv, id).spirit, id);
    assert.deepEqual(lintLevel(setSpirit(lv, id)), []);
  }
  assert.equal(setSpirit(setSpirit(lv, 'fox'), 'dragon').spirit, null);
});

test('resize: keeps the cells that fit, stays in 4-7 and keeps a player', () => {
  let lv = emptyLevel(6, 6);
  lv = paint(lv, idx(lv, 1, 1), 'wall');
  const big = resizeLevel(lv, 7, 9);
  assert.equal(big.w, 7);
  assert.equal(big.h, 7);
  assert.equal(big.cells.length, 49);
  assert.equal(at(big, 1, 1).tile, 'wall');
  assert.deepEqual(at(big, 6, 6), plainCell());
  assert.equal(at(big, 3, 5).creature, 'player');
  // Shrinking cuts the player's row off: it comes back bottom-centre.
  const small = resizeLevel(lv, 4, 4);
  assert.equal(small.w, 4);
  assert.equal(at(small, 1, 1).tile, 'wall');
  assert.equal(players(small), 1);
  assert.equal(at(small, 2, 3).creature, 'player');
  assert.deepEqual(lintLevel(small), []);
  assert.equal(resizeLevel(lv, 2, 2).w, 4);
  assert.equal(resizeLevel(lv, 6, 6), lv);
  // A level with no player doesn't get one.
  const none = paint(lv, idx(lv, 3, 5), 'player');
  assert.equal(players(resizeLevel(none, 5, 5)), 0);
});

test('undo and redo: one step per edit, a drag stroke is one step', () => {
  let ed = createEditor(emptyLevel(5, 5));
  assert.equal(canUndo(ed), false);
  ed = paintCell(ed, 5, 'wall');
  ed = paintCell(ed, 6, 'wall', { stroke: 's1', first: true });
  ed = paintCell(ed, 7, 'wall', { stroke: 's1', first: false });
  ed = paintCell(ed, 8, 'wall', { stroke: 's1', first: false });
  assert.equal(ed.past.length, 2);
  ed = undo(ed);
  assert.deepEqual(ed.level.cells.slice(5, 9).map((c) => c.tile), ['wall', 'floor', 'floor', 'floor']);
  assert.equal(canRedo(ed), true);
  ed = redo(ed);
  assert.deepEqual(ed.level.cells.slice(5, 9).map((c) => c.tile), ['wall', 'wall', 'wall', 'wall']);
  // A new edit after undo drops the redo; a stroke id seen before an undo starts a fresh step.
  ed = undo(ed);
  ed = paintCell(ed, 9, 'void', { stroke: 's1' });
  assert.equal(canRedo(ed), false);
  assert.equal(ed.past.length, 2);
  // A paint that changes nothing adds no step.
  const before = ed;
  assert.equal(paintCell(ed, 9, 'void', { first: false }), before);
  // Title typing joins one step.
  ed = commit(ed, setTitle(ed.level, 'A'), 'title');
  ed = commit(ed, setTitle(ed.level, 'AB'), 'title');
  assert.equal(ed.past.length, 3);
  assert.equal(undo(ed).level.title, '');
});

test('undo history is capped at 50 steps', () => {
  let ed = createEditor(emptyLevel(7, 7));
  for (let i = 0; i < 70; i++) ed = paintCell(ed, i % 49, i < 49 ? 'wall' : 'void');
  assert.equal(ed.past.length, HISTORY_MAX);
  let n = 0;
  while (canUndo(ed)) {
    ed = undo(ed);
    n++;
  }
  assert.equal(n, HISTORY_MAX);
  assert.ok(ed.future.length <= HISTORY_MAX);
  // The oldest steps are the ones dropped: the first 20 walls stay.
  assert.equal(ed.level.cells[19].tile, 'wall');
  assert.equal(ed.level.cells[20].tile, 'floor');
});

test('plates and gates: new ones get the link last chosen', () => {
  let ed = createEditor(emptyLevel(5, 5));
  ed = paintCell(ed, 0, 'plate');
  ed = paintCell(ed, 0, 'plate'); // tap again: plate 2, and new plates follow
  ed = paintCell(ed, 1, 'plate');
  assert.equal(ed.level.cells[1].tile, 'plate-2');
  ed = setLink(ed, 'gate', 3);
  ed = paintCell(ed, 2, 'gate');
  assert.equal(ed.level.cells[2].tile, 'gate-c');
  assert.equal(setLink(ed, 'gate', 4), ed);
});

test('preview board: any draft draws; a clean one matches the floor it plays', () => {
  let lv = emptyLevel(5, 5);
  lv = paint(lv, idx(lv, 1, 1), 'plate');
  lv = paint(lv, idx(lv, 3, 1), 'gate');
  lv = paint(lv, idx(lv, 1, 1), 'mite'); // the mite presses the plate: the gate shows open
  lv = setSpirit(lv, 'turtle');
  const board = previewBoard(lv);
  const state = createFloorState(levelSetup(lv));
  const view = (b) => b.cells.map((c) => c.layers.map((l) => [l.tile, l.link ?? null, l.creature ? l.creature.kind : null]));
  assert.deepEqual(view(board), view(state.board));
  assert.equal(findCreature(board, PLAYER_ID).creature.hp, SPIRIT_DEFS.turtle.hp);
  // Two players and no exit: no floor setup, still a board to show.
  const draft = { ...lv, cells: lv.cells.map((c) => (c.tile === 'exit' ? { ...c, tile: 'floor', creature: 'player' } : c)) };
  assert.ok(lintLevel(draft).length >= 2);
  assert.throws(() => levelSetup(draft));
  const drawn = previewBoard(draft);
  assert.equal(drawn.cells.filter((c) => c.layers.some((l) => l.creature?.kind === 'player')).length, 2);
});

test('saved levels: round trip of clean levels (as codes) and drafts', () => {
  const storage = fakeStorage();
  let t = 1000;
  const store = createLevelStore(storage, { now: () => t++ });
  const clean = setTitle(paint(emptyLevel(5, 6), 3, 'wall'), 'Walls');
  const draft = paint(emptyLevel(), idx(emptyLevel(), 3, 5), 'player'); // no player: doesn't lint
  assert.equal(encodeLevel(draft), null);
  const a = store.save(null, clean);
  const b = store.save(null, draft);
  assert.ok(a.ok && b.ok && a.stored && a.id !== b.id);
  const saved = JSON.parse(storage.getItem(LEVELS_KEY));
  assert.equal(saved.levels[1].code, encodeLevel(clean));
  assert.ok(saved.levels[0].draft);
  // A fresh store (a new session) reads both back.
  const again = createLevelStore(storage);
  const list = again.list();
  assert.deepEqual(list.map((e) => e.id), [b.id, a.id]);
  assert.deepEqual(again.get(a.id), clean);
  assert.deepEqual(again.get(b.id).cells, draft.cells);
  assert.deepEqual(list.map((e) => [e.title, e.size, e.playable, e.proven]), [['', '6×6', false, false], ['WALLS', '5×6', true, false]]);
  // Saving over an id updates it in place and moves it first.
  const edited = store.save(a.id, paint(clean, 4, 'void'));
  assert.equal(edited.id, a.id);
  assert.equal(createLevelStore(storage).list()[0].level.cells[4].tile, 'void');
  store.remove(b.id);
  assert.deepEqual(createLevelStore(storage).list().map((e) => e.id), [a.id]);
});

test('saved levels: at most 50; bad entries are skipped, not lost', () => {
  const storage = fakeStorage();
  const store = createLevelStore(storage);
  for (let i = 0; i < LEVELS_MAX; i++) assert.ok(store.save(null, emptyLevel()).ok);
  assert.deepEqual(store.save(null, emptyLevel()), { ok: false, reason: 'full' });
  const first = store.list()[0].id;
  assert.ok(store.save(first, emptyLevel(4, 4)).ok, 'an existing slot still saves when full');
  store.remove(first);
  assert.ok(store.save(null, emptyLevel()).ok);
  assert.equal(store.count, LEVELS_MAX);
  // A code that doesn't read (newer version, damaged) stays stored, unlisted.
  const raw = JSON.parse(storage.getItem(LEVELS_KEY));
  raw.levels.push({ id: 'odd', at: 0, code: 'FL-ZZZZ' });
  raw.levels.push({ id: 'bad', at: 0, draft: { w: 9, h: 9, cells: [] } });
  storage.setItem(LEVELS_KEY, JSON.stringify(raw));
  const reread = createLevelStore(storage);
  assert.equal(reread.list().length, LEVELS_MAX);
  assert.equal(entryLevel({ id: 'x', code: 'FL-ZZZZ' }), null);
  reread.remove(reread.list()[0].id);
  assert.ok(JSON.parse(storage.getItem(LEVELS_KEY)).levels.some((e) => e.id === 'odd'));
  // Broken JSON reads as nothing saved.
  storage.setItem(LEVELS_KEY, '{not json');
  assert.deepEqual(createLevelStore(storage).list(), []);
});

test('saved levels: a throwing or missing storage keeps them for the session', () => {
  const throwing = {
    getItem() { throw new Error('blocked'); },
    setItem() { throw new Error('full'); },
    removeItem() { throw new Error('blocked'); },
  };
  for (const storage of [throwing, null]) {
    const store = createLevelStore(storage);
    assert.deepEqual(store.list(), []);
    const r = store.save(null, emptyLevel(5, 5));
    assert.equal(r.ok, true);
    assert.equal(r.stored, false);
    assert.equal(store.list().length, 1);
    assert.deepEqual(store.get(r.id), emptyLevel(5, 5));
    store.remove(r.id);
    assert.deepEqual(store.list(), []);
  }
});

test('title menu has the Level editor row', () => {
  const row = TITLE_ROWS.find((r) => r.id === 'editor');
  assert.ok(row);
  assert.equal(row.label, 'Level editor');
  const went = [];
  row.go({ router: { go: (name) => went.push(name) } }, {});
  assert.deepEqual(went, ['editor']);
});

test('editor: a level lends one fold verb (D6, VL1); changing it clears the proof', () => {
  const lv = { ...emptyLevel(5, 5), line: ['u'] };
  const tuck = setVerb(lv, 'tuck');
  assert.equal(tuck.verb, 'tuck');
  assert.equal(tuck.line, null);
  assert.equal(setVerb(tuck, 'tuck'), tuck, 'the same verb changes nothing');
  assert.equal(setVerb(tuck, 'scissors').verb, null, 'anything else is none');
  assert.equal(setVerb(lv, null), lv);
  assert.equal(levelSetup(tuck).rules.verb, 'tuck');
});
