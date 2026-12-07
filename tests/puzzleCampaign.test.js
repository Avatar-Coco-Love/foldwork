import assert from 'node:assert/strict';
import { test } from './harness.js';
import { CAMPAIGN } from '../src/core/puzzleCampaign.js';
import { CHAPTER_NAMES, CHAPTER_SIZE } from '../src/core/puzzles.js';
import { decodeLevel, checkLine, levelSetup } from '../src/core/level.js';
import { levelStatus, PROVE_CAPS, proveLevel } from '../src/core/prove.js';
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
  assert.equal(CAMPAIGN.length, 36);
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

test('campaign: chapter 5 is full, every level card or foil, with a scored diagonal', () => {
  const ch5 = CAMPAIGN.filter((e) => e.chapter === 5).map(read);
  assert.equal(ch5.length, 6);
  for (const level of ch5) assert.ok(['card', 'foil'].includes(level.material), level.title);
  assert.ok(ch5.some((level) => level.material === 'card') && ch5.some((level) => level.material === 'foil'));
  assert.ok(ch5.some((level) => level.scores.some((k) => /^[da]/.test(k))), 'a scored diagonal');
  for (const level of CAMPAIGN.filter((e) => e.chapter < 5).map(read)) assert.equal(level.material, 'paper', level.title);
});

// Each material level is there for its material: the same board as paper
// either can't be won or wins by a line the material refuses (an unscored
// crease on card, a lift on foil).
for (const entry of CAMPAIGN.filter((e) => e.chapter === 5)) {
  test(`campaign ${entry.id}: the material changes the solution`, () => {
    const level = read(entry);
    const paper = proveLevel({ ...level, material: 'paper', scores: [], line: null });
    if (paper.status !== 'won') return;
    assert.equal(checkLine({ ...level, line: paper.level.line }).won, false, `paper line ${paper.level.line.join(' ')}`);
  });
}

test('campaign: chapter 6 is full, two levels per fold verb (tuck, flip, pleat in order)', () => {
  const ch6 = CAMPAIGN.filter((e) => e.chapter === 6).map(read);
  assert.equal(ch6.length, 6);
  assert.deepEqual(ch6.map((level) => level.verb), ['tuck', 'tuck', 'flip', 'flip', 'pleat', 'pleat']);
  for (const level of CAMPAIGN.filter((e) => e.chapter < 6).map(read)) assert.equal(level.verb ?? null, null, level.title);
});

// Each verb level is there for its verb (roadmap VL2): its stored line
// wins with the verb, and with the verb taken away the solver proves no
// win at all (unsolvable, not merely capped).
for (const entry of CAMPAIGN.filter((e) => e.chapter === 6)) {
  test(`campaign ${entry.id}: no win without its ${read(entry).verb}`, () => {
    const level = read(entry);
    assert.ok(checkLine(level).won, 'its line wins with the verb');
    const { verb, ...plain } = level;
    assert.ok(verb);
    assert.equal(proveLevel({ ...plain, line: null }).status, 'unsolvable');
  });
}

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
