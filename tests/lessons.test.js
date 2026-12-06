// The Tutorial's lessons (D4, TU1): every part's board, demo line, goal and
// needs, the ghost's drag and key scripts, the generated how lines, and
// the saved progress. Fast: every board is tiny.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  LESSONS, LESSON_PLAN, LESSON_GOALS, lessonSetup, goalMet, stepAction, stepKind, howText, lessonById,
  lessonNumber, nextLesson, lessonFor, goalMissed,
} from '../src/core/lessons.js';
import { createFloorState, act, foldCheck, playerOf } from '../src/core/turn.js';
import { findCreature } from '../src/core/board.js';
import { bossIds } from '../src/core/boss.js';
import { parseMap } from '../src/core/maps.js';
import { TILE } from '../src/core/tiles.js';
import { solve } from '../src/core/solver.js';
import { PROVE_CAPS } from '../src/core/prove.js';
import { HINTS } from '../src/core/hints.js';
import {
  dragFor, keysFor, demoTiming, creaseFromDrag, defaultCrease, stepCrease, sameCrease,
} from '../src/ui/foldGesture.js';
import { loadLessons, saveLessons, markLessonDone, LESSONS_KEY } from '../src/ui/lessonStore.js';
import { tutorialNote, shouldOffer, lessonBack, playLesson } from '../src/ui/lessons.js';
import { createMeta } from '../src/core/meta.js';
import { TITLE_ROWS } from '../src/ui/screens.js';

const parts = () => LESSONS.flatMap((l) => l.parts.map((part, i) => ({ lesson: l, part, name: `${l.id} part ${i + 1}` })));
const startOf = (part) => createFloorState(lessonSetup(part));
const SOURCES = ['touch', 'pen', 'mouse', 'key'];

function memoryStorage() {
  const data = new Map();
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  };
}

/** Plays a part's demo; calls `onStep(step, before, result)` for each step. */
function playDemo(part, onStep = () => {}) {
  const start = startOf(part);
  let state = start;
  let met = [];
  for (const step of part.steps) {
    const action = stepAction(step);
    if (!action || step.preview) {
      onStep(step, state, null);
      continue;
    }
    const result = act(state, action);
    onStep(step, state, result);
    if (result.ok) {
      state = result.state;
      met.push(goalMet(part, state, result.events, start));
    }
  }
  return { start, state, met };
}

test('lessons: all eleven are built, in plan order, ids unique, hints real', () => {
  assert.deepEqual(LESSONS.map((l) => l.id), ['walk', 'fold', 'lift', 'keys', 'mites', 'drop', 'ink', 'materials', 'crane', 'mantis', 'verbs']);
  assert.equal(LESSON_PLAN.length, 11);
  assert.equal(new Set(LESSON_PLAN.map((l) => l.id)).size, 11);
  LESSONS.forEach((l, i) => {
    assert.equal(LESSON_PLAN[i].id, l.id, 'built lessons are the plan\'s');
    assert.equal(LESSON_PLAN[i].title, l.title);
    assert.equal(lessonById(l.id), l);
    assert.equal(lessonNumber(l.id), i + 1);
    for (const id of l.hints) assert.ok(HINTS[id], `${l.id}: hint ${id}`);
  });
  assert.equal(nextLesson('walk').id, 'fold');
  assert.equal(nextLesson('lift').id, 'keys');
  assert.equal(nextLesson('drop').id, 'ink');
  assert.equal(nextLesson('mantis').id, 'verbs');
  assert.equal(nextLesson('verbs'), null);
  // D4's mapping (docs/08-roadmap.md "How it fits with what's there").
  for (const id of ['fold-drag', 'fold-bridge', 'undo']) assert.equal(lessonFor(id).id, 'fold', id);
  assert.equal(lessonFor('lift-flap').id, 'lift');
  for (const id of ['key-lock', 'plate-gate', 'thick-stack']) assert.equal(lessonFor(id).id, 'keys', id);
  for (const id of ['mite-bump', 'pin', 'pinned-self', 'fold-enemies']) assert.equal(lessonFor(id).id, 'mites', id);
  assert.equal(lessonFor('brute-heavy').id, 'drop');
  for (const id of ['ink', 'tack']) assert.equal(lessonFor(id).id, 'ink', id);
  for (const id of ['foil', 'card']) assert.equal(lessonFor(id).id, 'materials', id);
  for (const id of ['verb-tuck', 'verb-flip', 'verb-pleat']) assert.equal(lessonFor(id).id, 'verbs', id);
  for (const id of Object.keys(HINTS)) {
    if (id.startsWith('crane-')) assert.equal(lessonFor(id)?.id, 'crane', id);
    if (id.startsWith('mantis-')) assert.equal(lessonFor(id)?.id, 'mantis', id);
  }
  // Hints with no lesson get no Show me link.
  for (const id of ['strand', 'key-fold', 'wasp-sting', 'creaseling-slide', 'lockjaw-guard', 'bloom-spawn', 'moth-fly']) {
    assert.equal(lessonFor(id), null, id);
  }
  // The done panel suggests the Puzzles after lessons 3 and 6, a run after the last.
  assert.deepEqual(LESSONS.filter((l) => l.after === 'puzzles').map((l) => l.id), ['lift', 'drop']);
  assert.deepEqual(LESSONS.filter((l) => l.after === 'run').map((l) => l.id), ['verbs']);
  // Each hint belongs to one lesson only.
  const all = LESSONS.flatMap((l) => l.hints);
  assert.equal(new Set(all).size, all.length);
});

