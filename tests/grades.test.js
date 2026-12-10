// Grades (D7a; docs/08-roadmap.md "Grades (D7)"): core/grades.js, a
// graded run's burdens as twists, the scraps line, meta.grade, save codes.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  GRADE_TWISTS, MAX_GRADE, gradeTwists, gradeOf, clampGrade, parseGrades, gradeOpen, raiseGrade, pickGrade, emptyGrades, canGrade,
} from '../src/core/grades.js';
import {
  TWIST_DEFS, twistsOf, endlessTwists, twistChoices, addTwist,
} from '../src/core/twists.js';
import {
  createRun, finishFloor, rollOffer, floorSetupFor, takeOffer, BOSS_FLOOR, OFFER_SIZE,
} from '../src/core/run.js';
import { enterEndless, beginLoop, loopTwists } from '../src/core/endless.js';
import { runScraps } from '../src/core/scraps.js';
import { createMeta, parseMeta } from '../src/core/meta.js';
import { recordRun, recordEndless, parseStats } from '../src/core/stats.js';
import {
  encodeSaveCode, decodeSaveCode, CODE_SPIRITS, CODE_TWISTS,
} from '../src/core/saveCode.js';
import { fieldsToCode } from '../src/core/codeBits.js';
import { generateFloor } from '../src/core/floors.js';
import { applyCheckedTwists, CHECKED_TWISTS, tableEntry } from '../src/core/twistCheck.js';
import { createFloorState, act } from '../src/core/turn.js';
import { solve } from '../src/core/solver.js';
import { spiritDef } from '../src/core/spirits.js';
import { createBoard } from '../src/core/board.js';
import { challengeUrl, challengeGrade } from '../src/ui/share.js';

const WON = { status: 'won', board: createBoard(3, 3) };
const won = (run, extra = {}) => ({ ...run, floor: BOSS_FLOOR, cleared: BOSS_FLOOR, status: 'won', ...extra });

test('grades: eight endless twists, cumulative, easiest first; the Crab skips Foil', () => {
  assert.equal(MAX_GRADE, 8);
  assert.deepEqual([...GRADE_TWISTS], [
    'brittle-paper', 'lean-offers', 'quiet-spirits', 'no-rest', 'swarm', 'sharp-teeth', 'glass-heart', 'foil',
  ]);
  for (const id of GRADE_TWISTS) assert.ok(TWIST_DEFS[id] && CODE_TWISTS.includes(id), id);
  assert.equal(new Set(GRADE_TWISTS).size, GRADE_TWISTS.length);
  for (let g = 0; g <= MAX_GRADE; g++) assert.deepEqual(gradeTwists(g, 'fox'), GRADE_TWISTS.slice(0, g));
  assert.equal(gradeTwists(8, 'crab').length, 7);
  assert.ok(!gradeTwists(8, 'crab').includes('foil'));
  assert.deepEqual(gradeTwists(12), GRADE_TWISTS.slice(), 'clamped to the top');
  assert.deepEqual([clampGrade('3'), clampGrade(-1), clampGrade(2.5), clampGrade('x'), clampGrade(null)], [3, 0, 0, 0, 0]);
});

test('grades: createRun keeps a grade on Short Runs only; Glass Heart at the start', () => {
  assert.equal('grade' in createRun({ seed: '1', spirit: 'fox' }), false, 'grade 0: no field');
  assert.equal(createRun({ seed: '1', spirit: 'fox', grade: 3 }).grade, 3);
  assert.equal(gradeOf(createRun({ seed: '1', grade: 3, daily: '2026-12-10' })), 0, 'never a daily');
  assert.equal(gradeOf(createRun({ seed: '1', grade: 3, long: true })), 0, 'never Long Fold');
  const hp = spiritDef('fox').hp;
  const g6 = createRun({ seed: '1', spirit: 'fox', grade: 6 });
  const g7 = createRun({ seed: '1', spirit: 'fox', grade: 7 });
  assert.deepEqual([g6.maxHp, g6.hp], [hp, hp]);
  assert.deepEqual([g7.maxHp, g7.hp], [hp - 1, hp - 1]);
});

