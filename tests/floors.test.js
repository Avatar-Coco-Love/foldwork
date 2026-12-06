import assert from 'node:assert/strict';
import { test } from './harness.js';
import { parseMap, transformRows } from '../src/core/maps.js';
import { topLayer, stackHeight, findCreature } from '../src/core/board.js';
import { TILE, ITEM } from '../src/core/tiles.js';
import { createFloorState, act, playerOf } from '../src/core/turn.js';
import { validateFold } from '../src/core/fold.js';
import { solve, isPinEvent, candidateActions, stateKey, searchScores } from '../src/core/solver.js';
import { bossIds, isCutter, cutsOf } from '../src/core/boss.js';
import { creatureDef } from '../src/core/creatures.js';
import { scoreKey } from '../src/core/materials.js';
import { replay, decodeAction } from '../src/core/replay.js';
import { HINTS } from '../src/core/hints.js';
import {
  FLOOR_TEMPLATES, NEEDS, templateFloors, templatesFor, buildFloor, baseVariant, rollVariant,
  allVariants, checkFloor, generateFloor, templateById, needHolds, relaxedFloor, relaxedFloors, cannotWin, withDiagonals,
} from '../src/core/floors.js';
import { createRng } from '../src/core/rng.js';
import { VERB_IDS, verbOffOn, VERB_OFF } from '../src/core/verbs.js';

// Generous caps: the tests are where every variant gets proven (7x7
// floors with a Spore Bloom need the most room).
const PROOF = { maxStates: 40000, maxTurns: 40 };

test('parseMap: `under` grids stack layers beneath the top row symbols', () => {
  const { board, anchors } = parseMap(['E ?', '. @'], { under: [['. _', '_ _'], ['# _', '_ _']] });
  assert.equal(stackHeight(board, 0, 0), 3);
  assert.deepEqual(board.cells[0].layers.map((l) => l.tile), [TILE.FLOOR, TILE.WALL, TILE.EXIT]);
  assert.equal(stackHeight(board, 1, 0), 1);
  assert.deepEqual(anchors, [{ col: 1, row: 0 }]);
  assert.throws(() => parseMap(['. .'], { under: [['.']] }));
});

test('map transforms mirror and rotate rows', () => {
  const rows = ['a b', 'c d'].map((r) => r.replace(/[a-d]/g, (ch) => ({ a: 'E', b: '.', c: '#', d: '@' })[ch]));
  assert.deepEqual(transformRows(rows, 'flipH'), ['. E', '@ #']);
  assert.deepEqual(transformRows(rows, 'flipV'), ['# @', 'E .']);
  assert.deepEqual(transformRows(rows, 'rot180'), ['@ #', '. E']);
  assert.throws(() => transformRows(rows, 'spin'));
});

test('templates: well-formed data covering floors 1–9', () => {
  assert.deepEqual(templateFloors(), [1, 2, 3, 4, 5, 6, 7, 8, 9]);
  const ids = new Set();
  for (const t of FLOOR_TEMPLATES) {
    assert.ok(!ids.has(t.id), `duplicate id ${t.id}`);
    ids.add(t.id);
    for (const h of t.hints || []) assert.ok(HINTS[h], `${t.id}: unknown hint ${h}`);
    for (const n of t.needs || []) assert.ok(NEEDS[n], `${t.id}: unknown need ${n}`);
    const built = buildFloor(t);
    assert.ok(built.player, `${t.id}: no player start`);
    assert.ok(built.board.w >= 5 && built.board.w <= 8 && built.board.w === built.board.h, `${t.id}: board size`);
  }
  // docs/03: F1–2 are 5x5, F3–5 are 6x6.
  for (const t of templatesFor(1).concat(templatesFor(2))) assert.equal(buildFloor(t).board.w, 5);
  for (const n of [3, 4, 5]) for (const t of templatesFor(n)) assert.equal(buildFloor(t).board.w, 6);
  // F6–8 and the boss arena are 7x7.
  for (const n of [6, 7, 8, 9]) for (const t of templatesFor(n)) assert.equal(buildFloor(t).board.w, 7);
  // A stored line proves exactly one variant.
  for (const t of FLOOR_TEMPLATES.filter((x) => x.line)) assert.equal(allVariants(t).length, 1, t.id);
});

// docs/05: every floor shown must be solvable. Variants are finite, so this
// proves every one, and that each floor really needs what it teaches.
// Phase 5 floors also prove the new enemy can always be handled without
// taking a hit (solvable at 1 HP), though the shortest line may take one.
const NO_DAMAGE = new Set(['f2-wasp', 'f3-vault', 'f3-brute', 'f4-relay', 'f4-gatehouse', 'f5-sweep', 'f5-press', 'f6-drop', 'f6-twin', 'f7-pocket', 'f8-crossing', 'f8-jaws',
  // 9h1
  'f6-keyhole', 'f6-gauntlet', 'f7-garden', 'f7-sink', 'f7-orchard',
  // 9h2
  'f1-river', 'f1-ferry', 'f1-squash', 'f2-raft', 'f2-marks',
  // 9h3
  'f3-locks', 'f4-pen', 'f4-lift', 'f5-sink', 'f5-crossfire',
  // 9h4
  'f8-twofold', 'f8-paperweight', 'f9-rift', 'f9-screen', 'f9-roost',
  // 2.4 (F1)
  'f5-blot', 'f6-tacked', 'f7-inkwell', 'f8-raft',
  // 2.6 (M1)
  'f7-moat',
  // 2.8 (F2)
  'f8-roll',
  // B1: the Grand Mantis's arenas
  'f9-mantis', 'f9-thicket']);
// A3, A4: a foil or card copy is held to everything its paper layout is
// (no-damage line, fair opening, tip line), proven again under its rules.
const COPIES = FLOOR_TEMPLATES.filter((t) => t.layout);
for (const t of COPIES) if (NO_DAMAGE.has(t.layout)) NO_DAMAGE.add(t.id);

for (const template of FLOOR_TEMPLATES) {
  const extra = NO_DAMAGE.has(template.id) ? ', with a no-damage line' : '';
  test(`template ${template.id}: every variant is solvable${extra} and needs ${(template.needs || []).join(' + ') || 'nothing'}`, () => {
    const variants = allVariants(template);
    assert.ok(variants.length >= 1);
    for (const v of variants) {
      const built = buildFloor(template, v);
      const check = checkFloor(built, PROOF);
      assert.ok(check.ok, `${template.id} ${JSON.stringify(v)}: ${check.reason}`);
      const result = replay(createFloorState(built), check.solution.actions);
      assert.equal(result.state.status, 'won');
      // The shortest line is itself the no-damage line when it took no
      // hit; otherwise search again at 1 HP.
      if (!NO_DAMAGE.has(template.id) || playerOf(result.state).hp === playerOf(createFloorState(built)).hp) continue;
      assert.ok(solve(createFloorState({ ...built, hp: 1 }), PROOF).solvable, `${template.id} ${JSON.stringify(v)}: no no-damage line`);
    }
  });
}

