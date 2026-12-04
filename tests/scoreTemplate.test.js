// A4: tools/score-template.js picks a card template's scores from its
// proven lines (the creases they fold, plus decoys that shorten nothing).
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { pickScores, lineScores, decoyCandidates } from '../tools/score-template.js';
import { allVariants, buildFloor, checkFloor, templateById } from '../src/core/floors.js';
import { createFloorState } from '../src/core/turn.js';
import { solve } from '../src/core/solver.js';
import { decodeAction } from '../src/core/replay.js';
import { sortScores } from '../src/core/materials.js';

const CAPS = { maxStates: 40000, maxTurns: 40 };
// A void column splits a 5x5 floor: fold the left bank over it (as in
// templateMaterials.test.js), flipped too.
const GAP = {
  id: 'test-gap', floor: 3, charges: 2, needs: ['fold'], transforms: ['id', 'flipH'],
  rows: ['E o . . .', '. o . . .', '. o . . .', '. o . . .', '. o . . @'],
};

test('score tool: lineScores lists a line\'s creases once, sides alike', () => {
  assert.deepEqual(lineScores(['u', 'fh4a', 'l', 'fh4b', 'fv2a'].map(decodeAction)), ['h4', 'v2']);
  assert.deepEqual(lineScores([decodeAction('w')]), []);
});

test('score tool: every variant wins at 1 HP on the picked scores, and decoys shorten nothing', () => {
  const r = pickScores(GAP, { decoys: 2 });
  assert.ok(r.used.length >= 1);
  assert.deepEqual(r.scores, sortScores([...r.used, ...r.decoys], 5, 5));
  assert.ok(r.decoys.every((k) => !r.used.includes(k)));
  const card = { ...GAP, material: 'card', scores: r.scores };
  const plain = { ...GAP, material: 'card', scores: r.used };
  for (const v of allVariants(GAP)) {
    const check = checkFloor(buildFloor(card, v), CAPS);
    assert.ok(check.ok, `${v.transform}: ${check.reason}`);
    assert.ok(solve(createFloorState({ ...buildFloor(card, v), hp: 1 }), CAPS).solvable);
    assert.equal(check.solution.turns, solve(createFloorState(buildFloor(plain, v)), CAPS).turns, `${v.transform}: a decoy shortened it`);
  }
  // Seeded with a line, its creases are scored (so a tip's line holds).
  const seeded = pickScores(GAP, { lines: [['fv2b']], decoys: 0 });
  assert.ok(seeded.scores.includes('v2'));
  assert.deepEqual(seeded.decoys, []);
});

test('score tool: decoy candidates are unscored straight lines that fold, nearest first', () => {
  const board = buildFloor(GAP).board;
  const out = decoyCandidates([board], ['v2'], 5, 5);
  assert.ok(!out.includes('v2'));
  assert.ok(out.every((k) => 'hv'.includes(k[0])));
  assert.deepEqual(out.slice(0, 2).sort(), ['v1', 'v3'], 'the scored line\'s neighbours first');
});

test('score tool: a shipped card copy\'s scores are what the tool picks from its tip line', () => {
  const t = templateById('f5-crossfire-card');
  const r = pickScores(templateById(t.layout), { lines: [['l', 'fh4a', 'u', 'u']] });
  assert.deepEqual(r.scores, t.scores);
});
