import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  emptyLevel, plainCell, lintLevel, levelSetup, encodeLevel, decodeLevel, checkLine, levelFromBuilt, cleanTitle,
  LEVEL_TILES, LEVEL_CREATURES, LEVEL_MAX, LINE_MAX, TITLE_MAX, TITLE_CHARS,
  LEVEL_CODE_VERSION, LEVEL_VERBS,
} from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import { codeToBits } from '../src/core/codeBits.js';
import { FLOOR_TEMPLATES, buildFloor, baseVariant, RUNTIME_SOLVE } from '../src/core/floors.js';
import { createFloorState } from '../src/core/turn.js';
import { solve } from '../src/core/solver.js';
import { encodeAction } from '../src/core/replay.js';
import { CREATURE_DEFS } from '../src/core/creatures.js';
import { SPIRIT_DEFS } from '../src/core/spirits.js';
import { encodeSaveCode } from '../src/core/saveCode.js';
import { createRun } from '../src/core/run.js';
import { LOGIC_VERSION } from '../src/config.js';

const CODE_CHARS = /^FL(-[0-9A-HJKMNP-TV-Z]{1,4})+$/;

/** A board as plain data with creatures by kind (ids depend on placement order). */
function snapshot(state) {
  return state.board.cells.map((c) => c.layers.map((l) => [l.tile, l.link ?? null, l.item ?? null,
    l.creature ? [l.creature.kind, l.creature.hp, l.creature.maxHp, l.creature.item ?? null] : null]));
}

/** Base variants of every template a level can hold (not the Crane's arenas). */
function templateLevels() {
  // Boss arenas aren't levels: no Great Crane (G) or Grand Mantis (N, B1).
  return FLOOR_TEMPLATES.filter((t) => !(t.enemies || []).some((g) => g.kind === 'crane') && !/[GN]/.test(t.rows.join('')))
    .map((t) => ({ t, built: buildFloor(t, baseVariant(t)) }));
}

/** A small proven level: fold the key row onto the lock (core/maps.js 'courier'). */
function courier() {
  const level = emptyLevel(5, 5);
  const at = (col, row) => level.cells[row * 5 + col];
  at(2, 0).tile = 'exit';
  for (const col of [0, 1, 3, 4]) at(col, 2).tile = 'wall';
  at(2, 2).tile = 'lock';
  at(2, 3).key = true;
  level.charges = 1;
  level.title = 'COURIER';
  const { actions, solvable } = solve(createFloorState(levelSetup(level)), RUNTIME_SOLVE);
  assert.ok(solvable);
  return { ...level, line: actions.map(encodeAction) };
}

test('level: every creature and spirit has a code slot; tiles cover the map legend', () => {
  for (const kind of Object.keys(CREATURE_DEFS)) {
    if (!CREATURE_DEFS[kind].boss) assert.ok(LEVEL_CREATURES.includes(kind), kind);
  }
  // Bosses are arena-only: no level can hold one (B1: the Mantis too).
  for (const kind of ['crane', 'mantis']) assert.ok(!LEVEL_CREATURES.includes(kind), kind);
  assert.ok(LEVEL_CREATURES.length <= 16, '4 bits (code version 2)');
  assert.deepEqual(LEVEL_CREATURES.slice(0, 8), [null, 'player', 'mite', 'wasp', 'brute', 'creaseling', 'lockjaw', 'bloom'], 'version 1 codes hold the first 8');
  assert.ok(LEVEL_TILES.length <= 16, '4 bits');
  assert.equal(new Set(LEVEL_TILES.map((t) => t.symbol)).size, LEVEL_TILES.length);
  assert.ok(TITLE_CHARS.length <= 64, '6 bits');
  for (const id of Object.keys(SPIRIT_DEFS)) assert.ok(encodeLevel({ ...emptyLevel(), spirit: id }), id);
});

test('level: an empty level lints clean, plays, and round-trips', () => {
  const level = emptyLevel();
  assert.deepEqual(lintLevel(level), []);
  const state = createFloorState(levelSetup(level));
  assert.equal(state.status, 'playing');
  const code = encodeLevel(level);
  assert.match(code, CODE_CHARS);
  assert.ok(code.replace(/-/g, '').length <= 22, code); // 20: 36 plain cells, 2 special
  assert.deepEqual(decodeLevel(code), { ok: true, level });
  assert.deepEqual(decodeLevel(code.toLowerCase().replace(/-/g, ' ').replace(/^fl/, '')), { ok: true, level }, 'forgiving read');
});

// Templates with paper under the top that isn't plain floor (a void
// stacked on void, a wall on a wall): a level's lower layers are always
// plain floor (docs/08-roadmap.md "2.0 design (D0)").
const NOT_LEVELS = ['f5-sink', 'f5-crossfire', 'f6-keyhole'];

