// X1: materials (Paper, Foil, Card), core/materials.js and their level codes.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  MATERIAL_DEFS, materialRules, scoreKey, allScores, sortScores, scoreFits,
} from '../src/core/materials.js';
import {
  emptyLevel, lintLevel, levelSetup, encodeLevel, decodeLevel, LEVEL_MATERIALS, LEVEL_CODE_VERSION, levelScores,
} from '../src/core/level.js';
import { createFloorState, act, foldCheck, DEFAULT_RULES } from '../src/core/turn.js';
import { solve, candidateActions } from '../src/core/solver.js';
import { findLine } from '../src/core/hintLine.js';
import { proveLevel } from '../src/core/prove.js';
import { CAMPAIGN } from '../src/core/puzzleCampaign.js';

const fold = (axis, index, side = 'before') => ({ type: 'fold', fold: { axis, index, side } });

// A 5x5 level: exit top-centre, a void row in the middle the player must
// fold paper over, player bottom-centre.
function gapLevel(material = 'paper', scores = []) {
  const lv = emptyLevel(5, 5);
  for (let col = 0; col < 5; col++) lv.cells[2 * 5 + col].tile = 'void';
  return { ...lv, material, scores };
}

test('materials: every level material has a def, paper is the default and changes no rule', () => {
  for (const id of LEVEL_MATERIALS) assert.ok(MATERIAL_DEFS[id], id);
  assert.deepEqual(materialRules('paper'), {});
  assert.deepEqual(materialRules(undefined), {});
  assert.deepEqual(materialRules('foil'), { noLifts: true });
  assert.deepEqual(materialRules('card', ['v2']), { scores: ['v2'] });
  assert.equal(DEFAULT_RULES.scores, null);
});

test('materials: score keys name lines, sorted in AXES order', () => {
  assert.equal(scoreKey({ axis: 'd', index: 5, side: 'after' }), 'd5');
  assert.equal(allScores(4, 4).length, 3 + 3 + 5 + 5);
  assert.deepEqual(sortScores(['h1', 'v3', 'h1', 'a2'], 4, 4), ['v3', 'h1', 'a2']);
  assert.ok(scoreFits('v3', 4, 4) && !scoreFits('v4', 4, 4) && !scoreFits('x1', 4, 4) && !scoreFits('v0', 4, 4));
});

test('foil: a fold works, lifting its flap back is refused, free undo still works', () => {
  const s0 = createFloorState(levelSetup(gapLevel('foil')));
  const s1 = act(s0, fold('h', 2, 'before')).state; // the top two rows fold down
  assert.equal(s1.charges, s0.charges - 1);
  const back = foldCheck(s1, { axis: 'h', index: 2, side: 'after' });
  assert.ok(!back.ok && back.reasons.some((r) => r.code === 'no-lift'));
  const paper = act(createFloorState(levelSetup(gapLevel('paper'))), fold('h', 2, 'before')).state;
  assert.ok(foldCheck(paper, { axis: 'h', index: 2, side: 'after' }).ok, 'paper lifts it back');
  const undone = act(s1, { type: 'undo' });
  assert.ok(undone.ok, 'undo is not a lift');
});

test('card: only scored lines fold (either side), the reason is not-scored', () => {
  const s = createFloorState(levelSetup(gapLevel('card', ['h3'])));
  assert.ok(foldCheck(s, { axis: 'h', index: 3, side: 'after' }).ok);
  assert.ok(foldCheck(s, { axis: 'h', index: 3, side: 'before' }).ok);
  const off = foldCheck(s, { axis: 'h', index: 2, side: 'after' });
  assert.equal(off.ok, false);
  assert.equal(off.reasons[0].code, 'not-scored');
  assert.equal(act(s, fold('v', 2)).ok, false);
});

test('card: a scored diagonal folds without diagonal creases; an unscored one is not-scored', () => {
  const s = createFloorState(levelSetup(gapLevel('card', ['a4'])));
  assert.ok(!s.rules.diagonal);
  assert.ok(foldCheck(s, { axis: 'a', index: 4, side: 'before' }).ok);
  assert.equal(foldCheck(s, { axis: 'a', index: 3, side: 'before' }).reasons[0].code, 'not-scored');
  const paper = createFloorState(levelSetup(gapLevel('paper')));
  assert.equal(foldCheck(paper, { axis: 'a', index: 4, side: 'before' }).reasons[0].code, 'no-diagonal');
});

