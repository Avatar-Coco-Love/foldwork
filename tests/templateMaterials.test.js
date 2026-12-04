// A2: template materials. A FLOOR_TEMPLATES entry may carry `material` and
// (card) `scores`; buildFloor puts the material's rules on the floor, so
// checkFloor / NEEDS / fair openings / tip lines / the twist and par tables
// all play by them; flips map the scores; Long Fold acts draw the templates
// of their material and fall back to paper where a tier has none.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { AXES, SIDES } from '../src/core/fold.js';
import { MAP_TRANSFORMS } from '../src/core/maps.js';
import { transformScore, transformScores, allScores, isMaterial, sortScores, scoreFits } from '../src/core/materials.js';
import {
  FLOOR_TEMPLATES, buildFloor, baseVariant, allVariants, checkFloor, generateFloor, templateById, templatesFor,
  templateMaterial, floorMaterial,
} from '../src/core/floors.js';
import { createFloorState, act } from '../src/core/turn.js';
import { replay } from '../src/core/replay.js';
import { actPlan, actFloor, actOptions, actTier, ACT_COUNT, ACT_DEFS, ACT_LENGTH, BOSS_TIER } from '../src/core/acts.js';
import { loopPlan } from '../src/core/endless.js';
import { floorSetupFor } from '../src/core/run.js';
import { variantLevel } from '../src/core/potd.js';
import { checkVariant } from '../src/core/twistCheck.js';
import { toGrid } from '../src/core/maps.js';

const PROOF = { maxStates: 40000, maxTurns: 40 };

/** The cells on a fold's folding side, as "col,row" strings. */
function foldingSide(fold, w, h, map = (c, r) => [c, r]) {
  const out = [];
  for (let r = 0; r < h; r++) {
    for (let c = 0; c < w; c++) if (AXES[fold.axis].onFoldingSide(fold, c, r, { w, h })) out.push(map(c, r).join());
  }
  return out.sort().join(' ');
}

test('transformScore: a mirrored score folds the mirrored cells (every axis, transform, size)', () => {
  for (const [w, h] of [[5, 5], [6, 6], [7, 7], [5, 7], [7, 5]]) {
    for (const transform of Object.keys(MAP_TRANSFORMS)) {
      // Where cell (c, r) goes: transform a grid of its own coordinates.
      const grid = Array.from({ length: h }, (_, r) => Array.from({ length: w }, (_, c) => [c, r]));
      const moved = MAP_TRANSFORMS[transform](grid);
      const to = new Map();
      moved.forEach((row, r) => row.forEach(([c0, r0], c) => to.set(`${c0},${r0}`, [c, r])));
      const map = (c, r) => to.get(`${c},${r}`);
      for (const key of allScores(w, h)) {
        const out = transformScore(key, transform, w, h);
        assert.ok(scoreFits(out, w, h), `${w}x${h} ${transform} ${key} → ${out}`);
        const axis = key[0];
        const index = Number(key.slice(1));
        const want = foldingSide({ axis, index, side: 'before' }, w, h, map);
        const got = SIDES.map((side) => foldingSide({ axis: out[0], index: Number(out.slice(1)), side }, w, h));
        assert.ok(got.includes(want), `${w}x${h} ${transform} ${key} → ${out}`);
      }
    }
  }
  // The roadmap's examples (7x7: w + h - 2 = 12).
  assert.equal(transformScore('v2', 'flipH', 7, 7), 'v5');
  assert.equal(transformScore('d3', 'flipH', 7, 7), 'a9');
  assert.equal(transformScore('h2', 'flipV', 7, 7), 'h5');
  assert.equal(transformScore('a4', 'flipV', 7, 7), 'd4');
  assert.equal(transformScore('v2', 'id', 7, 7), 'v2');
  assert.equal(transformScore('x1', 'flipH', 7, 7), null);
  assert.deepEqual(transformScores(['h1', 'v1', 'd3'], 'flipH', 5, 5), ['v4', 'h1', 'a5']);
  assert.throws(() => transformScore('v1', 'spin', 5, 5));
});

test('templates: materials and scores are well formed (absent: paper)', () => {
  for (const t of FLOOR_TEMPLATES) {
    assert.ok(isMaterial(templateMaterial(t)), `${t.id}: material`);
    if (t.scores) {
      assert.equal(templateMaterial(t), 'card', `${t.id}: scores only on card`);
      const grid = toGrid(t.rows);
      const [w, h] = [grid[0].length, grid.length];
      for (const k of t.scores) assert.ok(scoreFits(k, w, h), `${t.id}: ${k}`);
      assert.deepEqual(t.scores, sortScores(t.scores, w, h), `${t.id}: scores in allScores order`);
    }
  }
  // Paper floors carry no rules of their own, as before A2.
  for (const t of FLOOR_TEMPLATES.filter((x) => templateMaterial(x) === 'paper')) assert.equal(buildFloor(t).rules, undefined, t.id);
});

