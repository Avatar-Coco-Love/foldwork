// B1: the Grand Mantis's rules (docs/08-roadmap.md "Act 3 boss (B0)",
// OPEN-QUESTIONS "Act 3 boss (B0)" and "Grand Mantis (B1)"): a wake, then
// mark and cut the line between you and it; cuts are scores; only a fold
// along its own cut that lands on it hurts it; slice, pin, parry, cap,
// smooth, quick and the fresh sheet.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { findCreature, topLayer } from '../src/core/board.js';
import { CREATURE_DEFS, createCreature } from '../src/core/creatures.js';
import { createFloorState, act, playerOf, foldCheck, liveScores, coverEffect } from '../src/core/turn.js';
import { parseMap } from '../src/core/maps.js';
import { materialRules } from '../src/core/materials.js';
import {
  mantisLine, slashCells, threatens, cutsOf, boardCuts, bossMarks, isCutter, phaseOf,
} from '../src/core/boss.js';
import { stateKey, searchScores, candidateActions } from '../src/core/solver.js';
import { hintsFor, HINTS } from '../src/core/hints.js';

const WAIT = { type: 'wait' };
const move = (dir) => ({ type: 'move', dir });
const fold = (axis, index, side) => ({ type: 'fold', fold: { axis, index, side } });
const types = (r) => r.events.map((e) => e.type);
const ID = 'mantis-0';

const HALL = [
  '. . . . . . .',
  '. . . N . . .',
  '. . . . . . .',
  '. . . . . . .',
  '. . . . . . .',
  '. . . @ . . .',
  '. . . . . . .',
];

/** A card floor (scores: none of its own) with the Mantis; `opts` override createFloorState's. */
function arena(rows = HALL, opts = {}) {
  return createFloorState({ ...parseMap(rows), charges: 7, rules: materialRules('card', []), ...opts });
}

const mantis = (s) => findCreature(s.board, ID);
const step = (s, a) => {
  const r = act(s, a);
  assert.ok(r.ok, r.reason);
  return r;
};
/** Plays actions in order; returns the last result. */
function play(s, actions) {
  let r = { state: s, events: [] };
  for (const a of actions) r = step(r.state, a);
  return r;
}
/** A copy of `s` with the Mantis's fields set (hp, wake, cuts, mark...). */
function withMantis(s, fields) {
  const out = structuredClone(s);
  Object.assign(findCreature(out.board, ID).creature, fields);
  return out;
}

test('mantis: a boss that cuts; createCreature gives it its fields; it is never a level creature', () => {
  const def = CREATURE_DEFS.mantis;
  assert.deepEqual([def.hp, def.ai, def.fixed, def.boss.phases, def.boss.hit, def.boss.startle, def.boss.sheet], [6, 'mantis', true, 3, 2, false, true]);
  assert.deepEqual(def.boss.cut, { damage: 1, cap: 3, wake: 2, smooth: 2, quick: 3 });
  const c = createCreature('mantis');
  assert.deepEqual([c.mark, c.smooth, c.cuts, c.wake], [null, null, null, 2]);
  assert.ok(isCutter(c) && !isCutter(createCreature('crane')));
  assert.equal(createCreature('crane').cuts, undefined, 'the Crane has no cut fields');
});

test('mantisLine: the crease bordering your cell on its side, along the farther axis (ties: h)', () => {
  assert.equal(mantisLine({ col: 3, row: 1 }, { col: 3, row: 4 }), 'h4');
  assert.equal(mantisLine({ col: 3, row: 5 }, { col: 3, row: 2 }), 'h3');
  assert.equal(mantisLine({ col: 0, row: 3 }, { col: 4, row: 2 }), 'v4');
  assert.equal(mantisLine({ col: 6, row: 3 }, { col: 2, row: 2 }), 'v3');
  assert.equal(mantisLine({ col: 1, row: 1 }, { col: 3, row: 3 }), 'h3', 'a tie cuts across rows');
  assert.equal(mantisLine({ col: 1, row: 1 }, { col: 1, row: 1 }), null);
  const board = arena().board;
  assert.deepEqual(slashCells(board, 'h4').map((c) => c.row), [3, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4, 4]);
  assert.deepEqual(slashCells(board, 'v1').map((c) => c.col).sort(), [...Array(7).fill(0), ...Array(7).fill(1)]);
});