test('level: every template base variant is a level that sets up the same floor and round-trips', () => {
  const levels = templateLevels();
  assert.ok(levels.length >= 30, `${levels.length}`);
  for (const { t, built } of levels) {
    const level = levelFromBuilt(built);
    if (NOT_LEVELS.includes(t.layout || t.id)) { // A3: a foil copy is its layout
      assert.equal(level, null, t.id);
      assert.ok(built.board.cells.some(({ layers }) => layers.slice(0, -1).some((l) => l.tile !== 'floor')), t.id);
      continue;
    }
    assert.ok(level, t.id);
    assert.deepEqual(lintLevel(level), [], t.id);
    const setup = levelSetup(level);
    assert.deepEqual(snapshot(createFloorState(setup)), snapshot(createFloorState(built)), t.id);
    assert.equal(setup.charges, built.charges, t.id);
    const back = decodeLevel(encodeLevel(level));
    assert.ok(back.ok, t.id);
    assert.deepEqual(back.level, level, t.id);
  }
});

test('level: a proven line replays, gives the par, and survives the code', () => {
  const level = courier();
  const check = checkLine(level);
  assert.ok(check.won);
  assert.deepEqual(check.par, { folds: 1, turns: check.state.turn });
  const code = encodeLevel(level);
  assert.ok(code.replace(/-/g, '').length <= 45, code); // 42 with a 7-letter title
  const back = decodeLevel(code);
  assert.deepEqual(back, { ok: true, level });
  assert.ok(checkLine(back.level).won);
  assert.ok(!checkLine({ ...level, line: null }).won, 'no line, no proof');
  assert.ok(!checkLine({ ...level, line: ['u', 'u', 'u'] }).won, 'a wrong line');
});

test('level: the spirit sets HP, charges and rules', () => {
  const fox = levelSetup({ ...emptyLevel(), spirit: 'fox', charges: 2 });
  assert.equal(fox.charges, 3);
  assert.equal(fox.hp, SPIRIT_DEFS.fox.hp);
  const frog = levelSetup({ ...emptyLevel(), spirit: 'frog' });
  assert.equal(frog.rules.diagonal, true);
  assert.equal(frog.maxHp, SPIRIT_DEFS.frog.hp);
  const turtle = levelSetup({ ...emptyLevel(), spirit: 'turtle' });
  assert.equal(turtle.rules.undoDepth, 2);
  const none = levelSetup(emptyLevel());
  assert.equal(none.hp, CREATURE_DEFS.player.hp);
  assert.equal(none.rules.diagonal, false);
  // A diagonal line codes and reads back (index past a 4-bit straight line).
  const level = { ...emptyLevel(7, 7), spirit: 'frog', line: ['fd11a', 'fa1b', 'u'] };
  assert.deepEqual(decodeLevel(encodeLevel(level)).level.line, level.line);
});

test('level: lint says what is wrong, in words', () => {
  const codes = (level) => lintLevel(level).map((p) => p.code);
  const base = emptyLevel(4, 4);
  const edit = (fn) => {
    const level = structuredClone(base);
    fn(level.cells);
    return level;
  };
  assert.deepEqual(codes(edit((c) => { c[14].creature = null; })), ['no-player']);
  assert.deepEqual(codes(edit((c) => { c[0].creature = 'player'; })), ['players']);
  assert.deepEqual(codes(edit((c) => { c[2].tile = 'floor'; })), ['no-exit']);
  assert.deepEqual(codes(edit((c) => { c[5].tile = 'gate-b'; c[6].tile = 'plate-1'; })), ['gate-plate']);
  assert.deepEqual(codes(edit((c) => { c[5].tile = 'gate-b'; c[6].tile = 'plate-2'; })), []);
  assert.deepEqual(codes(edit((c) => { c[14].tile = 'void'; })), ['creature-footing']);
  assert.deepEqual(codes(edit((c) => { c[5].tile = 'wall'; c[5].creature = 'mite'; })), ['creature-footing']);
  assert.deepEqual(codes(edit((c) => { c[14].tile = 'exit'; })), ['player-exit']);
  assert.deepEqual(codes(edit((c) => { c[5].tile = 'lock'; c[5].key = true; })), ['key-footing']);
  for (const p of lintLevel(edit((c) => { c[14].tile = 'void'; }))) assert.match(p.text, /^[A-Z].*[.)]$/);
  assert.deepEqual(codes({ ...base, w: 8 }), ['shape']);
  assert.deepEqual(codes({ ...base, charges: 10 }), ['shape']);
  assert.deepEqual(codes({ ...base, spirit: 'owl' }), ['shape']);
  assert.deepEqual(codes({ ...base, title: 'lower' }), ['shape']);
  assert.deepEqual(codes(edit((c) => { c[3].height = 4; })), ['shape']);
  assert.deepEqual(codes(edit((c) => { c[3].creature = 'crane'; })), ['shape']);
  assert.equal(encodeLevel(edit((c) => { c[14].creature = null; })), null, 'no code for a level that does not lint');
  assert.throws(() => levelSetup(edit((c) => { c[14].creature = null; })), /Place the player/);
});