// New spirits re-prove every floor (OPEN-QUESTIONS "New spirits"): each
// lesson (`needs`) still holds with the spirit's own rules on, diagonals
// only when the spirit has them (relic combos are not proven, as with
// Echo Fold: the Crab with Diagonal Crease can skip f5-sink's pin). Boss
// arenas keep their stored lines. S1: the Crab's instant lifts; S2: the
// Heron's spearing pins.
const SPIRIT_RULES = { crab: { quickLifts: true }, heron: { pinDamage: 1 } };
/** Each fold verb's rules (D5), replayed over the arenas' stored lines like a spirit's. */
const VERB_RULES = Object.fromEntries(VERB_IDS.map((verb) => [`${verb} verb`, { verb }]));
for (const template of FLOOR_TEMPLATES.filter((t) => (t.needs || []).length && !t.line)) {
  for (const [spirit, rules] of Object.entries(SPIRIT_RULES)) {
    test(`template ${template.id}: still needs ${template.needs.join(' + ')} as the ${spirit}`, () => {
      for (const v of allVariants(template)) {
        const built = buildFloor(template, v);
        const as = { ...built, rules: { ...(built.rules || {}), ...rules } };
        for (const id of template.needs) assert.ok(needHolds(as, id, PROOF, { diagonal: !!rules.diagonal }), `${template.id} ${JSON.stringify(v)}: ${id}`);
      }
    });
  }
}
// Fold verbs (D5): every template keeps its lessons with each verb on
// (once per floor), except where the verb is off (VERB_OFF, by layout)...
for (const template of FLOOR_TEMPLATES.filter((t) => (t.needs || []).length && !t.line)) {
  for (const verb of VERB_IDS.filter((v) => !verbOffOn(v, template.id))) {
    test(`template ${template.id}: still needs ${template.needs.join(' + ')} with the ${verb} verb`, () => {
      for (const v of allVariants(template)) {
        const built = buildFloor(template, v);
        const as = { ...built, rules: { ...(built.rules || {}), verb } };
        for (const id of template.needs) assert.ok(needHolds(as, id, PROOF, { diagonal: false }), `${template.id} ${JSON.stringify(v)}: ${id}`);
      }
    });
  }
}
// ...and every layout on an off list really needs it: the verb skips a
// lesson there (so the list can't go stale).
test('verbs: every VERB_OFF layout breaks a lesson with that verb on', () => {
  for (const [verb, ids] of Object.entries(VERB_OFF)) {
    for (const id of ids) {
      const template = templateById(id);
      const broken = allVariants(template).some((v) => {
        const built = buildFloor(template, v);
        const as = { ...built, rules: { ...(built.rules || {}), verb } };
        return template.needs.some((need) => !needHolds(as, need, PROOF, { diagonal: false }));
      });
      assert.ok(broken, `${verb} off on ${id} for no reason`);
    }
  }
});

// ...and the arenas' stored lines still beat the Crane with each spirit's
// rules on. An instant lift (the Crab) is followed by a Wait, which gives
// the enemies the turn the lift used to take.
test('templates: every boss arena\'s stored line still wins as each new spirit', () => {
  for (const t of FLOOR_TEMPLATES.filter((t) => t.line)) {
    for (const [spirit, rules] of Object.entries({ ...SPIRIT_RULES, ...VERB_RULES })) {
      const built = buildFloor(t);
      let state = createFloorState({ ...built, hp: 1, rules: { ...(built.rules || {}), ...rules } });
      for (const action of t.line.map(decodeAction)) {
        if (state.status !== 'playing') break;
        const r = act(state, action);
        assert.ok(r.ok, `${t.id} as the ${spirit}: ${r.reason}`);
        state = r.state;
        if (state.status === 'playing' && r.events.some((e) => e.type === 'echo' && e.lift)) state = act(state, { type: 'wait' }).state;
      }
      assert.equal(state.status, 'won', `${t.id} as the ${spirit}`);
    }
  }
});

// The boss arenas (6a; 9h4 added three): each stored line wins by killing
// the boss, with no hit taken, so at any HP; every hit is a fold (no-fold
// search can't win, checked by its `fold` need above); a broken line is
// caught. A full search is too slow on a boss arena, so each carries one.
// ARENAS: every material's (A3: foil arenas too; B1: the Grand Mantis's
// card ones; templatesFor lists paper alone by default). The tests below
// are boss-generic: the boss is found by bossIds.
const ARENAS = templatesFor(9, FLOOR_TEMPLATES, null);
/** Each material's boss (B1: act 3's card arenas hold the Grand Mantis). */
const ARENA_BOSS = { paper: 'crane', foil: 'crane', card: 'mantis' };

test('templates: floor 9 holds the boss arenas, each with one boss, no exit and a stored line', () => {
  assert.ok(templatesFor(9).length >= 1);
  assert.ok(templatesFor(9, FLOOR_TEMPLATES, 'foil').length >= 1, 'foil arenas for act 2');
  assert.deepEqual(templatesFor(9, FLOOR_TEMPLATES, 'card').map((t) => t.id), ['f9-mantis', 'f9-thicket'], 'card arenas for act 3');
  for (const t of ARENAS) {
    const built = buildFloor(t);
    assert.ok(t.line, `${t.id}: a stored line`);
    const kind = ARENA_BOSS[t.material || 'paper'];
    assert.deepEqual(built.enemies.map((e) => e.kind), [kind], `${t.id}: one ${kind}, nothing else`);
    assert.ok(!built.board.cells.some((c) => c.layers.some((l) => l.tile === TILE.EXIT)), `${t.id}: no exit`);
    if (kind === 'mantis') {
      // B0: its arenas have no voids, so the Crane's void drop never comes
      // up; 7x7, 7 charges; none of the arena's scores reaches its start.
      assert.ok(!built.board.cells.some((c) => c.layers.some((l) => l.tile === TILE.VOID)), `${t.id}: no voids`);
      assert.deepEqual([built.board.w, built.board.h, built.charges], [7, 7, 7], t.id);
      assert.ok(t.scores.length >= 2 && t.scores.length <= 4, `${t.id}: 2-4 scores`);
      const start = createFloorState(built);
      const me = findCreature(start.board, bossIds(start.board)[0]);
      for (const key of start.rules.scores) {
        for (const side of ['before', 'after']) {
          const v = validateFold(start.board, { axis: key[0], index: Number(key.slice(1)), side });
          assert.ok(!v.ok || !v.moves.some((m) => m.count && m.to.col === me.col && m.to.row === me.row), `${t.id}: ${key} ${side} reaches its start`);
        }
      }
    }
  }
});