test('lessons: each part is a board with a player and an exit, a known goal and a try prompt', () => {
  for (const { part, name } of parts()) {
    const s = startOf(part);
    assert.ok(playerOf(s), `${name}: player`);
    const exit = s.board.cells.some((c) => c.layers.some((l) => l.tile === TILE.EXIT));
    const boss = bossIds(s.board).length > 0;
    assert.ok(exit || boss, `${name}: exit or boss`);
    // A boss part's goal is about the boss; an exit part's about the stairs.
    assert.equal(boss, part.goal === 'dodge' || part.goal === 'hit', `${name}: goal fits the board`);
    assert.ok(LESSON_GOALS[part.goal], `${name}: goal ${part.goal}`);
    assert.equal(s.charges, part.charges);
    assert.ok(typeof part.try === 'string' && part.try.length > 5, `${name}: try`);
    assert.ok(part.steps[0].say, `${name}: the first step has a caption`);
  }
});

test('lessons: every demo line is accepted step by step and meets its goal at the last step, not before', () => {
  for (const { part, name } of parts()) {
    let held = null;
    const { met } = playDemo(part, (step, before, result) => {
      if (step.preview) {
        const action = stepAction(step);
        assert.equal(action.type, 'fold', `${name}: a preview is a fold`);
        assert.ok(foldCheck(before, action.fold).ok, `${name}: preview ${step.code} is a valid fold`);
        held = step;
        return;
      }
      if (step.cancel) {
        assert.ok(held, `${name}: a cancel follows a preview`);
        held = null;
        return;
      }
      if (!result) return;
      if (step.refused) assert.equal(result.reason, step.refused, `${name}: ${step.code} refused`);
      else assert.ok(result.ok, `${name}: ${step.code} accepted (${result.reason})`);
    });
    assert.equal(held, null, `${name}: no preview left held`);
    assert.equal(met[met.length - 1], true, `${name}: goal met at the end`);
    assert.ok(met.slice(0, -1).every((m) => !m), `${name}: goal not met before the end`);
  }
});

test('lessons: the solver finds a goal line from every start, within the proof caps', () => {
  for (const { part, name } of parts()) {
    const start = startOf(part);
    const goal = LESSON_GOALS[part.goal];
    const clean = part.goal === 'unhurt' || part.goal === 'dodge';
    const r = solve(start, { ...PROVE_CAPS, goal, noDamage: clean });
    assert.ok(r.solvable, `${name}: goal line`);
    let s = start;
    let events = [];
    for (const a of r.actions) {
      const res = act(s, a);
      assert.ok(res.ok);
      s = res.state;
      events = res.events;
    }
    assert.ok(goalMet(part, s, events, start), `${name}: the line meets the goal`);
  }
});