test('grades: a graded run\'s rules, offers and clean heal match holding those twists in endless', () => {
  const graded = createRun({ seed: '55', spirit: 'fox', grade: 8 });
  assert.deepEqual(twistsOf(graded), GRADE_TWISTS.slice());
  assert.deepEqual(endlessTwists(graded), []);
  const loadout = {
    spirit: 'fox', relics: [], hp: graded.hp, maxHp: graded.maxHp, twists: GRADE_TWISTS.slice(),
  };
  const base = { board: createBoard(5, 5), player: { col: 2, row: 2 } };
  assert.deepEqual(floorSetupFor(graded, base).rules, floorSetupFor(loadout, base).rules);
  const rules = floorSetupFor(graded, base).rules;
  assert.deepEqual([rules.enemyDamage, rules.noHints], [1, true]);
  // A loadout recorded from the run (twistsOf) plus its grade reads no twist twice.
  assert.deepEqual(twistsOf({ ...loadout, grade: 8 }), GRADE_TWISTS.slice());
  // Offers: one fewer relic, no rest after floor 4.
  assert.equal(rollOffer(graded, 2).relics.length, OFFER_SIZE - 1);
  assert.equal(rollOffer(graded, 4).rest, false);
  assert.equal(rollOffer(createRun({ seed: '55', spirit: 'fox', grade: 3 }), 4).rest, true);
  // Brittle Paper: no clean heal.
  const hurt = { ...createRun({ seed: '55', spirit: 'fox', grade: 1 }), hp: 2, maxHp: 3 };
  assert.equal(finishFloor(hurt, WON).hp, 2);
  assert.equal(finishFloor({ ...hurt, grade: undefined }, WON).hp, 3);
});

test('grades: the scraps line pays each burden per floor cleared', () => {
  const run = { ...createRun({ seed: '9', spirit: 'fox', grade: 3 }), cleared: 4, status: 'lost' };
  const line = runScraps(run).lines.find((l) => l.id === 'grade');
  assert.deepEqual([line.label, line.count, line.each, line.amount], ['Grade 3 (per floor each)', 12, 2, 24]);
  assert.equal(runScraps({ ...run, grade: undefined }).lines.some((l) => l.id === 'grade'), false);
  // The Crab's grade 8 holds seven.
  const crab = { ...createRun({ seed: '9', spirit: 'crab', grade: 8 }), cleared: 2, status: 'lost' };
  assert.equal(runScraps(crab).lines.find((l) => l.id === 'grade').count, 14);
});

test('grades: endless after a graded win keeps the burdens; offers and twistFloors leave them out', () => {
  let run = enterEndless(won(createRun({ seed: '321', spirit: 'fox', grade: 2 })));
  assert.equal(run.grade, 2);
  for (let loop = 2; loop < 5; loop++) {
    for (const id of twistChoices(run, loop)) assert.ok(!gradeTwists(2).includes(id), id);
  }
  assert.equal(addTwist(run, 'brittle-paper'), run, 'a grade burden is already held');
  run = beginLoop(run, loopTwists(run)[0]);
  assert.equal(endlessTwists(run).length, 1);
  assert.equal(twistsOf(run).length, 3);
  run = finishFloor(run, WON);
  assert.equal(run.endless.twistFloors, 1, 'only the loop\'s own twist');
  const scraps = runScraps(run);
  assert.equal(scraps.lines.find((l) => l.id === 'twists').count, 1);
  assert.equal(scraps.lines.find((l) => l.id === 'grade').count, 2, 'two burdens, one floor since the win');
  // The endless stats' "Twists held" counts the loop's own.
  const meta = recordEndless(createMeta(), { ...run, status: 'lost' }, 0, 1);
  assert.equal(parseStats(meta.stats).endless.deepest.twists, 1);
  assert.equal(parseStats(meta.stats).endless.deepest.grade, 2);
  // A grade 8 run has nothing left to take.
  const top = enterEndless(won(createRun({ seed: '321', spirit: 'fox', grade: 8 })));
  assert.deepEqual(loopTwists(top), []);
  assert.equal(beginLoop(top).endless.gate, undefined);
});