test('mantis: it rests for its wake, marks on enemy phase 3, cuts on 4; the cut hits anyone touching the line', () => {
  let s = arena();
  const r1 = step(s, WAIT);
  assert.equal(mantis(r1.state).creature.wake, 1);
  assert.ok(!types(r1).includes('mark'));
  s = step(r1.state, WAIT).state;
  assert.equal(mantis(s).creature.wake, 0);
  // Step up to row 4 and it marks the line in front of you: h4 (rows 3 and 4).
  const marked = step(s, move('up')).state;
  const m = mantis(marked).creature;
  assert.equal(m.mark, 'h4');
  assert.deepEqual(bossMarks(marked.board), [], 'no crease of the Crane\'s: its mark has no side');
  // Stand on the line: it cuts, and you take 1.
  const hit = step(marked, move('left'));
  assert.deepEqual(types(hit).filter((t) => t === 'cut' || t === 'damage'), ['cut', 'damage']);
  assert.equal(playerOf(hit.state).hp, 2);
  assert.equal(mantis(hit.state).creature.cuts, 'h4');
  assert.equal(mantis(hit.state).creature.mark, null);
  // Step one away and the slash misses.
  const dodge = step(marked, move('down'));
  assert.ok(types(dodge).includes('cut'));
  assert.equal(playerOf(dodge.state).hp, 3);
});

test('mantis: its slash is a hit, so Laminate\'s ward blocks it', () => {
  const s = play(arena(HALL, { rules: { ...materialRules('card', []), wards: 1 } }), [WAIT, WAIT, move('up')]).state;
  const r = step(s, WAIT);
  assert.ok(types(r).includes('block'));
  assert.equal(playerOf(r.state).hp, 3);
});

test('mantis: a cut is a live score on card (foldCheck, the solver\'s list), a mark on paper', () => {
  const s = play(arena(), [WAIT, WAIT, move('up'), move('down')]).state; // cut h4, you at row 5
  assert.deepEqual(cutsOf(mantis(s).creature), ['h4']);
  assert.deepEqual(liveScores(s), ['h4']);
  assert.ok(foldCheck(s, { axis: 'h', index: 4, side: 'after' }).ok);
  assert.equal(foldCheck(s, { axis: 'h', index: 5, side: 'after' }).reasons[0].code, 'not-scored');
  const before = arena();
  assert.deepEqual(liveScores(before), []);
  assert.equal(foldCheck(before, { axis: 'h', index: 4, side: 'after' }).reasons[0].code, 'not-scored');
  // The solver lists every straight line once (its list is built once per search).
  assert.equal(searchScores(before).length, 12);
  assert.equal(candidateActions(before.board, { scores: searchScores(before) }).filter((a) => a.type === 'fold').length, 24);
  // Paper: everything folds, so the cut changes nothing there.
  const paper = play(createFloorState({ ...parseMap(HALL), charges: 7 }), [WAIT, WAIT, move('up'), move('down')]).state;
  assert.equal(liveScores(paper), null);
  assert.equal(mantis(paper).creature.cuts, 'h4');
  assert.deepEqual(boardCuts(paper.board), [{ id: ID, key: 'h4', smooth: false }]);
  // The solver tells states apart by its cuts, mark, smooth tag and wake.
  assert.notEqual(stateKey(s), stateKey(play(arena(), [WAIT, WAIT, move('up'), move('up')]).state));
});

test('mantis: a fold along its cut that lands on it deals 2, tears the cut, lays a fresh sheet and it flees', () => {
  const s = play(arena(), [WAIT, WAIT, move('up'), move('down')]).state; // cut h4; you at (3,5)
  const m = mantis(s);
  assert.equal(coverEffect(s.board, { col: 3, row: 6 }, { col: m.col, row: m.row }, { axis: 'h', index: 4, side: 'after' }), 'cut');
  assert.ok(threatens(s.board, m, 'h4'));
  const r = step(s, fold('h', 4, 'after'));
  const t = types(r);
  assert.ok(['tear', 'damage', 'sheet', 'flee'].every((x) => t.includes(x)), t.join(' '));
  assert.ok(t.indexOf('sheet') < t.indexOf('flee'));
  const after = mantis(r.state);
  assert.equal(after.creature.hp, 4);
  assert.equal(phaseOf(after.creature), 2);
  assert.equal(after.creature.cuts, null, 'every cut heals with the sheet');
  assert.ok(r.state.board.cells.every((c) => c.layers.length === 1), 'the card lies flat again');
  assert.notDeepEqual([after.col, after.row], [3, 1], 'it flew off');
});