test('lessons: each part\'s needs hold (fold: no line without folds; lift: none on foil rules; wait: bitten without it; tack: the demo misses without it)', () => {
  const needs = { fold: 0, lift: 0, wait: 0, tack: 0, verb: 0 };
  for (const { part, name } of parts()) {
    const start = startOf(part);
    const goal = LESSON_GOALS[part.goal];
    for (const need of part.needs) {
      if (need === 'fold') {
        assert.equal(solve(start, { ...PROVE_CAPS, goal, noFolds: true }).solvable, false, `${name}: needs a fold`);
      } else if (need === 'lift') {
        const r = solve({ ...start, rules: { ...start.rules, noLifts: true } }, { ...PROVE_CAPS, goal });
        assert.equal(r.solvable, false, `${name}: needs a lift`);
        assert.equal(r.capped, false);
      } else if (need === 'wait') {
        // The demo line with its waits taken out gets bitten.
        const codes = part.steps.filter((st) => st.code && !st.preview && stepAction(st).type !== 'wait');
        assert.ok(codes.length < part.steps.filter((st) => st.code).length, `${name}: the demo waits`);
        let s = start;
        let bitten = false;
        for (const st of codes) {
          const res = act(s, stepAction(st));
          if (!res.ok) break;
          s = res.state;
          if (res.events.some((e) => e.type === 'damage' && e.id === 'player')) bitten = true;
          if (s.status !== 'playing') break;
        }
        assert.ok(bitten, `${name}: without its wait the line gets bitten`);
        assert.equal(goalMet(part, s, [], start), false, `${name}: and misses the goal`);
      } else if (need === 'tack') {
        // The same board with its tacks as plain floor: the demo line misses.
        const plain = { ...start, board: structuredClone(start.board) };
        let tacks = 0;
        for (const c of plain.board.cells) {
          for (const l of c.layers) {
            if (l.tile === TILE.TACK) {
              l.tile = TILE.FLOOR;
              tacks += 1;
            }
          }
        }
        assert.ok(tacks > 0, `${name}: has a tack`);
        let s = plain;
        let met = false;
        for (const st of part.steps) {
          if (!st.code || st.preview) continue;
          const res = act(s, stepAction(st));
          if (!res.ok) break;
          s = res.state;
          if (goalMet(part, s, res.events, plain)) met = true;
        }
        assert.equal(met, false, `${name}: without the tack the demo misses`);
      } else if (need === 'verb') {
        // V3: the same board without the part's verb has no goal line.
        assert.ok(part.verb && start.rules.verb === part.verb, `${name}: lends a verb`);
        const plain = createFloorState({ ...lessonSetup(part), rules: { ...lessonSetup(part).rules, verb: null } });
        const r = solve(plain, { ...PROVE_CAPS, goal });
        assert.equal(r.solvable, false, `${name}: needs its verb`);
        assert.equal(r.capped, false);
      } else assert.fail(`${name}: unknown need ${need}`);
      needs[need] += 1;
    }
  }
  // D4: parts 2, 3, 4b, 5b, 6, 7, 8, 9b and 10 need a fold, 3 a lift, 5a a
  // wait, 7b a tack; walking and the Crane's dodge need none.
  assert.deepEqual(lessonById('walk').parts[0].needs, []);
  // V3: each part of 11 needs a fold and its verb.
  assert.deepEqual(needs, { fold: 14, lift: 1, wait: 1, tack: 1, verb: 3 });
  assert.deepEqual(lessonById('verbs').parts.map((p) => p.verb), ['tuck', 'flip', 'pleat']);
  assert.deepEqual(lessonById('mites').parts[0].needs, ['wait']);
  assert.deepEqual(lessonById('ink').parts[1].needs, ['fold', 'tack']);
  assert.deepEqual(lessonById('crane').parts[0].needs, []);
});