test('grades: meta backfill from Crane wins; last clamped to open', () => {
  assert.deepEqual(createMeta().grade, emptyGrades());
  assert.equal(gradeOpen(createMeta()), 0);
  const old = { ...createMeta(), stats: { ...createMeta().stats, crane: 2 } };
  delete old.grade;
  assert.equal(gradeOpen(old), 1);
  assert.deepEqual(parseMeta(old).grade, { open: 1, last: 0, best: {} });
  assert.deepEqual(parseGrades({ open: 3, last: 7, best: { fox: 2, frog: 0, crab: 99 } }), { open: 3, last: 3, best: { fox: 2, crab: 8 } });
  assert.deepEqual(parseGrades('junk'), emptyGrades());
  assert.equal(pickGrade({ ...createMeta(), grade: { open: 2, last: 0, best: {} } }, 5).grade.last, 2);
});

test('grades: raiseGrade from a won Short Run at an open grade, capped at 8', () => {
  let meta = createMeta();
  const at = (grade, spirit = 'fox', extra = {}) => won(createRun({ seed: '7', spirit, grade }), extra);
  meta = raiseGrade(meta, at(0), BOSS_FLOOR);
  assert.equal(meta.grade.open, 1, 'the first Crane win opens grade 1');
  assert.deepEqual(meta.grade.best, {});
  meta = raiseGrade(meta, at(1), BOSS_FLOOR);
  assert.deepEqual([meta.grade.open, meta.grade.best.fox], [2, 1]);
  // A higher (challenge) grade: best kept, no rung skipped.
  const skip = raiseGrade(meta, at(5, 'frog'), BOSS_FLOOR);
  assert.deepEqual([skip.grade.open, skip.grade.best.frog], [2, 5]);
  // Not from a loss, a daily, a Long Fold or a short (dev) run.
  assert.equal(raiseGrade(meta, { ...at(2), status: 'lost' }, BOSS_FLOOR), meta);
  assert.equal(raiseGrade(meta, at(2, 'fox', { daily: '2026-12-10' }), BOSS_FLOOR), meta);
  assert.equal(raiseGrade(meta, at(2, 'fox', { act: { act: 3 } }), BOSS_FLOOR), meta);
  assert.equal(raiseGrade(meta, at(2, 'fox', { lastFloor: 5 }), BOSS_FLOOR), meta);
  // Capped at 8.
  const top = raiseGrade({ ...meta, grade: { open: 8, last: 8, best: {} } }, at(8, 'crab'), BOSS_FLOOR);
  assert.deepEqual([top.grade.open, top.grade.best.crab], [8, 8]);
  // A grade 0 win never lowers a best, and a lower win keeps the higher best.
  assert.equal(raiseGrade(skip, at(1, 'frog'), BOSS_FLOOR).grade.best.frog, 5);
});

test('grades: stats keep a run\'s grade and each spirit\'s highest grade won', () => {
  let meta = createMeta();
  meta = recordRun(meta, won(createRun({ seed: '1', spirit: 'heron', grade: 4 })), 'won', 10, 5);
  meta = recordRun(meta, { ...createRun({ seed: '2', spirit: 'heron', grade: 6 }), status: 'lost' }, 'lost', 3, 6);
  meta = recordRun(meta, won(createRun({ seed: '3', spirit: 'heron', grade: 2 })), 'won', 10, 7);
  const s = parseStats(meta.stats);
  assert.equal(s.spirits.heron.grade, 4);
  assert.deepEqual(s.recent.map((r) => r.grade), [2, 6, 4]);
  const plain = recordRun(createMeta(), won(createRun({ seed: '1', spirit: 'fox' })), 'won', 10, 5);
  assert.equal('grade' in parseStats(plain.stats).recent[0], false);
  assert.equal('grade' in parseStats(plain.stats).spirits.fox, false);
});