for (const t of ARENAS) {
  test(`template ${t.id}: the stored line beats the boss at 1 HP, and a broken line fails`, () => {
    const built = buildFloor(t);
    const r = replay(createFloorState({ ...built, hp: 1 }), t.line);
    assert.deepEqual(r.refused, []);
    assert.equal(r.state.status, 'won');
    assert.deepEqual(r.state.outcome, { cause: 'boss' });
    const check = checkFloor(built, PROOF);
    assert.ok(check.ok, check.reason);
    assert.equal(check.solution.explored, 0, 'replayed, not searched');
    const broken = checkFloor({ ...built, template: { ...t, line: t.line.slice(0, -1) } }, PROOF);
    assert.deepEqual([broken.ok, broken.reason], [false, 'unsolvable']);
    assert.equal(solve(createFloorState(built), { ...PROOF, noFolds: true }).solvable, false);
  });
}

// Floor 9 holds up against diagonal creases too (OPEN-QUESTIONS "Great
// Crane vs diagonal folds": the Frog won the old f9-crane in 3 turns,
// `fd3b fv1b fv1b`): no clean win (no HP lost) in DIAGONAL_TURNS turns
// with diagonals, or STRAIGHT_TURNS with straight folds only. Exact, by
// quickBossWin below. f9-rift is held to 4: every diagonal crease
// crosses its middle seam, and no seam layout tried had both no 5-turn
// diagonal win and a stored line.
const DIAGONAL_TURNS = { 'f9-rift': 4 };
const STRAIGHT_TURNS = 6;

/**
 * A clean win against the boss within `turns`, or null. Breadth-first
 * over act() at 1 HP, cut down by one fact: a turn deals the boss at
 * most one hit (its def's `hit`, or the Crane's void `drop`: 2 HP; a hit
 * makes it flee, clearing its marks), so a state where it has more HP
 * than that x the turns left is dropped, and on a turn that must land a
 * hit, only folds of yours that land on its tile are tried: while no
 * crease of its own is due (the Crane's fold may drop a void on itself),
 * and for the Mantis (B1), whose own moves never hurt it, only folds
 * along one of its cuts. `start` is a floor state at 1 HP (any hit loses).
 */
function quickBossWin(start, turns) {
  const actions = candidateActions(start.board, { diagonal: !!start.rules.diagonal, scores: searchScores(start) });
  const id = bossIds(start.board)[0];
  const def = creatureDef(findCreature(start.board, id).creature.kind).boss;
  const hit = def.hit ?? def.drop;
  const seen = new Set([stateKey(start)]);
  let layer = [{ state: start, line: [] }];
  for (let d = 0; d < turns; d++) {
    const left = turns - d - 1;
    const next = [];
    for (const { state, line } of layer) {
      const boss = findCreature(state.board, id);
      const cutter = boss && isCutter(boss.creature);
      const must = boss && boss.top && (cutter || !boss.creature.mark) && boss.creature.hp > hit * left;
      for (const a of actions) {
        if (a.type === 'fold' && state.charges <= 0) continue;
        if (must) {
          if (a.type !== 'fold') continue;
          if (cutter && !cutsOf(boss.creature).includes(scoreKey(a.fold))) continue;
          const v = validateFold(state.board, a.fold);
          if (!v.ok || !v.moves.some((m) => m.count && m.to.col === boss.col && m.to.row === boss.row)) continue;
        }
        const r = act(state, a);
        if (!r.ok || r.state.status === 'lost' || !playerOf(r.state)) continue;
        if (r.state.status === 'won') return [...line, a];
        const after = findCreature(r.state.board, id);
        if (!left || (after && after.creature.hp > hit * left)) continue;
        const key = stateKey(r.state);
        if (seen.has(key)) continue;
        seen.add(key);
        next.push({ state: r.state, line: [...line, a] });
      }
    }
    layer = next;
  }
  return null;
}

for (const t of ARENAS) {
  const diagonal = DIAGONAL_TURNS[t.id] ?? 5;
  test(`template ${t.id}: no clean win in ${diagonal} turns with diagonal creases, or ${STRAIGHT_TURNS} without`, () => {
    const built = { ...buildFloor(t), hp: 1 };
    assert.equal(quickBossWin(createFloorState(withDiagonals(built)), diagonal), null);
    assert.equal(quickBossWin(createFloorState(built), STRAIGHT_TURNS), null);
  });
}

test('quickBossWin: finds the old f9-crane\'s 3-turn diagonal line, and the end of each stored line', () => {
  const old = buildFloor({
    ...templateById('f9-crane'), line: undefined,
    rows: ['o . o . o . o', '. . . . . . .', 'o . . . . . o', '. . . G . . .', 'o . . . . . o', '. . . . . . .', 'o . o @ o . o'],
  });
  const start = createFloorState({ ...withDiagonals(old), hp: 1 });
  const line = quickBossWin(start, 3);
  assert.ok(line, 'the Frog\'s quick line');
  assert.equal(replay(start, line).state.status, 'won');
  assert.equal(quickBossWin(start, 2), null);
  // The pruning keeps real wins: from 3 turns before each stored line's
  // end, it finds a win in 3.
  for (const t of ARENAS) {
    const before = replay(createFloorState({ ...buildFloor(t), hp: 1 }), t.line.slice(0, -3)).state;
    assert.ok(quickBossWin(before, 3), t.id);
  }
});

test('variants: rolls are seeded and always among allVariants', () => {
  for (const t of FLOOR_TEMPLATES) {
    const all = allVariants(t).map((v) => JSON.stringify(v));
    for (let i = 0; i < 20; i++) {
      const a = rollVariant(t, createRng(`v${i}`));
      assert.deepEqual(a, rollVariant(t, createRng(`v${i}`)));
      assert.ok(all.includes(JSON.stringify(a)), `${t.id}: ${JSON.stringify(a)}`);
    }
  }
});