test('lessons: the Crane\'s dodge is only fair if waiting in place gets swatted; foil refuses the demo\'s lift', () => {
  const dodge = lessonById('crane').parts[0];
  const start = startOf(dodge);
  let s = start;
  let swatted = false;
  for (let i = 0; i < 2; i++) {
    const res = act(s, { type: 'wait' });
    assert.ok(res.ok);
    s = res.state;
    if (res.events.some((e) => e.type === 'damage' && e.id === 'player')) swatted = true;
    assert.equal(goalMet(dodge, s, res.events, start), false, 'waiting is no dodge');
  }
  assert.ok(swatted, 'w w gets swatted');
  // 8a's lift is refused on foil, and only there: the same line on paper takes it.
  const foil = lessonById('materials').parts[0];
  const refused = foil.steps.filter((st) => st.refused);
  assert.deepEqual(refused.map((st) => st.refused), ['no-lift']);
  const paper = createFloorState({ ...lessonSetup(foil), rules: undefined, charges: 2 });
  const first = act(paper, stepAction(foil.steps.find((st) => st.code)));
  assert.ok(act(first.state, stepAction(refused[0])).ok, 'paper lifts it back');
  // 8b's card has one score; 10's none until the Mantis cuts.
  assert.deepEqual(startOf(lessonById('materials').parts[1]).rules.scores, ['h3']);
  assert.deepEqual(startOf(lessonById('mantis').parts[0]).rules.scores, []);
});

test('lessons: dragFor and keysFor round-trip every demo fold', () => {
  for (const { part, name } of parts()) {
    playDemo(part, (step, before) => {
      const action = stepAction(step);
      if (!action || action.type !== 'fold') return;
      const opts = { diagonal: !!before.rules.diagonal, scores: before.rules.scores || null };
      const board = before.board;
      const drag = dragFor(board, action.fold, { ...opts, lane: step.lane });
      assert.ok(drag, `${name}: a drag for ${step.code}`);
      const layout = { boardX: 0, boardY: 0, cellSize: 1, cols: board.w, rows: board.h };
      assert.ok(sameCrease(creaseFromDrag(layout, drag.from, drag.to, opts), action.fold), `${name}: drag gives ${step.code}`);
      for (const p of [drag.from, drag.to]) {
        assert.ok(p.x > 0 && p.y > 0 && p.x < board.w && p.y < board.h, `${name}: the drag stays on the board`);
      }
      if (step.lane != null) {
        const along = action.fold.axis === 'h' ? drag.from.x : drag.from.y;
        assert.equal(Math.floor(along), step.lane, `${name}: ${step.code} in lane ${step.lane}`);
      }
      const keys = keysFor(board, action.fold, opts);
      assert.ok(keys, `${name}: keys for ${step.code}`);
      assert.equal(keys[0], 'F');
      assert.equal(keys[keys.length - 1], 'Enter');
      let crease = defaultCrease(board, { scores: opts.scores });
      for (const k of keys.slice(1, -1)) crease = stepCrease(board, crease, k, opts);
      assert.ok(sameCrease(crease, action.fold), `${name}: keys give ${step.code}`);
    });
  }
  // The keys read well: repeats over changes ("↓ ↓", not "↑ ↓").
  const lift = lessonById('lift').parts[0];
  const board = parseMap(['. . . . .', '. . . . .', '. . . . .', '. . . . .']).board;
  assert.deepEqual(keysFor(board, { axis: 'h', index: 3, side: 'after' }), ['F', 'ArrowDown', 'ArrowDown', 'f', 'Enter']);
  assert.ok(lift);
});