test('card: the solver and the Hint only try scored lines', () => {
  const s = createFloorState(levelSetup(gapLevel('card', ['h1', 'a4'])));
  const folds = candidateActions(s.board, { scores: s.rules.scores }).filter((a) => a.type === 'fold');
  assert.deepEqual(folds.map((a) => scoreKey(a.fold) + a.fold.side), ['h1before', 'h1after', 'a4before', 'a4after']);
  const straight = candidateActions(s.board, { scores: s.rules.scores, noDiagonal: true }).filter((a) => a.type === 'fold');
  assert.equal(straight.length, 2);
  // Scored at h2 the gap can be bridged; scored only at v1 it can't.
  const r = solve(createFloorState(levelSetup(gapLevel('card', ['h2']))));
  assert.ok(r.solvable);
  assert.ok(r.actions.filter((c) => c.type === 'fold').every((a) => scoreKey(a.fold) === 'h2'));
  const none = solve(createFloorState(levelSetup(gapLevel('card', ['v1']))));
  assert.equal(none.solvable, false);
  assert.equal(none.capped, false);
  assert.equal(findLine(createFloorState(levelSetup(gapLevel('card', ['v1'])))).status, 'stuck');
});

test('level lint: card needs a score; scores must fit the board; materials are known', () => {
  assert.deepEqual(lintLevel(gapLevel('card', [])).map((p) => p.code), ['no-scores']);
  assert.deepEqual(lintLevel(gapLevel('foil', [])), []);
  assert.deepEqual(lintLevel(gapLevel('paper', ['v9'])).map((p) => p.code), ['shape']);
  assert.deepEqual(lintLevel(gapLevel('silk')).map((p) => p.code), ['shape']);
  const old = gapLevel();
  delete old.material;
  delete old.scores;
  assert.deepEqual(lintLevel(old), [], 'a draft from before 2.9 is paper');
  assert.deepEqual(levelScores(gapLevel('foil', ['v1'])), [], 'scores only count on card');
});

test('level codes v3: foil and card round-trip; paper keeps its older code', () => {
  assert.ok(LEVEL_CODE_VERSION >= 3); // 4 (VL1) adds the verb: tests/level.test.js
  const paper = gapLevel();
  const code = encodeLevel(paper);
  assert.ok(code.startsWith('FL-2') || code.startsWith('FL-3'), `version 1: ${code}`);
  assert.equal(encodeLevel(paper), encodeLevel({ ...paper, material: undefined, scores: undefined }));
  for (const lv of [gapLevel('foil'), gapLevel('card', ['a4', 'v1', 'h2'])]) {
    const c = encodeLevel(lv);
    assert.ok(c.startsWith('FL-6') || c.startsWith('FL-7'), `version 3: ${c}`);
    const back = decodeLevel(c);
    assert.ok(back.ok, back.reason);
    assert.equal(back.level.material, lv.material);
    assert.deepEqual(back.level.scores, sortScores(lv.scores, lv.w, lv.h));
    assert.equal(encodeLevel(lv, { version: 2 }), null, 'a version 2 code has no material');
  }
  // Every campaign level before chapter 5 (Card and Foil) still decodes as paper.
  for (const e of CAMPAIGN.filter((x) => x.chapter < 5)) assert.equal(decodeLevel(e.code).level.material, 'paper', e.id);
});

test('prove: a card level is proven with its scores, and the line survives the code', () => {
  const lv = gapLevel('card', ['h2']);
  const r = proveLevel(lv);
  assert.equal(r.status, 'won');
  const back = decodeLevel(encodeLevel({ ...lv, line: r.level.line }));
  assert.ok(back.ok);
  assert.ok(back.level.line.every((c) => c[0] !== 'f' || c.startsWith('fh2')), back.level.line.join(' '));
});

test('hints: foil and card levels show their material hint first; paper none', async () => {
  const { materialHints, HINTS } = await import('../src/core/hints.js');
  assert.deepEqual(materialHints('paper'), []);
  assert.deepEqual(materialHints(undefined), []);
  assert.deepEqual(materialHints('foil'), ['foil']);
  assert.deepEqual(materialHints('card'), ['card']);
  for (const id of ['foil', 'card']) assert.equal(HINTS[id].on, 'start');
});

test('editor: material and scores are edits that clear the proof; resizing drops scores off the board', async () => {
  const { setMaterial, toggleScore, resizeLevel } = await import('../src/core/editor.js');
  const lv = { ...gapLevel(), line: ['u'] };
  const card = setMaterial(lv, 'card');
  assert.equal(card.material, 'card');
  assert.equal(card.line, null);
  assert.equal(setMaterial(card, 'card'), card);
  assert.equal(setMaterial(card, 'silk').material, 'paper');
  const scored = toggleScore(toggleScore(card, 'h2'), 'v4');
  assert.deepEqual(scored.scores, ['v4', 'h2']);
  assert.deepEqual(toggleScore(scored, 'v4').scores, ['h2']);
  assert.equal(toggleScore(scored, 'v9'), scored, 'off the board: no change');
  assert.deepEqual(resizeLevel(scored, 4, 5).scores, ['h2'], 'v4 is gone on a 4-wide board');
  assert.deepEqual(lintLevel(resizeLevel(scored, 4, 5)), []);
});