test('buildFloor: variant picks, anchors and transform shape the board', () => {
  const t = FLOOR_TEMPLATES.find((x) => x.id === 'f3-vault');
  const base = buildFloor(t);
  assert.equal(topLayer(base.board, 0, 0).tile, TILE.FLOOR); // '%' → first choice
  assert.equal(base.enemies.length, 2);
  const walls = buildFloor(t, { transform: 'id', picks: [1, 1], anchors: [1, 0] });
  assert.equal(topLayer(walls.board, 0, 0).tile, TILE.WALL);
  assert.equal(topLayer(walls.board, 5, 0).tile, TILE.WALL);
  const flipped = buildFloor(t, { ...baseVariant(t), transform: 'flipH' });
  assert.equal(flipped.player.col, base.board.w - 1 - base.player.col);
  assert.equal(stackHeight(base.board, 0, 1), 3); // thick wall row
  assert.equal(stackHeight(base.board, 2, 1), 1); // the lock
});

test('generateFloor: same floor + seed gives the same floor; seeds vary it', () => {
  for (const n of templateFloors()) {
    const a = generateFloor(n, 'seed-1');
    assert.deepEqual(a, generateFloor(n, 'seed-1'));
    assert.equal(a.info.floor, n);
    assert.equal(a.info.checked, 'tested');
    assert.ok(createFloorState(a.setup));
  }
  const seen = new Set();
  for (let i = 0; i < 30; i++) {
    const { info } = generateFloor(3, `s${i}`);
    seen.add(`${info.templateId}:${JSON.stringify(info.variant)}`);
  }
  assert.ok(seen.size > 4, `only ${seen.size} distinct floor 3s`);
  assert.throws(() => generateFloor(99, 'x'));
});

test('generateFloor: runtime-checked templates reroll and fall back', () => {
  // Every variant fails, so the base layout is used after MAX_ATTEMPTS.
  const bad = {
    id: 'test-bad', floor: 1, charges: 0, checkAtRuntime: true, transforms: ['id', 'flipH'],
    rows: ['E # .', '# # .', '. . @'],
  };
  const g = generateFloor(1, 'b', { templates: [bad] });
  assert.equal(g.info.checked, 'fallback');
  assert.equal(g.info.attempt, -1);
  assert.deepEqual(g.info.rejected, new Array(6).fill('unsolvable'));
  const good = { ...bad, id: 'test-good', rows: ['E . .', '# # .', '. . @'] };
  const ok = generateFloor(1, 'b', { templates: [good] });
  assert.equal(ok.info.checked, 'runtime');
  assert.equal(ok.info.attempt, 0);
});

test('checkFloor: a floor that does not need its tool is flagged', () => {
  const t = { id: 't', floor: 1, charges: 1, rows: ['E . .', '. . .', '. @ .'], needs: ['fold'] };
  const check = checkFloor(buildFloor(t), PROOF);
  assert.equal(check.ok, false);
  assert.equal(check.reason, 'needless:fold');
  assert.equal(solve(createFloorState(buildFloor(t))).solvable, true);
});

test('variants: mixed enemy kinds get every split of the anchors, and rolls match', () => {
  const t = { id: 'mix', rows: ['? ? ?', '. @ .'], enemies: [{ kind: 'wasp', count: 1 }, { kind: 'mite', count: 1 }] };
  const all = allVariants(t).map((v) => v.anchors);
  assert.deepEqual(all, [[0, 1], [0, 2], [1, 0], [1, 2], [2, 0], [2, 1]]);
  for (let i = 0; i < 20; i++) {
    const a = rollVariant(t, createRng(`m${i}`)).anchors;
    assert.ok(all.some((b) => b[0] === a[0] && b[1] === a[1]), JSON.stringify(a));
  }
});


test('template f3-brute: the one-fold bridge would land on the Brute, so it is refused', () => {
  const s = createFloorState(buildFloor(templateById('f3-brute')));
  const fold = { axis: 'h', index: 4, side: 'after' };
  assert.equal(act(s, { type: 'fold', fold }).ok, false);
  assert.deepEqual(validateFold(s.board, fold).reasons.map((x) => x.code), ['heavy']);
});

test('solver noPins: lines skip folds that pin, strand or drop an enemy; `pin` need is checked', () => {
  const built = buildFloor(templateById('f5-sweep'));
  const pinEvents = (actions) => {
    let s = createFloorState({ ...built, hp: 3 });
    const found = [];
    for (const a of actions) {
      const r = act(s, a);
      s = r.state;
      if (a.type === 'fold') found.push(...r.events.filter(isPinEvent));
    }
    return found;
  };
  const clean = solve(createFloorState({ ...built, hp: 1 }), PROOF);
  assert.ok(clean.solvable);
  assert.deepEqual(pinEvents(clean.actions).map((e) => e.type).sort(), ['pin', 'strand']);
  const rough = solve(createFloorState(built), { ...PROOF, noPins: true });
  assert.ok(rough.solvable, 'still winnable by taking hits');
  assert.deepEqual(pinEvents(rough.actions), []);
  // A floor with nothing to pin doesn't teach it.
  const t = { id: 't', floor: 1, charges: 1, rows: ['E . .', 'o o o', '. @ .'], needs: ['pin'] };
  assert.equal(checkFloor(buildFloor(t), PROOF).reason, 'needless:pin');
});

// 9g (OPEN-QUESTIONS "Content push"): `needs` are proven with diagonal
// creases allowed, since the Frog folds diagonally. f3-vault before 9g
// (thin exit row) taught keys only to straight folds: two diagonal creases
// swung its exit onto the lock's row, so the key wasn't needed.
test('checkFloor: needs are proven with diagonal creases (the pre-9g f3-vault fails)', () => {
  const t = {
    id: 'old-vault', floor: 3, charges: 2, needs: ['fold', 'key'],
    rows: ['. . . E . .', '# # L # # #', '. . . . . .', 'o o o o o o', 'm . k . . m', '. . . @ . .'],
    under: [0, 1].map(() => ['. . . . . .', '. . _ . . .', '_ _ _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ _', '_ _ _ _ _ _']
      .map((r, i) => (i === 0 ? '_ _ _ _ _ _' : r))),
  };
  const built = buildFloor(t);
  assert.equal(checkFloor(built, PROOF, { diagonal: false }).ok, true, 'straight folds only: the lesson holds');
  assert.equal(checkFloor(built, PROOF).reason, 'needless:key');
  const keyless = NEEDS.key(built).built;
  const line = solve(createFloorState(withDiagonals(keyless)), PROOF);
  assert.ok(line.solvable && line.actions.some((a) => a.type === 'fold' && (a.fold.axis === 'd' || a.fold.axis === 'a')));
  // The retrofit (thick exit row) holds with diagonals.
  assert.equal(needHolds(buildFloor(templateById('f3-vault')), 'key', PROOF), true);
});