test('mantis: other folds landing on it slice through (it stands on top, mark kept); a rider landing pins it', () => {
  // Its mark is h4 (you at row 4); the floor's own score h2 folds row 0 onto it.
  const rows = HALL;
  const s = play(arena(rows, { rules: materialRules('card', ['h1']) }), [WAIT, WAIT, move('up')]).state;
  assert.equal(mantis(s).creature.mark, 'h4');
  const m = mantis(s);
  assert.equal(coverEffect(s.board, { col: 3, row: 0 }, { col: m.col, row: m.row }, { axis: 'h', index: 1, side: 'before' }), 'slice');
  const r = step(s, fold('h', 1, 'before'));
  const rise = r.events.find((e) => e.type === 'rise');
  assert.deepEqual([rise.id, rise.slice], [ID, true]);
  assert.ok(!types(r).includes('damage') || r.events.filter((e) => e.type === 'damage').every((e) => e.id !== ID));
  const after = mantis(r.state);
  assert.ok(after.top, 'on top of the landed stack');
  assert.equal(after.creature.hp, 6);
  assert.ok(types(r).includes('cut'), 'its mark held: it cut next beat');
  assert.deepEqual(hintsFor(['mantis-slice'], { type: 'events', events: r.events }, new Set()), ['mantis-slice']);
  // You ride a flap onto it: no room above, so it is pinned, mark cleared.
  const ride = play(arena([
    '. . . . . . .',
    '. . . N . . .',
    '. . . @ . . .',
    '. . . . . . .',
    '. . . . . . .',
    '. . . . . . .',
    '. . . . . . .',
  ], { rules: materialRules('card', ['h2']) }), [WAIT]).state;
  const pin = step(ride, fold('h', 2, 'after'));
  assert.ok(pin.events.some((e) => e.type === 'pin' && e.id === ID));
  const pinned = mantis(pin.state);
  assert.ok(!pinned.top);
  assert.equal(pinned.creature.mark, null);
});

test('mantis: a bump is parried: no damage, no flight, the action spent', () => {
  const s = arena([
    '. . . . . . .',
    '. . . N . . .',
    '. . . @ . . .',
    '. . . . . . .',
    '. . . . . . .',
    '. . . . . . .',
    '. . . . . . .',
  ]);
  const r = step(s, move('up'));
  assert.deepEqual(types(r).slice(0, 2), ['bump', 'parry']);
  assert.deepEqual([mantis(r.state).col, mantis(r.state).row, mantis(r.state).creature.hp], [3, 1, 6]);
  assert.equal(r.state.turn, 1);
});

test('mantis: at most 3 cuts: a fourth heals the oldest; a line cut again moves to newest', () => {
  // You at (3,5), off the lines it cuts here.
  const full = withMantis(arena(), { wake: 0, cuts: 'h6+h5+h4', mark: 'v1' });
  const r = step(full, WAIT);
  assert.ok(r.events.some((e) => e.type === 'smooth' && e.cap && e.line === 'h6'));
  assert.deepEqual(cutsOf(mantis(r.state).creature), ['h5', 'h4', 'v1']);
  const again = step(withMantis(arena(), { wake: 0, cuts: 'h6+h5+h4', mark: 'h6' }), WAIT);
  assert.ok(!types(again).includes('smooth'));
  assert.deepEqual(cutsOf(mantis(again.state).creature), ['h5', 'h4', 'h6'], 'h6 moved to newest, nothing healed');
});

test('mantis: hurt (phase 2), it tags a cut that threatens it and smooths it on the cut beat', () => {
  // In phase 2 with a cut along h4 that threatens it (row 6 folds onto row 1).
  const live = withMantis(arena(), { hp: 4, wake: 0, cuts: 'h4' });
  assert.ok(threatens(live.board, mantis(live), 'h4'));
  assert.ok(!threatens(live.board, mantis(live), 'h6'));
  const r = step(live, move('left')); // you at (2,5): it marks h5
  const mark = r.events.find((e) => e.type === 'mark');
  assert.deepEqual([mark.line, mark.smooth, mark.tagged], ['h5', 'h4', true]);
  assert.deepEqual(boardCuts(r.state.board), [{ id: ID, key: 'h4', smooth: true }]);
  assert.deepEqual(hintsFor(['mantis-smooth'], { type: 'events', events: r.events }, new Set()), ['mantis-smooth']);
  const cut = step(r.state, move('down'));
  const t = types(cut);
  assert.ok(t.includes('smooth') && t.indexOf('smooth') < t.indexOf('cut'), 'smoothed away first, then the new cut');
  assert.deepEqual(cutsOf(mantis(cut.state).creature), ['h5']);
  // Phase 1 never smooths.
  const calm = step(withMantis(arena(), { wake: 0, cuts: 'h4' }), move('left')).events.find((e) => e.type === 'mark');
  assert.equal(calm.smooth, null);
});

test('mantis: badly torn (phase 3), it cuts and marks the next line in the same beat', () => {
  const live = withMantis(arena(), { hp: 2, wake: 0 });
  const r1 = step(live, move('up')); // you at (3,4): it marks h4
  const m1 = r1.events.find((e) => e.type === 'mark');
  assert.deepEqual([m1.line, m1.quick], ['h4', true]);
  assert.deepEqual(hintsFor(['mantis-quick'], { type: 'events', events: r1.events }, new Set()), ['mantis-quick']);
  const r2 = step(r1.state, move('down')); // dodge: it cuts h4, then marks h5 at once
  const t = types(r2);
  assert.ok(t.indexOf('cut') < t.lastIndexOf('mark'));
  assert.equal(mantis(r2.state).creature.mark, 'h5');
  assert.equal(playerOf(r2.state).hp, 3);
});