// Test-only templates (CARD: a small card floor; FOIL is a foil f4-lift,
// which can't win: tests only).
// A void column splits a 5x5 floor: fold the left bank over it.
const GAP = ['E o . . .', '. o . . .', '. o . . .', '. o . . .', '. o . . @'];
const CARD = {
  id: 'test-card', floor: 3, charges: 2, rows: GAP, transforms: ['id', 'flipH'], needs: ['fold'], material: 'card', scores: ['v2', 'd3'],
};
const FOIL = { ...templateById('f4-lift'), id: 'test-foil', material: 'foil' };

test('template materials: buildFloor puts the material\'s rules on the floor; flips map the scores', () => {
  assert.deepEqual(buildFloor(CARD).rules, { scores: ['v2', 'd3'] });
  const flipped = { ...baseVariant(CARD), transform: 'flipH' };
  // flipH on 5x5: v2 → v3, d3 → a (5 + 5 - 2 - 3) = a5.
  assert.deepEqual(buildFloor(CARD, flipped).rules, { scores: ['v3', 'a5'] });
  assert.deepEqual(floorMaterial(CARD, flipped), { material: 'card', scores: ['v3', 'a5'] });
  assert.deepEqual(floorMaterial(templateById('f1-river')), { material: 'paper', scores: [] });
  assert.deepEqual(buildFloor(FOIL).rules, { noLifts: true });
  // A card variant's own scores fold; others are refused.
  const s = createFloorState(buildFloor(CARD, flipped));
  assert.equal(act(s, { type: 'fold', fold: { axis: 'v', index: 2, side: 'after' } }).ok, false);
  assert.equal(act(s, { type: 'fold', fold: { axis: 'v', index: 3, side: 'after' } }).ok, true);
});

test('template materials: checkFloor proves a card template (every variant, flipped too) by its scores', () => {
  for (const v of allVariants(CARD)) {
    const built = buildFloor(CARD, v);
    const check = checkFloor(built, PROOF);
    assert.ok(check.ok, `${v.transform}: ${check.reason}`);
    const folds = check.solution.actions.filter((a) => a.type === 'fold').map((a) => `${a.fold.axis}${a.fold.index}`);
    assert.ok(folds.length && folds.every((k) => built.rules.scores.includes(k)), `${v.transform}: ${folds}`);
    assert.equal(replay(createFloorState(built), check.solution.actions).state.status, 'won');
  }
  // The proof reads the material: with only a useless score (or none) the
  // same rows can't be won, though as paper they can.
  assert.equal(checkFloor(buildFloor({ ...CARD, scores: ['h1'] }), PROOF).reason, 'unsolvable');
  assert.equal(checkFloor(buildFloor({ ...CARD, scores: [] }), PROOF).reason, 'unsolvable');
  assert.ok(checkFloor(buildFloor({ ...CARD, material: undefined, scores: undefined }), PROOF).ok);
});

test('template materials: checkFloor proves a foil template by foil rules (f4-lift needs a lift)', () => {
  assert.ok(checkFloor(buildFloor(templateById('f4-lift')), PROOF).ok, 'as paper');
  assert.equal(checkFloor(buildFloor(FOIL), PROOF).reason, 'unsolvable', 'as foil: its flap can\'t lift back');
  // A foil copy of a floor that wins without lifts is proven, lesson and all.
  const river = { ...templateById('f1-river'), id: 'test-river', material: 'foil' };
  for (const v of allVariants(river)) assert.ok(checkFloor(buildFloor(river, v), PROOF).ok);
});

test('template materials: the twist and par tables read the material', () => {
  // Foil on a foil-made f4-lift is off: no win, with or without the twist.
  assert.equal(checkVariant(FOIL, baseVariant(FOIL)).f, 0);
  const level = variantLevel(CARD, { ...baseVariant(CARD), transform: 'flipH' }, null);
  assert.deepEqual([level.material, level.scores], ['card', ['v3', 'a5']]);
  assert.deepEqual([variantLevel(templateById('f1-river'), baseVariant(templateById('f1-river')), null).material], ['paper']);
});

test('template materials: a run floor keeps its material\'s rules under relics and spirits', () => {
  const built = buildFloor(CARD);
  const { template, variant, ...setup } = built;
  const run = { spirit: 'frog', relics: ['echo-fold'], hp: 3, maxHp: 3 };
  const rules = floorSetupFor(run, setup).rules;
  assert.deepEqual(rules.scores, ['v2', 'd3']);
  assert.equal(rules.diagonal, true, 'the Frog\'s rules still apply');
  assert.equal(floorSetupFor(run, buildFloor(FOIL)).rules.noLifts, true);
  assert.equal(floorSetupFor(run, buildFloor(templateById('f1-river'))).rules.noLifts, false);
});