test('lessons: howText covers every step for every input source; captions are short and plain', () => {
  const COLOURS = /\b(red|green|blue|yellow|orange|purple)\b/i;
  for (const { part, name } of parts()) {
    const texts = [part.try];
    for (const step of part.steps) {
      if (step.say) texts.push(step.say);
      const kind = stepKind(step);
      for (const src of SOURCES) {
        const line = howText(kind, src, { keys: ['F', 'ArrowUp', 'f', 'Enter'] });
        if (kind.type === 'none') assert.equal(line, null);
        else {
          assert.ok(line && line.length > 5, `${name}: how line for ${step.code || 'cancel'} by ${src}`);
          texts.push(line);
        }
      }
    }
    for (const t of texts) {
      assert.ok(t.length <= 140, `${name}: "${t}" is at most 140 characters`);
      assert.doesNotMatch(t, COLOURS, `${name}: "${t}" names no colour`);
      assert.doesNotMatch(t, /[<>]/, `${name}: plain text`);
    }
  }
  assert.equal(howText({ type: 'move', dir: 'left' }, 'mouse'), 'Click the tile to your left.');
  assert.equal(howText({ type: 'move', dir: 'up' }, 'touch'), 'Tap the tile above you.');
  assert.equal(howText({ type: 'undo' }, 'key'), 'Press U to undo.');
  assert.equal(howText({ type: 'wait' }, 'key'), 'Press Space to wait.');
  assert.equal(howText({ type: 'wait' }, 'touch'), 'Tap Wait.');
  assert.equal(howText({ type: 'wait' }, 'mouse'), 'Click Wait.');
  assert.equal(howText({ type: 'cancel' }, 'key'), 'Press Esc to cancel.');
  assert.equal(howText({ type: 'fold' }, 'key', { keys: ['F', 'ArrowUp', 'ArrowUp', 'f', 'Enter'] }), 'Press F, then ↑ ↑ to move the line, F to flip the side, Enter to fold.');
  assert.equal(howText({ type: 'fold' }, 'key', { keys: ['F', 'Enter'] }), 'Press F, then Enter to fold.');
  assert.equal(howText({ type: 'none' }, 'key'), null);
  // A verb fold (V3): its button, or V, first.
  const tuck = { type: 'fold', fold: { axis: 'v', index: 3, side: 'after', verb: 'tuck' } };
  assert.equal(howText(tuck, 'key', { keys: ['v', 'F', 'ArrowRight', 'Enter'] }), 'Press V for Tuck, then F, then → to move the line, Enter to fold.');
  assert.equal(howText(tuck, 'touch'), 'Tap Tuck, then drag the side that folds over to where it lands, then let go.');
  assert.equal(howText({ ...tuck, type: 'preview' }, 'mouse'), 'Click Tuck, then drag across the board and hold: nothing folds until you let go.');
});

test('lessons: goals read the state (exit, unhurt, dodge, hit)', () => {
  const s = createFloorState(parseMap(['. E .', '. @ .']));
  const won = act(s, { type: 'move', dir: 'up' });
  assert.equal(LESSON_GOALS.exit(won.state, won.events, s), true);
  assert.equal(LESSON_GOALS.exit(s, [], s), false);
  assert.equal(LESSON_GOALS.unhurt(won.state, won.events, s), true);
  // A hurt win isn't unhurt.
  const hurt = { ...won.state, board: structuredClone(won.state.board) };
  findCreature(hurt.board, 'player').creature.hp -= 1;
  assert.equal(LESSON_GOALS.unhurt(hurt, [], s), false);
  assert.equal(LESSON_GOALS.dodge(s, [{ type: 'fold', fold: {}, by: 'crane-0' }], s), true);
  assert.equal(LESSON_GOALS.dodge(s, [{ type: 'fold', fold: {} }], s), false, 'the player\'s own fold is no dodge');
  const boss = createFloorState(parseMap(['. G . . .', '. . . . .', '. . . . .', '. . . . .', '. . @ . .']));
  assert.equal(LESSON_GOALS.hit(boss, [], boss), false);
  const hit = { ...boss, board: structuredClone(boss.board) };
  findCreature(hit.board, 'crane-0').creature.hp -= 1;
  assert.equal(LESSON_GOALS.hit(hit, [], boss), true);
  assert.equal(goalMet({ goal: 'nope' }, s, [], s), false);
});

test('goalMissed: a lost or ended try, or any HP lost on an unhurt part; never a met goal', () => {
  const mites = lessonById('mites').parts[0];
  const start = startOf(mites);
  // Walking straight up gets bitten: missed at once, while still playing.
  let s = start;
  let missedAt = -1;
  for (let i = 0; i < 6 && missedAt < 0; i++) {
    const res = act(s, { type: 'move', dir: 'up' });
    s = res.state;
    if (goalMissed(mites, s, res.events, start)) missedAt = i;
  }
  assert.ok(missedAt >= 0, 'bitten: missed');
  assert.equal(s.status, 'playing');
  assert.equal(goalMissed(mites, start, [], start), false, 'nothing missed at the start');
  // The demo line never misses, and ends met.
  playDemo(mites, (step, before, result) => {
    if (result && result.ok) assert.equal(goalMissed(mites, result.state, result.events, start), false);
  });
  // An exit part only misses once the floor ends without a win.
  const walk = lessonById('walk').parts[0];
  const w = startOf(walk);
  assert.equal(goalMissed(walk, { ...w, status: 'lost' }, [], w), true);
  const hurt = { ...w, board: structuredClone(w.board) };
  findCreature(hurt.board, 'player').creature.hp -= 1;
  assert.equal(goalMissed(walk, hurt, [], w), false, 'HP lost on an exit part is fine');
});