test('mantis: the last hit wins the floor; the hints cover its events', () => {
  const live = withMantis(play(arena(), [WAIT, WAIT, move('up'), move('down')]).state, { hp: 2 });
  const r = step(live, fold('h', 4, 'after'));
  assert.equal(r.state.status, 'won');
  assert.deepEqual(r.state.outcome, { cause: 'boss' });
  assert.ok(types(r).includes('death') && !types(r).includes('sheet'));
  for (const id of ['mantis-telegraph', 'mantis-cut', 'mantis-slice', 'mantis-smooth', 'mantis-quick', 'mantis-sheet']) assert.ok(HINTS[id], id);
  const start = hintsFor(['mantis-telegraph'], { type: 'start' }, new Set());
  assert.deepEqual(start, ['mantis-telegraph']);
});

test('mantis: its cut reads its own top layer only: a pinned player is not hit', () => {
  const s = play(arena(), [WAIT, WAIT, move('up')]).state; // marks h4, you at (3,4)
  assert.equal(topLayer(s.board, 3, 4).creature.id, 'player');
  // Pin yourself under paper: fold h5 from below would need a score; on paper it folds.
  const paper = play(createFloorState({ ...parseMap(HALL), charges: 7 }), [WAIT, WAIT, move('up')]).state;
  const r = step(paper, fold('h', 5, 'after')); // row 5 lands on row 4: you are covered
  assert.ok(r.events.some((e) => e.type === 'pin' && e.id === 'player'));
  assert.equal(playerOf(r.state).hp, 3, 'the slash passed over you');
});

test('mantis: the preview and status read its rules (hit cue, slice cue, slash forecast)', async () => {
  const { buildFoldPreview, bossForecast, buildSlashMarks, EFFECT } = await import('../src/render/preview.js');
  const cut = play(arena(), [WAIT, WAIT, move('up'), move('down')]).state; // cut h4, you at (3,5)
  const hit = { axis: 'h', index: 4, side: 'after' };
  const pv = buildFoldPreview(cut.board, hit);
  assert.equal(pv.effect[1 * 7 + 3], EFFECT.DROP, 'a fold along its cut shows the hit');
  assert.equal(bossForecast(cut, { type: 'fold', fold: hit }), 'tear');
  // Marked (you on the line): standing still is hit, stepping back is not.
  const marked = play(arena(), [WAIT, WAIT, move('up')]).state;
  assert.equal(bossForecast(marked, WAIT), 'slash');
  assert.equal(bossForecast(marked, move('down')), 'dodge');
  const slice = play(arena(HALL, { rules: materialRules('card', ['h1']) }), [WAIT, WAIT]).state;
  assert.equal(buildFoldPreview(slice.board, { axis: 'h', index: 1, side: 'before' }).effect[1 * 7 + 3], EFFECT.RISE);
  // The renderer's model: its marked line with its teeth, its cuts.
  const model = buildSlashMarks(marked.board);
  assert.equal(model.marks.length, 1);
  assert.equal(model.marks[0].key, 'h4');
  assert.equal(model.marks[0].teeth.length, 14);
  assert.ok(model.marks[0].hits, 'you stand on a slashed tile');
  const tooth = model.marks[0].teeth.find((t) => t.row === 3);
  assert.deepEqual([tooth.nx, tooth.ny], [0, 1], 'row 3 teeth point down at the line');
  assert.deepEqual(buildSlashMarks(cut.board).cuts.map((c) => [c.key, c.smooth]), [['h4', false]]);
});

test('mantis: its events have sounds and clips (the slash stroke; none with reduced motion)', async () => {
  const { soundForEvent, SOUNDS } = await import('../src/audio/sounds.js');
  const { buildClips } = await import('../src/render/playback.js');
  for (const ev of [{ type: 'mark', line: 'h4' }, { type: 'cut' }, { type: 'parry' }, { type: 'smooth' }, { type: 'tear' }]) {
    assert.ok(SOUNDS[soundForEvent(ev)], ev.type);
  }
  assert.equal(soundForEvent({ type: 'mark', line: 'h4' }), 'whet');
  assert.equal(soundForEvent({ type: 'mark', fold: {} }), 'telegraph', 'the Crane keeps its own');
  const s = play(arena(), [WAIT, WAIT, move('up')]).state;
  const r = act(s, move('down'), { snapshots: true });
  const clips = buildClips(s.board, r.events, { speed: 1, reducedMotion: false });
  assert.ok(clips.some((c) => c.actor && c.actor.kind === 'slash' && c.actor.line === 'h4'));
  assert.ok(!buildClips(s.board, r.events, { speed: 1, reducedMotion: true }).length);
});