// The enemy-free relaxed floor stands in for the full search: it must give
// the player every option the real floor does (no enemies, gates open while
// a plate exists, locks open while a key exists), and keep what a check
// takes away.
// H1: fewer keys than locks: one relaxed floor per choice of locks to open.
test('relaxedFloors: k keys open at most k locks', () => {
  const locks = (built) => built.board.cells.flatMap((c) => c.layers).filter((l) => l.tile === TILE.LOCK).length;
  const keys = (built) => built.board.cells.flatMap((c) => c.layers).filter((l) => l.item === ITEM.KEY).length;
  const built = buildFloor(templateById('f3-locks'));
  assert.equal(relaxedFloors(built).length, 1, 'two keys, two locks: all open');
  let n = -1;
  const cells = built.board.cells.map((c) => ({ layers: c.layers.map((l) => (l.item && ++n === 0 ? { ...l, item: null } : l)) }));
  const one = { ...built, board: { ...built.board, cells } };
  const split = relaxedFloors(one);
  assert.equal(split.length, 2, 'one key, two locks: either lock');
  for (const f of split) assert.deepEqual([locks(f), keys(f), f.enemies.length], [1, 0, 0]);
  assert.equal(relaxedFloors({ ...one, rules: { freeLocks: 1 } }).length, 1, 'a Free Lock counts as a key');
});

test('relaxedFloor: no enemies, gates open with a plate left, locks open with a key left', () => {
  const tiles = (built) => built.board.cells.flatMap((c) => c.layers.map((l) => l.tile));
  const relay = buildFloor(templateById('f4-relay'));
  const loose = relaxedFloor(relay);
  assert.deepEqual(loose.enemies, []);
  assert.ok(!tiles(loose).includes(TILE.GATE) && !tiles(loose).includes(TILE.LOCK));
  assert.ok(tiles(relay).includes(TILE.GATE) && tiles(relay).includes(TILE.LOCK), 'the floor itself is untouched');
  // Without the key, the lock stays shut; without the plate, the gate does.
  assert.ok(tiles(relaxedFloor(NEEDS.key(relay).built)).includes(TILE.LOCK));
  assert.ok(tiles(relaxedFloor(NEEDS.plate(relay).built)).includes(TILE.GATE));
  // A key a Lockjaw holds counts as a key left; once NEEDS.key takes it, it doesn't.
  const drop = buildFloor(templateById('f6-drop'));
  assert.ok(!tiles(relaxedFloor(drop)).includes(TILE.LOCK));
  assert.ok(tiles(relaxedFloor(NEEDS.key(drop).built)).includes(TILE.LOCK));
  // `pin` is about enemies: never relaxed. f5-sweep proves it on the full floor.
  assert.equal(NEEDS.pin(drop).relax, false);
  assert.equal(needHolds(buildFloor(templateById('f5-sweep')), 'pin', PROOF), true);
});

// Fair openings (9g): on the floors with logged early losses, nothing can
// hit the player in the first FAIR_TURNS turns, whatever they do with
// moves and waits (stepping into a void aside), on every variant. The
// Frog (2 HP) lost f3-vault on turn 3 and f4-relay on turn 4. Every
// template added since (9h) is held to it too.
const FAIR_OPENINGS = ['f3-vault', 'f4-relay', 'f6-twin',
  'f6-keyhole', 'f6-gauntlet', 'f7-garden', 'f7-sink', 'f7-orchard',
  'f1-river', 'f1-ferry', 'f1-squash', 'f2-raft', 'f2-marks',
  'f3-locks', 'f4-pen', 'f4-lift', 'f5-sink', 'f5-crossfire',
  'f8-twofold', 'f8-paperweight',
  'f9-crane', 'f9-rift', 'f9-screen', 'f9-roost',
  'f5-blot', 'f6-tacked', 'f7-inkwell', 'f8-raft',
  'f7-moat', 'f8-roll',
  // B1: the Grand Mantis wakes for 2 enemy phases, so its first cut comes on turn 4.
  'f9-mantis', 'f9-thicket',
  // A3b: foil-only layouts (and PR 109's).
  'f4-perch', 'f5-hem', 'f4-fence', 'f6-postbox'];
// A3, A4: foil and card copies, of every layout (a copy is a new template, so the 9h
// rule holds it to a fair opening even where its paper one predates it).
FAIR_OPENINGS.push(...COPIES.map((t) => t.id));
const FAIR_TURNS = 3;
const PLAIN = [{ type: 'move', dir: 'up' }, { type: 'move', dir: 'down' }, { type: 'move', dir: 'left' }, { type: 'move', dir: 'right' }, { type: 'wait' }];

/** Move/wait lines of up to `turns` that take a hit from the start. */
function openingHits(start, turns) {
  const hp = playerOf(start).hp;
  const hits = [];
  const walk = (s, depth) => {
    if (depth === turns) return;
    for (const a of PLAIN) {
      const r = act(s, a);
      if (!r.ok || !playerOf(r.state)) continue; // refused, or fell
      if (playerOf(r.state).hp < hp) hits.push(depth + 1);
      else if (r.state.status === 'playing') walk(r.state, depth + 1);
    }
  };
  walk(start, 0);
  return hits;
}

for (const id of FAIR_OPENINGS) {
  test(`template ${id}: a fair opening (no hit in the first ${FAIR_TURNS} turns, every variant)`, () => {
    const t = templateById(id);
    for (const v of allVariants(t)) {
      const start = createFloorState({ ...withDiagonals(buildFloor(t, v)), hp: 2 });
      assert.deepEqual(openingHits(start, FAIR_TURNS), [], `${id} ${JSON.stringify(v)}`);
    }
  });
}

test('fair openings: the check catches the pre-9g f3-vault (two Mites by the key)', () => {
  const t = { ...templateById('f3-vault'), rows: ['% . . E . %', '# # L # # #', '. . . . . .', 'o o o o o o', '? . k . . ?', '. . . @ . .'] };
  assert.ok(openingHits(createFloorState({ ...buildFloor(t), hp: 2 }), 2).length > 0);
  // f6-twin: the plain shortest line is also a clean one.
  const twin = buildFloor(templateById('f6-twin'));
  assert.equal(solve(createFloorState(twin), PROOF).turns, solve(createFloorState({ ...twin, hp: 1 }), PROOF).turns);
});