test('solve goal: a custom goal ends the search; a floor ended without it is a dead end', () => {
  const s = createFloorState(parseMap(['E . .', '. . .', '. . @']));
  const r = solve(s, { goal: (state) => playerOf(state) && findCreature(state.board, 'player').col === 0 && state.status === 'playing' });
  assert.ok(r.solvable);
  assert.equal(r.turns, 2);
  // Without a goal: still the shortest win.
  assert.equal(solve(s).turns, 4);
  // A goal the exit can't meet: nothing found, the won states not searched past.
  assert.equal(solve(s, { goal: () => false, maxTurns: 6 }).solvable, false);
});

test('parseMap on: the tile under a creature, the player or a key', () => {
  const { board, enemies, player } = parseMap(['. m .', '. @ k'], { on: ['_ h _', '_ i 1'] });
  assert.equal(board.cells[1].layers[0].tile, TILE.TACK);
  assert.deepEqual(enemies, [{ kind: 'mite', col: 1, row: 0 }]);
  assert.equal(board.cells[4].layers[0].tile, TILE.INK);
  assert.deepEqual(player, { col: 1, row: 1 });
  assert.equal(board.cells[5].layers[0].tile, TILE.PLATE);
  assert.equal(board.cells[5].layers[0].link, 1);
  assert.equal(board.cells[5].layers[0].item, 'key');
  assert.equal(board.cells[0].layers[0].tile, TILE.FLOOR, '_ keeps the cell');
  assert.throws(() => parseMap(['. .'], { on: ['_'] }), /size/);
});

test('demoTiming: drag 900, tap 350, key 300, beat 700 at Normal; scaled by speed; none in reduced motion', () => {
  assert.deepEqual(demoTiming({ speed: 1 }), { drag: 900, tap: 350, key: 300, beat: 700 });
  assert.deepEqual(demoTiming({ speed: 2 }), { drag: 450, tap: 175, key: 150, beat: 350 });
  assert.equal(demoTiming({ speed: 0.7 }).drag, 1286);
  assert.deepEqual(demoTiming({ speed: 1, reducedMotion: true }), { drag: 0, tap: 0, key: 0, beat: 0 });
});

test('lessonStore: round-trips, survives bad JSON and no storage; the title note counts', () => {
  const storage = memoryStorage();
  assert.deepEqual([...loadLessons(storage).done], []);
  assert.equal(markLessonDone('walk', storage), true);
  assert.equal(markLessonDone('walk', storage), false);
  markLessonDone('fold', storage);
  const store = loadLessons(storage);
  assert.deepEqual([...store.done].sort(), ['fold', 'walk']);
  assert.equal(store.offered, false);
  saveLessons({ done: store.done, offered: true }, storage);
  assert.equal(loadLessons(storage).offered, true);
  assert.deepEqual(JSON.parse(storage.getItem(LESSONS_KEY)).v, 1);
  storage.setItem(LESSONS_KEY, '{not json');
  assert.deepEqual([...loadLessons(storage).done], []);
  storage.setItem(LESSONS_KEY, JSON.stringify({ v: 9, done: ['walk'] }));
  assert.deepEqual([...loadLessons(storage).done], []);
  assert.deepEqual([...loadLessons(null).done], []);
  assert.equal(saveLessons({ done: new Set(), offered: false }, null), false);
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('full'); } };
  assert.deepEqual([...loadLessons(broken).done], []);
  assert.equal(markLessonDone('walk', broken), false);
  // Title note: nothing before any lesson, then a count, then all done.
  assert.equal(tutorialNote({ done: new Set() }), null);
  assert.equal(tutorialNote({ done: new Set(['walk', 'fold', 'gone']) }), '2 of 11 lessons done');
  assert.equal(tutorialNote({ done: new Set(LESSON_PLAN.map((l) => l.id)) }), 'All lessons done');
});

test('title row tutorial: after Puzzle of the Day, before Unlocks; opens the lessons list', () => {
  const ids = TITLE_ROWS.map((r) => r.id);
  assert.equal(ids.indexOf('tutorial'), ids.indexOf('potd') + 1);
  assert.equal(ids.indexOf('unlocks'), ids.indexOf('tutorial') + 1);
  const row = TITLE_ROWS.find((r) => r.id === 'tutorial');
  const went = [];
  row.go({ router: { go: (name, params) => went.push([name, params]) } });
  assert.deepEqual(went, [['lessons', undefined]]);
});

