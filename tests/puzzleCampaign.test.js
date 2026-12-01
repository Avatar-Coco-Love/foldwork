import assert from 'node:assert/strict';
import { test } from './harness.js';
import { CAMPAIGN } from '../src/core/puzzleCampaign.js';
import { CHAPTER_NAMES, CHAPTER_SIZE } from '../src/core/puzzles.js';
import { decodeLevel, checkLine, levelSetup } from '../src/core/level.js';
import { levelStatus, PROVE_CAPS } from '../src/core/prove.js';
import { createFloorState, act } from '../src/core/turn.js';
import { findCreature } from '../src/core/board.js';
import { cannotWin } from '../src/core/floors.js';

const read = (entry) => {
  const r = decodeLevel(entry.code);
  assert.ok(r.ok, `${entry.id}: ${r.reason}`);
  return r.level;
};
const enemies = (level) => level.cells.filter((c) => c.creature && c.creature !== 'player').length;

test('campaign: 6 per chapter (the newest may still be filling), in order, unique ids and titles', () => {
  assert.equal(CAMPAIGN.length, 24);
  assert.equal(new Set(CAMPAIGN.map((e) => e.id)).size, CAMPAIGN.length);
  const chapters = [...new Set(CAMPAIGN.map((e) => e.chapter))];
  assert.deepEqual(chapters, chapters.map((_, i) => i + 1), 'chapters 1, 2, ... in order');
  for (const chapter of chapters.slice(0, -1)) assert.equal(CAMPAIGN.filter((e) => e.chapter === chapter).length, CHAPTER_SIZE, `chapter ${chapter}`);
  const last = CAMPAIGN.filter((e) => e.chapter === chapters[chapters.length - 1]).length;
  assert.ok(last >= 1 && last <= CHAPTER_SIZE);
  for (const chapter of chapters) assert.ok(CHAPTER_NAMES[chapter], `chapter ${chapter} has a name`);
  const titles = CAMPAIGN.map((e) => read(e).title);
  assert.ok(titles.every((t) => t.length > 0));
  assert.equal(new Set(titles).size, titles.length);
});

test('campaign: chapter 1 has no enemies, every chapter 2 level has one', () => {
  for (const entry of CAMPAIGN) {
    const n = enemies(read(entry));
    if (entry.chapter === 1) assert.equal(n, 0, entry.id);
    else if (entry.chapter === 2) assert.ok(n > 0, entry.id);
  }
});

test('campaign: every chapter 3 level has ink or a tack, and the chapter has both', () => {
  const tiles = (entry) => new Set(read(entry).cells.map((c) => c.tile));
  const ch3 = CAMPAIGN.filter((e) => e.chapter === 3);
  for (const entry of ch3) assert.ok(tiles(entry).has('ink') || tiles(entry).has('tack'), entry.id);
  assert.ok(ch3.some((e) => tiles(e).has('ink') && tiles(e).has('tack')), 'a level with both');
});

test('campaign: every chapter 4 level has a Paper Moth', () => {
  for (const entry of CAMPAIGN.filter((e) => e.chapter === 4)) assert.ok(read(entry).cells.some((c) => c.creature === 'moth'), entry.id);
});

test('campaign: chapter 4 is full, with ink, a tack and a key among its levels', () => {
  const ch4 = CAMPAIGN.filter((e) => e.chapter === 4).map(read);
  assert.equal(ch4.length, 6);
  const cells = ch4.flatMap((level) => level.cells);
  assert.ok(cells.some((c) => c.tile === 'ink'), 'ink');
  assert.ok(cells.some((c) => c.tile === 'tack'), 'a tack');
  assert.ok(cells.some((c) => c.key), 'a key');
});

for (const entry of CAMPAIGN) {
  test(`campaign ${entry.id}: its line wins, ready to play, base HP and no spirit`, () => {
    const level = read(entry);
    assert.equal(level.spirit, null);
    const check = checkLine(level);
    assert.ok(check.won, `${entry.id}: refused ${JSON.stringify(check.refused)}`);
    assert.ok(check.par.folds >= 1);
    assert.equal(levelStatus(level).status, 'ready');
  });
}

// Fair openings (as tests/floors.test.js FAIR_OPENINGS): nothing hits the
// player in the first FAIR_TURNS turns, whatever they do with moves and
// waits (stepping into a void or onto ink, the player's own doing, aside).
const FAIR_TURNS = 3;
const PLAIN = [{ type: 'move', dir: 'up' }, { type: 'move', dir: 'down' }, { type: 'move', dir: 'left' }, { type: 'move', dir: 'right' }, { type: 'wait' }];
const playerOf = (state) => {
  const found = findCreature(state.board, 'player');
  return found ? found.creature : null;
};

function openingHits(start, turns) {
  const hp = playerOf(start).hp;
  const hits = [];
  const walk = (s, depth) => {
    if (depth === turns) return;
    for (const a of PLAIN) {
      const r = act(s, a);
      if (!r.ok || !playerOf(r.state)) continue;
      if (r.events.some((e) => e.type === 'ink')) continue; // stepped onto ink
      if (playerOf(r.state).hp < hp) hits.push(depth + 1);
      else if (r.state.status === 'playing') walk(r.state, depth + 1);
    }
  };
  walk(start, 0);
  return hits;
}

for (const entry of CAMPAIGN.filter((e) => e.chapter > 1)) {
  test(`campaign ${entry.id}: a fair opening (no hit in the first ${FAIR_TURNS} turns)`, () => {
    assert.deepEqual(openingHits(createFloorState(levelSetup(read(entry))), FAIR_TURNS), []);
  });
}

// Every level needs a fold: with no charges it can't be won (floors.js
// cannotWin: the relaxed floors first, then the level itself).
for (const entry of CAMPAIGN) {
  test(`campaign ${entry.id}: can't be won without folding`, () => {
    const setup = levelSetup(read(entry));
    assert.equal(cannotWin({ ...setup, charges: 0 }, { ...PROVE_CAPS, noFolds: true }), true);
  });
}