// 9h1 (OPEN-QUESTIONS "Content push"): each new layout's tip works as
// written, at 1 HP on the base variant, and does what the tip says.
const TIP_LINES = [
  // The lock folds onto the Lockjaw: its key opens it, the guard is pinned.
  { id: 'f6-keyhole', line: 'r r fv5b u u u u u u', events: ['unlock', 'pin'] },
  // Paper folded over the guard in the gap pins it; you walk over it.
  { id: 'f6-gauntlet', line: 'fh6b l fh5a u u u l', events: ['pin'] },
  // The garden folds over, a Mite opens the gate, the garden folds back.
  { id: 'f7-garden', line: 'l fv5a u u u d fv5b u u l l u u', events: ['spawn', 'gate', 'strand'] },
  // The void lands on the Bloom: it falls, and nothing ever sprouts.
  { id: 'f7-sink', line: 'fh6b fh5a u l l l l l l u u', events: ['fall'], never: ['spawn'] },
  // Folding by turn 3 pins both Blooms before they sprout.
  { id: 'f7-orchard', line: 'l l fh5a u l u u', events: ['pin', 'pin'], never: ['spawn'] },
  // 9h2, the onboarding floors: gentle lines with no hit taken.
  // Fold sideways and ride across the river (position checked below).
  { id: 'f1-river', line: 'u u u u fv2b r', events: ['fold'], never: ['damage'] },
  // The exit rides the fold down to you (checked below).
  { id: 'f1-ferry', line: 'fh2b u', events: ['fold'], never: ['damage'] },
  // The crossing fold lands on the Mite's row and pins it.
  { id: 'f1-squash', line: 'fh3a u', events: ['pin'], never: ['damage'] },
  // The plate rides over to the gate under you (checked below).
  { id: 'f2-raft', line: 'u u u u fv4a l l', events: ['gate'], never: ['damage'] },
  // Triangle plate opens the triangle gate; inside, the dot plate opens
  // the dot gate and the triangle gate shuts behind you.
  { id: 'f2-marks', line: 'fh4a u u l u u r r', events: ['gate', 'gate', 'gate'] },
  // 9h3, the middle floors.
  // One key per lock: the room's lock, then the exit's; the Brute is left
  // behind on the bank.
  { id: 'f3-locks', line: 'r r r fh5a l l u u u l r r r u', events: ['unlock', 'unlock'], never: ['damage'] },
  // The fold slides the Creaseling onto the plate in its pen (checked below).
  { id: 'f4-pen', line: 'l l l l l fh5a u u r r r r r u u', events: ['slide', 'gate', 'unlock'], never: ['damage'] },
  // The key comes over on a flap that covers the plate; lifting it back
  // clears the plate (checked below).
  { id: 'f4-lift', line: 'fh2b u u l d l l d r r d fh2a u l l d d r', events: ['fold', 'fold', 'gate', 'unlock'] },
  // The edge column's void drops the Wasp; the flap lifts back; bridge.
  { id: 'f5-sink', line: 'r r r fv5a fv5b r fh5a u u u u l l l', events: ['fall'], never: ['damage', 'pin'] },
  // The deep ride lands on the Wasps' row and pins both.
  { id: 'f5-crossfire', line: 'l fh4a u u', events: ['pin', 'pin'], never: ['damage'] },
  // 9h4, floor 8.
  // One fold drops the Lockjaw and slides the Creaseling onto the plate.
  { id: 'f8-twofold', line: 'l l l fh5a r r r r u u u', events: ['fall', 'slide', 'gate', 'unlock'], never: ['damage'] },
  // The Brute steps onto the plate as you reach the gate (checked below).
  { id: 'f8-paperweight', line: 'u l u r fh6a d fh4a u u l l l', events: ['fold', 'fold', 'gate', 'unlock'], never: ['damage'] },
  // 9h4, the Crane's arenas: each tip's line is its stored line. 'damage'
  // counts the Crane's too, so a clean line is `never: ['swat']`.
  // Pin it, lift back, bump it to the far corner, fold the seam over.
  { id: 'f9-rift', line: 'fh5a u r fh5b d fv5b fv5b fv5b', events: ['pin', 'bump', 'fall', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // It rides the far rows down to you, you both ride back up, then the
  // bump sends it into the pocket (checked below).
  { id: 'f9-screen', line: 'fh3b u l l fh3a l fh5b fh5b fh5b', events: ['bump', 'fall', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // Its crease carries you into the roost (checked below); bump, lift,
  // drop.
  { id: 'f9-roost', line: 'w fv5a r r fv5b fv6a fh4b fh4b', events: ['bump', 'fall', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // 2.4 (F1), ink and tacks.
  // One fold soaks the Wasp and the Mite; the exit lands on the void.
  { id: 'f5-blot', line: 'u l l fh2b u l', events: ['soak', 'ink', 'ink', 'death', 'death'] },
  // Key first; the tacks stay home while the bank folds around the thick
  // lock and exit, pinning the Mite.
  { id: 'f6-tacked', line: 'l l l u u r r fh3a r u', events: ['pickup', 'pin', 'unlock'], never: ['damage'] },
  // Ride into the ink's gap; the Bloom's Mite riding along soaks.
  { id: 'f7-inkwell', line: 'l l l fh5a u l l l u u', events: ['spawn', 'soak', 'ink', 'death', 'gate'] },
  // Key, then ride the plate over the void to the gate; the tacks stay.
  { id: 'f8-raft', line: 'l l l u u r r r r r fh3a l l u', events: ['pickup', 'gate', 'pin', 'unlock'], never: ['damage'] },
  // 2.6 (M1): the Moths fly out over the void; the bridge pins both there.
  { id: 'f7-moat', line: 'l l l fh5a u u u', events: ['pin', 'pin'], never: ['damage', 'fall', 'rise'] },
  { id: 'f8-roll', line: 'u l l l d fh6a fh5a u u u u', events: ['pickup', 'pin', 'pin', 'unlock'], never: ['damage', 'rise'] },
];

// A3, A4: a foil or card copy's tip is its paper layout's, so the same
// line must win with no lift (foil) or on scored lines alone (card); an
// arena copy has its own tip: its stored line, below.
for (const t of COPIES.filter((c) => !c.line)) {
  const paper = TIP_LINES.find((x) => x.id === t.layout);
  if (paper) TIP_LINES.push({ ...paper, id: t.id });
}
TIP_LINES.push(
  // Foil copies of layouts older than TIP_LINES (9h1): their tips' lines.
  { id: 'f3-vault-foil', line: 'u l d fh4a u u r', events: ['pickup', 'pin', 'unlock'], never: ['damage'] },
  { id: 'f3-brute-foil', line: 'u l d l l w fh5a fh4a r r u u u r', events: ['pickup', 'fold', 'fold', 'unlock'], never: ['damage'] },
  { id: 'f4-relay-foil', line: 'u u l l fh1b fh2b u r d d d l l l', events: ['fold', 'fold', 'slide', 'pickup', 'gate', 'unlock'], never: ['damage'] },
  { id: 'f6-drop-foil', line: 'l l l fh5a u u r r u u', events: ['fall', 'drop', 'pickup', 'unlock'] },
  { id: 'f6-twin-foil', line: 'fh5a l u r r u l u u r', events: ['fall', 'fall', 'drop', 'drop', 'pickup', 'pickup', 'unlock', 'unlock'] },
  { id: 'f7-pocket-foil', line: 'l l l fh6a fh4a u u l l l', events: ['fold', 'fold', 'pin'] },
  // A4: card copies of the same layouts (their scores hold these lines'
  // creases: tools/score-template.js).
  { id: 'f6-drop-card', line: 'l l l fh5a u u r r u u', events: ['fall', 'drop', 'pickup', 'unlock'] },
  { id: 'f6-twin-card', line: 'fh5a l u r r u l u u r', events: ['fall', 'fall', 'drop', 'drop', 'pickup', 'pickup', 'unlock', 'unlock'] },
  { id: 'f7-pocket-card', line: 'l l l fh6a fh4a u u l l l', events: ['fold', 'fold', 'pin'] },
  // The hall folds up and the top rows down: it rides them to you; the
  // bump sends it into the corner, where the opened void drops on it.
  { id: 'f9-crane-foil', line: 'fh2a fh6a fh4b d d fh5b fh5b fh5b', events: ['bump', 'fall', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // Two folds pile paper over the pen wall; walk in, bump it to the far
  // corner, and fold the voids down onto it.
  { id: 'f9-roost-foil', line: 'fh1b fh2b u r r d fh6b fh6b fh4b', events: ['bump', 'fall', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // B1, the Grand Mantis's arenas (each tip's line is its stored line; a
  // win at 1 HP is a line where its slash never hit you): step back off
  // its marked line, then fold along the cut onto it (tear); each hit
  // lays a fresh sheet; scored edges bring it back within reach.
  { id: 'f9-mantis', line: 'l u u d u fh4a l fv6a fv3b r fv4b fv1b fv4a', events: ['mark', 'cut', 'tear', 'damage', 'flee', 'sheet', 'sheet', 'death'], never: ['swat', 'parry'] },
  // Its cuts carry you over the wall row and back; after the first sheet
  // it hides in your old nook, and the hall folds down over the wall onto it.
  { id: 'f9-thicket', line: 'l l u d r fh5a r fh5b fh5a fh3a u u fh3b d u u fh6b u fh4b', events: ['cut', 'bump', 'parry', 'tear', 'damage', 'flee', 'sheet', 'sheet', 'death'], never: ['swat'] },
  // A3b: the middle rows fold down onto your side, then the top rows
  // after them: the thick exit lands on the emptied row in front of you.
  { id: 'f4-perch', line: 'l l l fh5a u fh4b fh2b u', events: ['fold', 'fold', 'fold'] },
  // The bottom row hems onto the next; the doubled row bridges the void
  // and leaves the key clear.
  { id: 'f5-hem', line: 'l fh5a fh4a u l l l u l u', events: ['fold', 'fold', 'pickup', 'unlock'] },
  // PR 109: bridge, step up, fold the bottom row over the lower wall.
  { id: 'f4-fence', line: 'fh2b u r fh5a d r r u r', events: ['fold', 'fold'] },
  // Bridge, walk under the lock, fold the key's row down onto it.
  { id: 'f6-postbox', line: 'r fh4a u r r fh1a r r', events: ['fold', 'fold', 'unlock'] },
);

for (const { id, line, events, never = [] } of TIP_LINES) {
  test(`template ${id}: the tip's line wins at 1 HP (${events.join(', ')})`, () => {
    const r = replay(createFloorState({ ...buildFloor(templateById(id)), hp: 1 }), line.split(' '));
    assert.deepEqual(r.refused, []);
    assert.equal(r.state.status, 'won');
    let s = createFloorState({ ...buildFloor(templateById(id)), hp: 1 });
    const seen = [];
    for (const code of line.split(' ')) {
      const step = act(s, decodeAction(code));
      s = step.state;
      seen.push(...step.events.map((e) => e.type));
    }
    for (const type of new Set(events)) {
      assert.ok(seen.filter((t) => t === type).length >= events.filter((t) => t === type).length, `${id}: ${type}`);
    }
    for (const type of never) assert.ok(!seen.includes(type), `${id}: no ${type}`);
  });
}

test('template f7-orchard: folding after the Blooms sprout carries their Mites over with you', () => {
  const s = createFloorState(buildFloor(templateById('f7-orchard')));
  const r = replay(s, ['w', 'w', 'w', 'fh5a']);
  const { w } = r.state.board;
  const mites = r.state.board.cells.map((c, i) => ({ top: c.layers[c.layers.length - 1], row: Math.floor(i / w) }))
    .filter(({ top }) => top && top.creature && top.creature.kind === 'mite');
  assert.equal(mites.length, 2);
  assert.ok(mites.every((m) => m.row <= 4), 'the Mites rode the fold up with you');
});

// 9h2: what the F1-2 tips say the paper carries, it carries.
test('templates f1-river, f1-ferry, f2-raft: you, the exit and the plate ride the fold', () => {
  const at = (id, line) => replay(createFloorState(buildFloor(templateById(id))), line.split(' ')).state;
  const where = (state) => { const p = findCreature(state.board, 'player'); return [p.col, p.row]; };
  const river = at('f1-river', 'u u u u fv2b');
  assert.deepEqual(where(river), [3, 0], 'you ride to the far bank');
  const ferry = at('f1-ferry', 'fh2b');
  assert.equal(topLayer(ferry.board, 2, 3).tile, TILE.EXIT, 'the exit lands in front of you');
  const raft = at('f2-raft', 'u u u u fv4a');
  assert.deepEqual(where(raft), [3, 0]);
  assert.equal(topLayer(raft.board, 3, 0).tile, TILE.PLATE, 'you rode over on the plate');
  assert.equal(topLayer(raft.board, 2, 0).tile, TILE.GATE_OPEN, 'and the gate beside you is open');
});

// 9h3: what the F3-5 tips say happens, happens.
test('template f3-locks: each key opens one lock, so either key alone is not enough', () => {
  const built = buildFloor(templateById('f3-locks'));
  for (const drop of [0, 1]) {
    let n = -1;
    const cells = built.board.cells.map((c) => ({ layers: c.layers.map((l) => (l.item && ++n === drop ? { ...l, item: null } : l)) }));
    const one = withDiagonals({ ...built, board: { ...built.board, cells } });
    assert.equal(cannotWin(one, PROOF), true, `without key ${drop}`);
  }
});

test('template f4-pen: the fold slides the Creaseling onto the plate in its pen, and it stays', () => {
  const s = replay(createFloorState(buildFloor(templateById('f4-pen'))), 'l l l l l fh5a u u'.split(' ')).state;
  assert.equal(topLayer(s.board, 0, 0).tile, TILE.PLATE);
  assert.equal(topLayer(s.board, 0, 0).creature.kind, 'creaseling');
  assert.equal(topLayer(s.board, 0, 3).tile, TILE.GATE_OPEN);
});

test('template f4-lift: the key\'s fold covers the plate, and lifting it back clears it', () => {
  const at = (line) => replay(createFloorState({ ...buildFloor(templateById('f4-lift')), hp: 1 }), line.split(' ')).state;
  const over = at('fh2b');
  assert.equal(topLayer(over.board, 2, 3).tile, TILE.FLOOR, 'the plate is under the flap');
  assert.equal(over.board.cells[3 * over.board.w + 2].layers[0].tile, TILE.PLATE);
  const lifted = at('fh2b u u l d l l d r r d fh2a');
  assert.equal(topLayer(lifted.board, 2, 3).tile, TILE.PLATE, 'the flap lifted off the plate');
  assert.equal(topLayer(lifted.board, 2, 2).tile, TILE.VOID, 'and off the void');
});

test('template f5-crossfire: bridging and walking up the far row gets you stung', () => {
  const r = replay(createFloorState({ ...buildFloor(templateById('f5-crossfire')), hp: 3 }), 'l fh5a u u u u'.split(' '));
  assert.ok(playerOf(r.state).hp < 3);
});

// 9h4: what the F8 tips say happens, happens.
test('template f8-twofold: one fold from the plate\'s side drops the Lockjaw and pens the Creaseling on the plate', () => {
  const at = (line) => replay(createFloorState(buildFloor(templateById('f8-twofold'))), line.split(' ')).state;
  const wrong = at('fh5a');
  assert.ok(!topLayer(wrong.board, 0, 0).creature, 'folded from the start column: no slide');
  assert.equal(topLayer(wrong.board, 4, 1).tile, TILE.GATE);
  const right = at('l l l fh5a');
  assert.equal(topLayer(right.board, 0, 0).creature.kind, 'creaseling');
  assert.equal(topLayer(right.board, 4, 1).tile, TILE.GATE_OPEN);
  assert.ok(!right.board.cells.some((c) => c.layers.some((l) => l.creature && l.creature.kind === 'lockjaw')), 'the Lockjaw dropped');
  const later = at('l l l fh5a r r r r u');
  assert.equal(topLayer(later.board, 0, 0).creature.kind, 'creaseling', 'penned, it stays on the plate');
});

test('template f8-paperweight: the Brute holds the plate as you reach the gate; a one-fold bridge is too early', () => {
  const built = buildFloor(templateById('f8-paperweight'));
  const s = replay(createFloorState(built), 'u l u r fh6a d fh4a u u'.split(' ')).state;
  assert.equal(topLayer(s.board, 5, 0).creature.kind, 'brute', 'the Brute is on the plate');
  assert.equal(topLayer(s.board, 2, 0).tile, TILE.GATE_OPEN);
  const quick = replay(createFloorState({ ...built, hp: 1 }), 'l u fh5a u u r u u'.split(' ')).state;
  assert.equal(quick.status, 'lost', 'it passed the plate, and reached you, first');
});

// 9h4: what the Crane arenas' tips say happens, happens.
test('template f9-roost: the Crane\'s first crease carries you over the wall into its pen', () => {
  const s = replay(createFloorState(buildFloor(templateById('f9-roost'))), 'w fv5a'.split(' ')).state;
  const p = findCreature(s.board, 'player');
  assert.deepEqual([p.col, p.row], [1, 3], 'on the pen wall\'s tile, now under paper');
  assert.equal(s.board.cells[3 * s.board.w + 1].layers[0].tile, TILE.WALL);
  assert.equal(topLayer(s.board, 1, 3).tile, TILE.FLOOR);
});

test('template f9-screen: the Crane rides the far rows to your side and back, then a bump sends it into the pocket under the void', () => {
  const down = replay(createFloorState(buildFloor(templateById('f9-screen'))), ['fh3b']).state;
  assert.ok(findCreature(down.board, 'crane-0').row > 3, 'it rode down past the screen');
  const s = replay(createFloorState(buildFloor(templateById('f9-screen'))), 'fh3b u l l fh3a l'.split(' ')).state;
  assert.equal(findCreature(s.board, 'player').row, 0, 'you rode back up with the flap');
  const c = findCreature(s.board, 'crane-0');
  assert.deepEqual([c.col, c.row], [5, 5]);
  assert.equal(topLayer(s.board, 5, 4).tile, TILE.VOID);
});

// A3, A4: every foil and card template is held to the 9h bar (a fair
// opening and a tip line).
test('foil and card templates: each has a fair opening and a tip line', () => {
  for (const t of FLOOR_TEMPLATES.filter((x) => x.material)) {
    assert.ok(FAIR_OPENINGS.includes(t.id), `${t.id}: fair opening`);
    assert.ok(TIP_LINES.some((x) => x.id === t.id), `${t.id}: tip line`);
  }
});

// A3b: a foil-only layout is one where foil changes the answer: as paper
// its shortest 1 HP line lifts a flap back (foil refuses it), and on foil
// another line wins (checkFloor proves that one).
test('foil-only templates: the shortest paper line lifts a flap', () => {
  const only = FLOOR_TEMPLATES.filter((t) => t.material === 'foil' && !t.layout);
  assert.ok(only.length >= 2);
  for (const t of only) {
    for (const variant of allVariants(t)) {
      const built = buildFloor(t, variant);
      const r = solve(createFloorState({ ...built, rules: {}, hp: 1, maxHp: 1 }), PROOF);
      assert.ok(r.solvable, `${t.id}: wins as paper`);
      const onFoil = replay(createFloorState({ ...built, hp: 1, maxHp: 1 }), r.actions);
      assert.ok(onFoil.refused.length > 0, `${t.id} ${variant.transform}: the paper line lifts`);
    }
  }
});