test('level: titles keep only what codes can hold', () => {
  assert.equal(cleanTitle("Don't fold, Mom! <b>"), "DON'T FOLD, MOM! B");
  assert.equal(cleanTitle('x'.repeat(30)).length, TITLE_MAX);
  const level = { ...emptyLevel(), title: cleanTitle("it's 2 easy?") };
  assert.equal(decodeLevel(encodeLevel(level)).level.title, "IT'S 2 EASY?");
});

test('level: bad codes are refused whole', () => {
  const code = encodeLevel(courier());
  assert.deepEqual(decodeLevel(''), { ok: false, reason: 'empty' });
  assert.equal(decodeLevel('FL-UUUU').reason, 'format');
  assert.equal(decodeLevel('FL-22').reason, 'format', 'too short');
  // Every single mistyped character fails the check (or the format).
  const chars = code.slice(3).replace(/-/g, '');
  for (let i = 0; i < chars.length; i++) {
    const swapped = chars[i] === '7' ? '8' : '7';
    const bad = decodeLevel(chars.slice(0, i) + swapped + chars.slice(i + 1));
    assert.ok(!bad.ok, `char ${i}`);
  }
  // A swap of two neighbours too (where they differ).
  for (let i = 0; i + 1 < chars.length; i++) {
    if (chars[i] === chars[i + 1]) continue;
    const bad = decodeLevel(chars.slice(0, i) + chars[i + 1] + chars[i] + chars.slice(i + 2));
    assert.ok(!bad.ok, `swap ${i}`);
  }
  assert.equal(decodeLevel(chars + '0').reason, 'check', 'extra padding');
  assert.equal(decodeLevel(chars.slice(0, -1)).ok, false, 'cut short');
  assert.ok(!decodeLevel(encodeSaveCode(createRun({ seed: '42' }))).ok, 'a save code is not a level code');
});

test('level: newer codes say so; out-of-range fields read as data', async () => {
  const { fieldsToCode } = await import('../src/core/codeBits.js');
  // A code version newer than this game's, or a newer LOGIC_VERSION.
  assert.equal(decodeLevel(fieldsToCode([[LEVEL_CODE_VERSION + 1, 4], [0, 60]], 'FL')).reason, 'version');
  const plain = (fields) => fieldsToCode([[1, 4], ...fields], 'FL');
  const header = (logic, charges = 3) => [[logic, 6], [0, 2], [0, 2], [charges, 4], [0, 3], [0, 5]];
  const cells = (special) => [...special, ...Array(16 - special.length / 5).fill([0, 1])];
  const player = [[1, 1], [0, 2], [0, 4], [0, 1], [1, 3]];
  const exit = [[1, 1], [0, 2], [4, 4], [0, 1], [0, 3]];
  const ok = plain([...header(LOGIC_VERSION), ...cells([...exit, ...player]), [0, 6]]);
  assert.ok(decodeLevel(ok).ok, 'the hand-built code reads');
  assert.equal(decodeLevel(plain([...header(LOGIC_VERSION + 1), ...cells([...exit, ...player]), [0, 6]])).reason, 'version');
  assert.equal(decodeLevel(plain([...header(LOGIC_VERSION, 12), ...cells([...exit, ...player]), [0, 6]])).reason, 'data', 'charges past 9');
  const bigTile = [[1, 1], [0, 2], [15, 4], [0, 1], [0, 3]];
  assert.equal(decodeLevel(plain([...header(LOGIC_VERSION), ...cells([...exit, ...player, ...bigTile]), [0, 6]])).reason, 'data', 'unknown tile');
  const tall = [[1, 1], [3, 2], [0, 4], [0, 1], [0, 3]];
  assert.equal(decodeLevel(plain([...header(LOGIC_VERSION), ...cells([...exit, ...player, ...tall]), [0, 6]])).reason, 'data', 'height 4');
  const lint = decodeLevel(plain([...header(LOGIC_VERSION), ...cells([...player]), [0, 6]]));
  assert.equal(lint.reason, 'data');
  assert.deepEqual(lint.problems.map((p) => p.code), ['no-exit']);
  const farFold = [[1, 6], [5, 3], [0, 2], [4, 4], [0, 1]]; // v4 on a 4-wide board
  assert.equal(decodeLevel(plain([...header(LOGIC_VERSION), ...cells([...exit, ...player]), ...farFold])).reason, 'data', 'a crease off the board');
});