test('grades: save codes (version 10) round-trip each grade; version 9 codes read grade 0', () => {
  for (let g = 0; g <= MAX_GRADE; g++) {
    for (const spirit of ['fox', 'crab']) {
      const run = createRun({ seed: '8675309', spirit, grade: g });
      assert.deepEqual(decodeSaveCode(encodeSaveCode(run)), { ok: true, run }, `${spirit} grade ${g}`);
    }
  }
  // A graded run with an offer waiting rolls the same lean offer.
  const mid = finishFloor(createRun({ seed: '424242', spirit: 'frog', grade: 4 }), { ...WON, status: 'won' });
  assert.ok(mid.offer);
  assert.deepEqual(decodeSaveCode(encodeSaveCode(mid)), { ok: true, run: mid });
  // A version 9 code (no grade field) for a fresh fox run.
  const fox = createRun({ seed: '1234', spirit: 'fox' });
  const v9 = fieldsToCode([
    [9, 4], [1234, 32], [CODE_SPIRITS.indexOf('fox'), 3], [1, 4], [fox.lastFloor, 4], [fox.hp, 4], [fox.maxHp, 4],
    [0, 3], [0, 4], [0, 1], [0, 1], [0, 6], [1, 1], [0, 5], [0, 2], [0, 1], [0, 1], [0, 1], [0, 2], [0, 4],
  ], 'FW');
  assert.deepEqual(decodeSaveCode(v9), { ok: true, run: fox });
  // The CRC still catches one mistyped character.
  const bare = encodeSaveCode(createRun({ seed: '99', spirit: 'turtle', grade: 5 })).slice(3).replace(/-/g, '');
  const ALPHA = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
  for (let i = 0; i < bare.length; i++) {
    for (const ch of ALPHA) {
      if (ch === bare[i]) continue;
      assert.equal(decodeSaveCode(bare.slice(0, i) + ch + bare.slice(i + 1)).ok, false, `char ${i} as ${ch}`);
    }
  }
});

test('grades: a challenge link carries its grade (absent: 0)', () => {
  const base = 'https://example.com/foldwork/';
  assert.equal(challengeUrl('42', base), `${base}?challenge=42`);
  assert.equal(challengeUrl('42', base, 5), `${base}?challenge=42&grade=5`);
  assert.deepEqual([challengeGrade({ challenge: '42', grade: '5' }), challengeGrade({ challenge: '42' }), challengeGrade({ grade: '99' })], [5, 0, 8]);
});

test('grades: a scripted grade 8 run replays to the same end state; checked burdens come from the twist table', () => {
  const play = () => {
    let run = createRun({ seed: '20261210', spirit: 'fox', grade: 8 });
    const checks = [];
    for (let i = 0; i < 2; i++) {
      if (run.offer) run = takeOffer(run, run.offer.relics[0] ?? (run.offer.rest ? 'rest' : null));
      const { setup: base, info } = generateFloor(run.floor, run.seed);
      const { setup, checked } = applyCheckedTwists(floorSetupFor(run, base), twistsOf(run), info);
      assert.ok(tableEntry(info.templateId, info.variant), `${info.templateId} is in the twist table`);
      checks.push(checked);
      let s = createFloorState(setup);
      const { actions } = solve(s);
      assert.ok(actions && actions.length, `floor ${run.floor} solved`);
      for (const a of actions) s = act(s, a).state;
      assert.equal(s.status, 'won');
      run = finishFloor(run, s);
    }
    return { run, checks };
  };
  const a = play();
  assert.deepEqual(a, play());
  assert.equal(a.run.cleared, 2);
  // Swarm and Foil are both held: each floor has them on or says they're off.
  for (const c of a.checks) assert.equal(!!c.swarm + c.foil + c.off.length >= 2, true, JSON.stringify(c));
  assert.ok(CHECKED_TWISTS.every((id) => GRADE_TWISTS.includes(id)));
});

// --- D7b: the picker, the summary, How to Play, Privacy ---

test('grade picker: burdens as glyph + name per rung; Foil names the Crab; grade 0 is plain', async () => {
  const { gradeLines, gradeLabel, PLAIN_GRADE } = await import('../src/ui/gradePicker.js');
  assert.deepEqual(gradeLines(0), []);
  const lines = gradeLines(MAX_GRADE);
  assert.deepEqual(lines.map((l) => l.id), GRADE_TWISTS);
  assert.deepEqual(lines.map((l) => l.rung), GRADE_TWISTS.map((_, i) => i + 1));
  for (const l of lines) {
    assert.ok(l.glyph && l.name, `${l.id}: a glyph and a name (shape and text, never color)`);
  }
  assert.equal(lines.find((l) => l.id === 'foil').skips, 'Foil: not for the Crab (its perk)');
  assert.ok(lines.filter((l) => l.id !== 'foil').every((l) => l.skips === null));
  assert.equal(gradeLabel(0), `Grade 0. ${PLAIN_GRADE}.`);
  assert.equal(gradeLabel(2), 'Grade 2: Brittle Paper, Lean Offers.');
});