test('shouldOffer: only a new player, once; never over a link, a save or any play', () => {
  const meta = createMeta();
  const fresh = { done: new Set(), offered: false };
  assert.equal(shouldOffer(meta, null, fresh, { link: false, hintsSeen: 0 }), true);
  assert.equal(shouldOffer(meta, null, fresh), true, 'entry is optional');
  assert.equal(shouldOffer(meta, null, { ...fresh, offered: true }), false, 'answered once');
  assert.equal(shouldOffer(meta, null, { done: new Set(['walk']), offered: false }), false, 'a lesson passed');
  assert.equal(shouldOffer(meta, { run: {} }, fresh), false, 'a saved run');
  assert.equal(shouldOffer(meta, null, fresh, { link: true }), false, 'a challenge or level link');
  assert.equal(shouldOffer(meta, null, fresh, { hintsSeen: 2 }), false, 'hints seen: played before');
  assert.equal(shouldOffer({ ...meta, runs: 1 }, null, fresh), false, 'a run ended');
  assert.equal(shouldOffer({ ...meta, earned: 5 }, null, fresh), false, 'scraps earned');
  assert.equal(shouldOffer({ ...meta, stats: { ...meta.stats, runs: 2 } }, null, fresh), false, 'stats');
  assert.equal(shouldOffer({ ...meta, puzzles: { 'c1-1': { stars: 3 } } }, null, fresh), false, 'a puzzle won');
  assert.equal(shouldOffer(meta, null, null), false);
  assert.equal(shouldOffer(null, null, fresh), true, 'no meta yet');
});

test('lessonBack: Show me\'s return paths (run, puzzle / level / test play, How to Play)', () => {
  const went = [];
  const ctx = (saved) => ({ continueRun: () => saved, router: { go: (name, params) => went.push([name, params]) } });
  assert.equal(lessonBack(null), null);
  assert.equal(lessonBack({ to: 'nowhere' }), null);
  const run = lessonBack({ to: 'run' });
  assert.equal(run.label, 'Back to the run');
  run.go(ctx(true));
  assert.deepEqual(went, [], 'Continue Run took it');
  run.go(ctx(false));
  assert.deepEqual(went.pop(), ['title', undefined], 'no save left: the title');
  const params = { level: { code: 'x' }, puzzle: 'c1-2' };
  const puzzle = lessonBack({ to: 'floor', params, kind: 'puzzle' });
  assert.equal(puzzle.label, 'Back to the puzzle');
  puzzle.go(ctx(false));
  assert.deepEqual(went.pop(), ['floor', params]);
  assert.equal(lessonBack({ to: 'floor', params, kind: 'test' }).label, 'Back to test play');
  assert.equal(lessonBack({ to: 'floor', params, kind: 'level' }).label, 'Back to the level');
  assert.equal(lessonBack({ to: 'floor' }), null, 'no params, no way back');
  const howto = lessonBack({ to: 'howto' });
  assert.equal(howto.label, 'Back to How to Play');
  howto.go(ctx(false));
  assert.deepEqual(went.pop(), ['howto', undefined]);
  // playLesson carries the way back in the route params.
  playLesson(ctx(false), 'ink', 'hint', { to: 'run' });
  assert.deepEqual(went.pop(), ['floor', { lesson: 'ink', part: 1, from: 'hint', back: { to: 'run' } }]);
  playLesson(ctx(false), 'walk');
  assert.deepEqual(went.pop(), ['floor', { lesson: 'walk', part: 1, from: 'title' }]);
});

test('lesson titles stay short enough for a 360px phone HUD label (H4)', () => {
  // The phone status bar shows the title alone (hud shortLabel); the
  // longest, "Keys, plates and gates" (22), measured 198 of 233 px.
  for (const l of LESSON_PLAN) assert.ok(l.title.length <= 24, `${l.id}: "${l.title}" is too long for the phone HUD`);
  for (const l of LESSONS) assert.equal(l.title, LESSON_PLAN.find((p) => p.id === l.id).title);
});