test('template materials: Short Runs and endless draw only paper templates; generateFloor plays a given material template', () => {
  const pool = [...FLOOR_TEMPLATES, CARD, FOIL];
  assert.ok(!templatesFor(3, pool).includes(CARD));
  assert.ok(templatesFor(3, pool, 'card').includes(CARD));
  assert.ok(templatesFor(3, pool, null).includes(CARD));
  for (let i = 0; i < 20; i++) {
    for (const n of [3, 4]) assert.ok(![CARD.id, FOIL.id].includes(generateFloor(n, `s${i}`, { templates: pool }).info.templateId));
    for (const id of Object.values(loopPlan(`s${i}`, 3, pool))) assert.ok(id !== CARD.id && id !== FOIL.id);
  }
  const out = generateFloor(3, 'x', { template: CARD });
  assert.deepEqual(out.setup.rules, materialRulesFor(out.info.variant));
  assert.equal(out.info.material, 'card');
  assert.ok(out.info.hints.includes('card'), 'the material\'s hint shows');
  assert.equal(generateFloor(1, 'x').info.material, undefined, 'paper floors: no material in info');
});

function materialRulesFor(variant) {
  return { scores: floorMaterial(CARD, variant).scores };
}

test('acts: an act draws its material\'s templates, else falls back to paper (explicitly)', () => {
  // A3: act 2 is all foil (every tier F3-F8 and the boss has foil
  // templates); A4: act 3's floors are all card (every tier F5-F8 has card
  // templates); B1: its boss is a card Grand Mantis arena.
  for (let k = 1; k <= ACT_COUNT; k++) {
    const plan = actPlan('12345', k);
    assert.deepEqual(plan.paper, [], `act ${k}`);
    for (let j = 1; j <= ACT_LENGTH; j++) {
      const material = k >= 2 ? ACT_DEFS[k - 1].material : 'paper';
      const out = actFloor(j, '12345', k);
      assert.equal(out.info.material, material, `act ${k} floor ${j}`);
      if (material === 'foil') assert.deepEqual(out.setup.rules, { noLifts: true });
      else if (material === 'card') assert.deepEqual(out.setup.rules.scores, floorMaterial(templateById(out.info.templateId), out.info.variant).scores);
      else assert.ok(!out.setup.rules, `act ${k} floor ${j}: paper rules`);
    }
  }
  assert.deepEqual(actOptions(2, 3).fallback, false);
  for (let tier = 5; tier <= 8; tier++) assert.deepEqual(actOptions(3, tier).fallback, false, `tier ${tier}`);
  assert.deepEqual(actOptions(3, BOSS_TIER).fallback, false);
  assert.deepEqual(actOptions(3, BOSS_TIER).options.map((t) => t.id).sort(), ['f9-mantis', 'f9-thicket']);
  assert.deepEqual(actOptions(1, 3).fallback, false);
  // With tier 5's card templates swapped for a test one, act 3 floor 1 is
  // that one; with tier 3's foil templates taken out, act 2 floor 1 falls
  // back to paper. Act 1 never draws a material template.
  const card = { ...CARD, floor: 5 };
  const pool = [...FLOOR_TEMPLATES.filter((t) => !(t.floor === 3 && t.material === 'foil') && !(t.floor === 5 && t.material === 'card')), card, FOIL];
  for (const seed of ['12345', '777', '9']) {
    const one = Object.values(actPlan(seed, 1, pool).floors).map((id) => pool.find((t) => t.id === id));
    assert.ok(one.every((t) => templateMaterial(t) === 'paper'), seed);
    const two = actPlan(seed, 2, pool);
    assert.deepEqual(two.paper, [1]);
    assert.equal(actFloor(1, seed, 2, { templates: pool }).info.material, 'paper');
    const a2 = actFloor(2, seed, 2, { templates: pool });
    assert.equal(a2.info.material, 'foil');
    assert.deepEqual(a2.setup.rules, { noLifts: true });
    const three = actPlan(seed, 3, pool);
    assert.equal(three.floors[1], card.id);
    assert.deepEqual(three.paper, []);
    assert.ok(['f9-mantis', 'f9-thicket'].includes(three.floors[ACT_LENGTH]), 'the Grand Mantis ends act 3');
    const a3 = actFloor(1, seed, 3, { templates: pool });
    assert.equal(a3.info.material, 'card');
    assert.deepEqual(a3.setup.rules.scores, floorMaterial(card, a3.info.variant).scores);
  }
  assert.equal(actTier(3, 1), 5);
  assert.equal(actTier(2, ACT_LENGTH), BOSS_TIER);
});