test('grade picker: steps stay within 0..open; Left/Right and -/+ keys step', async () => {
  const { stepGrade, gradeKeyStep } = await import('../src/ui/gradePicker.js');
  assert.equal(stepGrade(0, -1, 3), 0);
  assert.equal(stepGrade(2, 1, 3), 3);
  assert.equal(stepGrade(3, 1, 3), 3);
  assert.equal(stepGrade(5, 0, 3), 3, 'a remembered grade above open clamps');
  assert.equal(stepGrade(1, -1, 0), 0, 'nothing open: grade 0 only');
  assert.equal(stepGrade(8, 1, 8), 8);
  for (const k of ['ArrowLeft', '-']) assert.equal(gradeKeyStep(k), -1);
  for (const k of ['ArrowRight', '+', '=']) assert.equal(gradeKeyStep(k), 1);
  for (const k of ['1', 'Enter', 'ArrowUp', 'Escape']) assert.equal(gradeKeyStep(k), 0, `${k} does not step (number keys pick spirits)`);
});

test('grade picker: shown only for Short Runs with grade 1 open', () => {
  assert.equal(gradeOpen(createMeta()), 0, 'a new player has no picker');
  assert.equal(gradeOpen(pickGrade({ ...createMeta(), grade: { open: 2, last: 0, best: {} } }, 2)), 2);
  assert.equal(canGrade({ daily: '2026-12-10' }), false);
  assert.equal(canGrade({ long: true }), false);
  assert.equal(canGrade({}), true);
});

test('grade picker: the 44 px stepper buttons in the stylesheet', async () => {
  const { readFile } = await import('node:fs/promises');
  const css = await readFile(new URL('../css/style.css', import.meta.url), 'utf8');
  const rule = css.match(/\.grade-step \{([^}]*)\}/);
  assert.ok(rule, '.grade-step rule');
  assert.match(rule[1], /min-width: 44px/);
  assert.match(rule[1], /min-height: 44px/);
});

test('grades: the summary shows a graded run\'s grade and a newly open grade', async () => {
  const { runSummary } = await import('../src/core/summary.js');
  const run = { ...createRun({ seed: 's', spirit: 'crab', grade: 8 }), status: 'won', cleared: 10, floor: BOSS_FLOOR };
  const earned = runScraps(run);
  const sum = runSummary(run, {
    earned, total: 50, banked: true, gradeOpened: 3,
  });
  const row = sum.rows.find((r) => r.id === 'grade');
  assert.ok(row.value.startsWith('8: Brittle Paper'));
  assert.ok(!row.value.includes('Foil'), 'the Crab carries no Foil');
  assert.equal(sum.rows.find((r) => r.id === 'grade-opened').value, 'Grade 3 is open: pick it on the spirit screen');
  const plain = runSummary({ ...createRun({ seed: 's' }), status: 'won', cleared: 10, floor: BOSS_FLOOR }, { earned, total: 50, banked: true });
  assert.ok(!plain.rows.some((r) => r.id === 'grade' || r.id === 'grade-opened'));
});

test('grades: How to Play and the Privacy page name grades', async () => {
  const { HOWTO_MODES } = await import('../src/ui/screens.js');
  const { PRIVACY_SECTIONS } = await import('../src/ui/privacy.js');
  const i = HOWTO_MODES.findIndex((m) => m.title === 'Grades');
  assert.ok(i > 0 && HOWTO_MODES[i - 1].title === 'Keep folding', 'Grades follows Keep folding');
  assert.match(HOWTO_MODES[i].text, /burden/);
  assert.ok(PRIVACY_SECTIONS.flatMap((s) => s.paras).join(' ').includes('the grade a Short Run was played at'));
});