test('level: the biggest level fits a code of known length', () => {
  const w = LEVEL_MAX;
  const level = emptyLevel(w, w);
  const kinds = LEVEL_CREATURES.filter((k) => k && k !== 'player');
  level.cells.forEach((c, i) => {
    c.height = 3;
    c.key = true;
    if (i !== 3 && i !== 45) c.creature = kinds[i % kinds.length];
  });
  level.cells[45].creature = 'player';
  level.charges = 9;
  level.spirit = 'heron';
  level.title = 'W'.repeat(TITLE_MAX);
  level.line = Array.from({ length: LINE_MAX }, (_, i) => (i % 2 ? 'fa11a' : 'fv6b'));
  assert.deepEqual(lintLevel(level), []);
  const code = encodeLevel(level);
  const chars = code.replace(/^FL-/, '').replace(/-/g, '').length;
  // A Moth needs code version 2 (4-bit creatures):
  // 146 header and title bits + 49 x 12 cell bits + 606 line bits + CRC 10 = 1350 bits.
  assert.equal(chars, Math.ceil(1350 / 5));
  assert.deepEqual(decodeLevel(code), { ok: true, level });
  assert.equal(encodeLevel({ ...level, line: [...level.line, 'u'] }), null, 'a line past the cap');
  assert.equal(encodeLevel({ ...level, line: ['k'] }), null, 'no code for a take-back');
  assert.equal(encodeLevel({ ...level, line: ['fv2bp4'] }), null, 'no code for a pocket fold');
  assert.deepEqual(plainCell(), { height: 1, tile: 'floor', key: false, creature: null });
});

// --- Fold verbs in levels (D6, VL1) ---------------------------------------

/** The verbs lesson's pleat board (core/lessons.js) as a level lending `verb`. */
function pleatLevel(verb) {
  const rows = ['...E.', '.o...', '.o...', 'o@o..'];
  const cell = (ch) => ({
    height: 1, tile: { E: 'exit', o: 'void' }[ch] || 'floor', key: false, creature: ch === '@' ? 'player' : null,
  });
  return {
    ...emptyLevel(5, 4), cells: rows.flatMap((r) => Array.from(r, cell)), charges: 1, title: 'PLEAT', verb,
  };
}

test('level: a fold verb is lent as rules.verb, once a floor', () => {
  const setup = levelSetup(pleatLevel('pleat'));
  assert.equal(setup.rules.verb, 'pleat');
  assert.equal(createFloorState(setup).uses.verb, 1);
  assert.equal(levelSetup(pleatLevel(null)).rules.verb, null);
  assert.deepEqual(lintLevel({ ...pleatLevel(null), verb: 'scissors' }).map((p) => p.code), ['shape']);
});

test('level: verb levels prove with the verb, and only with it', () => {
  const proof = proveLevel(pleatLevel('pleat'));
  assert.equal(proof.status, 'won');
  assert.ok(proof.level.line.some((code) => code.startsWith('f') && code.endsWith('l')), proof.level.line.join(' '));
  assert.equal(proveLevel(pleatLevel(null)).status, 'unsolvable');
});

test('level: code version 4 carries the verb and its folds; others keep their version', () => {
  const plain = encodeLevel(pleatLevel(null));
  assert.equal(decodeLevel(plain).level.verb, null);
  assert.equal(codeToBitsVersion(plain), 1, 'a level without a verb keeps its old code');
  const level = { ...pleatLevel('pleat'), line: ['fv2bl', 'r', 'u', 'u', 'u'] };
  assert.ok(checkLine(level).won);
  const code = encodeLevel(level);
  assert.equal(codeToBitsVersion(code), LEVEL_CODE_VERSION);
  const back = decodeLevel(code);
  assert.ok(back.ok, back.reason);
  assert.equal(back.level.verb, 'pleat');
  assert.deepEqual(back.level.line, level.line);
  assert.ok(checkLine(back.level).won);
  // A fold with another verb than the level's can't be written.
  assert.equal(encodeLevel({ ...level, line: ['fv2bt'] }), null);
  assert.equal(encodeLevel({ ...level, verb: null }), null, 'a verb fold needs the level to lend it');
  assert.equal(encodeLevel(level, { version: 3 }), null);
});

test('level: every verb round-trips', () => {
  for (const verb of LEVEL_VERBS) {
    const back = decodeLevel(encodeLevel(pleatLevel(verb)));
    assert.ok(back.ok);
    assert.equal(back.level.verb, verb);
  }
});

/** A level code's version field (its first 4 bits). */
function codeToBitsVersion(code) {
  const { bits } = codeToBits(code, 'FL');
  return parseInt(bits.slice(0, 4).join(''), 2);
}
