import assert from 'node:assert/strict';
import { test } from './harness.js';
import { emptyLevel, encodeLevel } from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import {
  STAR, puzzleKey, starCount, starsFor, starLines, starMarks, parsePuzzles, puzzleRecord, recordPuzzle,
  campaignLevels, isOpen, campaignProgress,
} from '../src/core/puzzles.js';
import { createMeta, parseMeta } from '../src/core/meta.js';

/** The key row folds onto the lock: needs its one fold (as prove.test.js). */
function courier(title = 'COURIER') {
  const level = emptyLevel(5, 5);
  const at = (col, row) => level.cells[row * 5 + col];
  for (const col of [0, 1, 3, 4]) at(col, 2).tile = 'wall';
  at(2, 2).tile = 'lock';
  at(2, 3).key = true;
  at(2, 4).creature = 'player';
  at(2, 0).tile = 'exit';
  level.charges = 1;
  level.title = title;
  return level;
}

const proven = (level) => {
  const result = proveLevel(level);
  assert.equal(result.status, 'won');
  return result.level;
};

test('puzzles: stars are goals against par', () => {
  const par = { folds: 2, turns: 9 };
  assert.equal(starsFor({ folds: 2, turns: 9 }, par), STAR.CLEAR | STAR.FOLDS | STAR.TURNS);
  assert.equal(starsFor({ folds: 3, turns: 8 }, par), STAR.CLEAR | STAR.TURNS);
  assert.equal(starsFor({ folds: 1, turns: 12 }, par), STAR.CLEAR | STAR.FOLDS);
  assert.equal(starsFor({ folds: 1, turns: 1 }, null), STAR.CLEAR, 'no par: only the clear star');
  assert.equal(starCount(7), 3);
  assert.equal(starCount(STAR.CLEAR | STAR.TURNS), 2);
  assert.equal(starMarks(2), '★★☆');
  const lines = starLines({ folds: 3, turns: 9 }, par);
  assert.deepEqual(lines.map((l) => l.met), [true, false, true]);
  assert.equal(lines[1].text, '3 folds (par 2)');
  assert.equal(lines[2].text, '9 turns (par 9)');
});

test('puzzles: a level keeps its key through its proof and LOGIC_VERSION', () => {
  const level = courier();
  const key = puzzleKey(level);
  assert.match(key, /^p[0-9a-f]{8}$/);
  const p = proven(level);
  assert.equal(puzzleKey(p), key);
  assert.equal(puzzleKey({ ...p, logic: 1 }), key);
  assert.notEqual(puzzleKey(courier('OTHER')), key, 'a different level, a different key');
  const noPlayer = emptyLevel();
  noPlayer.cells.forEach((c) => { c.creature = null; });
  assert.equal(puzzleKey(noPlayer), null, 'no player: no code, no key');
});

test('puzzles: records keep every star earned and the best folds and turns', () => {
  const level = courier();
  const par = { folds: 1, turns: 6 };
  let meta = createMeta();
  assert.deepEqual(meta.puzzles, {});
  let r = recordPuzzle(meta, level, { folds: 2, turns: 6 }, par);
  assert.equal(r.stars, STAR.CLEAR | STAR.TURNS);
  assert.equal(r.gained, 2);
  meta = r.meta;
  r = recordPuzzle(meta, level, { folds: 1, turns: 9 }, par);
  assert.equal(r.stars, STAR.CLEAR | STAR.FOLDS);
  assert.equal(r.gained, 1);
  meta = r.meta;
  assert.deepEqual(puzzleRecord(meta, puzzleKey(level)), { stars: 7, folds: 1, turns: 6 });
  r = recordPuzzle(meta, level, { folds: 3, turns: 20 }, par);
  assert.equal(r.gained, 0);
  assert.deepEqual(puzzleRecord(r.meta, puzzleKey(level)), { stars: 7, folds: 1, turns: 6 });
  // Saved and read back.
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(r.meta))).puzzles, r.meta.puzzles);
});

test('puzzles: broken records are dropped on read', () => {
  assert.deepEqual(parsePuzzles(null), {});
  assert.deepEqual(parsePuzzles([1]), {});
  assert.deepEqual(parsePuzzles({
    pdeadbeef: { stars: 5, folds: 2, turns: -1 },
    p00000000: { stars: 0 },
    nothex: { stars: 1 },
    pcafef00d: { stars: 9, folds: 'x' },
  }), {
    pdeadbeef: { stars: 5, folds: 2, turns: null },
    pcafef00d: { stars: 1, folds: null, turns: null },
  });
  assert.deepEqual(parseMeta({ v: 1 }).puzzles, {}, 'an older meta has none');
});

test('puzzles: each campaign level opens the next once cleared', () => {
  const codes = ['A', 'B', 'C'].map((t) => encodeLevel(proven(courier(t))));
  const levels = campaignLevels([
    { id: 'a', chapter: 1, code: codes[0] },
    { id: 'b', chapter: 1, code: codes[1] },
    { id: 'c', chapter: 2, code: codes[2] },
  ]);
  assert.deepEqual(levels.map((lv) => lv.number), ['1-1', '1-2', '2-1']);
  assert.ok(levels.every((lv) => lv.par.folds === 1));
  let meta = createMeta();
  assert.deepEqual(levels.map((_, i) => isOpen(meta, levels, i)), [true, false, false]);
  assert.equal(campaignProgress(meta, levels).next.id, 'a');
  meta = recordPuzzle(meta, levels[0].level, levels[0].par, levels[0].par).meta;
  assert.deepEqual(levels.map((_, i) => isOpen(meta, levels, i)), [true, true, false]);
  assert.deepEqual(campaignProgress(meta, levels), {
    stars: 3, max: 9, cleared: 1, total: 3, next: levels[1],
  });
  assert.throws(() => campaignLevels([{ id: 'x', chapter: 1, code: 'FL-0000' }]), /doesn't read/);
  // A level already cleared stays open when the one before it is new (2.3
  // replaced 2-3): clearing 'c' with 'b' still locked keeps 'c' open.
  meta = recordPuzzle(meta, levels[2].level, levels[2].par, levels[2].par).meta;
  assert.deepEqual(levels.map((_, i) => isOpen(meta, levels, i)), [true, true, true]);
  assert.equal(campaignProgress(meta, levels).next.id, 'b');
});
