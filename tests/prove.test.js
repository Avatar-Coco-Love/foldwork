import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  emptyLevel, encodeLevel, decodeLevel, checkLine,
} from '../src/core/level.js';
import {
  PROVE_CAPS, PROVE_WORDS, proveLevel, soundPar, levelStatus, reproveOutcome, parText, proveMessage, codeProblemText,
} from '../src/core/prove.js';
import { solve, PROGRESS_STEP } from '../src/core/solver.js';
import { createFloorState } from '../src/core/turn.js';
import { levelSetup } from '../src/core/level.js';
import { createLevelStore } from '../src/ui/levelStore.js';
import { readLevelLink, levelUrl, LEVEL_PARAM } from '../src/ui/share.js';
import { LOGIC_VERSION } from '../src/config.js';

/** The key row folds onto the lock (core/maps.js 'courier'): needs its one fold. */
function courier() {
  const level = emptyLevel(5, 5);
  const at = (col, row) => level.cells[row * 5 + col];
  for (const col of [0, 1, 3, 4]) at(col, 2).tile = 'wall';
  at(2, 2).tile = 'lock';
  at(2, 3).key = true;
  level.charges = 1;
  level.title = 'COURIER';
  return level;
}

/** The exit behind a wall of thick card, and no charges: no way through. */
function sealed() {
  const level = emptyLevel(4, 4);
  for (let col = 0; col < 4; col++) level.cells[4 + col] = { height: 3, tile: 'wall', key: false, creature: null };
  level.charges = 0;
  return level;
}

/** An open 7x7 board with charges and enemies: far more states than a small cap. */
function sprawling() {
  const level = emptyLevel(7, 7);
  level.charges = 9;
  for (const [i, kind] of [[8, 'mite'], [12, 'wasp'], [22, 'brute'], [26, 'mite']]) level.cells[i].creature = kind;
  for (const i of [3]) level.cells[i].tile = 'floor';
  level.cells[0].tile = 'exit';
  level.cells[7].tile = 'lock';
  level.cells[1].tile = 'lock';
  level.cells[40].key = true;
  return level;
}

test('prove: the editor caps are the floor proofs\' caps', () => {
  assert.deepEqual({ ...PROVE_CAPS }, { maxStates: 40000, maxTurns: 40 });
});

test('prove: a small level is won; its line survives the code and gives the par', () => {
  const level = courier();
  const out = proveLevel(level);
  assert.equal(out.status, 'won');
  assert.equal(out.level.logic, LOGIC_VERSION);
  assert.ok(out.level.line.length > 0 && out.level.line.every((c) => typeof c === 'string'));
  const read = decodeLevel(encodeLevel(out.level));
  assert.ok(read.ok);
  assert.deepEqual(read.level, out.level);
  const check = checkLine(read.level);
  assert.ok(check.won);
  assert.deepEqual(out.par, check.par);
  assert.equal(out.par.folds, 1);
  assert.equal(out.par.turns, out.level.line.length);
  assert.equal(parText(out.par), `1 fold, ${out.par.turns} turns`);
  assert.equal(parText({ folds: 0, turns: 1 }), '0 folds, 1 turn');
  // The level's own rules: the Frog's diagonals are tried.
  const frog = proveLevel({ ...level, spirit: 'frog' });
  assert.equal(frog.status, 'won');
  assert.ok(checkLine(frog.level).won);
});

test('prove: capped and unsolvable say so in words; a level that doesn\'t lint isn\'t tried', () => {
  const capped = proveLevel(sprawling(), { caps: { maxStates: 300, maxTurns: 40 } });
  assert.equal(capped.status, 'capped');
  assert.equal(PROVE_WORDS.capped, 'Too big for the solver: try fewer pieces or a smaller board');
  const stuck = proveLevel(sealed());
  assert.equal(stuck.status, 'unsolvable');
  assert.equal(PROVE_WORDS.unsolvable, 'No way to win yet');
  const noPlayer = emptyLevel();
  noPlayer.cells = noPlayer.cells.map((c) => ({ ...c, creature: null }));
  assert.equal(proveLevel(noPlayer).status, 'lint');
});

test('prove: a line the code can\'t carry is no proof', () => {
  const level = { ...courier(), line: ['u', 'fh1ap0'] }; // a pocket fold: levels have none
  assert.equal(encodeLevel(level), null);
  assert.equal(soundPar(level), null);
  assert.equal(soundPar({ ...courier(), line: ['u'] }), null, 'a line that doesn\'t win');
  assert.ok(soundPar(proveLevel(courier()).level));
});

test('solver: onProgress hears every PROGRESS_STEP states and changes nothing', () => {
  const start = createFloorState(levelSetup(sprawling()));
  const heard = [];
  const a = solve(start, { maxStates: 3500, onProgress: (n, max) => heard.push([n, max]) });
  const b = solve(start, { maxStates: 3500 });
  assert.deepEqual(heard, [[PROGRESS_STEP, 3500], [2 * PROGRESS_STEP, 3500], [3 * PROGRESS_STEP, 3500]]);
  assert.deepEqual(a, b);
});

test('prove worker: messages carry the id, progress, then one result', () => {
  const posts = [];
  proveMessage({ id: 7, level: courier() }, (m) => posts.push(m));
  const last = posts.pop();
  assert.equal(last.id, 7);
  assert.equal(last.result.status, 'won');
  assert.ok(posts.every((m) => m.id === 7 && m.progress && m.progress.max === PROVE_CAPS.maxStates));
  const broken = [];
  proveMessage({ id: 8, level: null }, (m) => broken.push(m));
  assert.deepEqual(broken, [{ id: 8, result: { status: 'lint', explored: 0 } }]);
  const thrown = [];
  proveMessage({ id: 9, level: { ...courier(), cells: null } }, (m) => thrown.push(m));
  assert.equal(thrown.length, 1);
  assert.ok(['lint', 'error'].includes(thrown[0].result.status));
});

test('versions: a current proof is ready; an older one whose line still wins is re-stamped', () => {
  const proven = proveLevel(courier()).level;
  const now = levelStatus(proven);
  assert.equal(now.status, 'ready');
  assert.equal(now.level, proven);
  const older = { ...proven, logic: LOGIC_VERSION - 1 };
  const st = levelStatus(older);
  assert.equal(st.status, 'ready');
  assert.equal(st.level.logic, LOGIC_VERSION);
  assert.deepEqual(st.level.line, proven.line);
  assert.deepEqual(st.par, checkLine(proven).par);
  // Faking a newer game instead: the same level is the older one.
  assert.equal(levelStatus(proven, LOGIC_VERSION + 1).level.logic, LOGIC_VERSION + 1);
  assert.equal(levelStatus(proven, LOGIC_VERSION - 1).status, 'newer');
});

test('versions: an older line that no longer wins is proven again, or made for an older game', () => {
  // Winnable: the solver finds a new line and par.
  const stale = { ...courier(), line: ['u', 'u'], logic: LOGIC_VERSION - 1 };
  const st = levelStatus(stale);
  assert.deepEqual(st, { status: 'prove', reason: 'older' });
  const out = reproveOutcome(st.reason, proveLevel(stale));
  assert.equal(out.status, 'ready');
  assert.equal(out.level.logic, LOGIC_VERSION);
  assert.ok(checkLine(out.level).won);
  // Not winnable now: made for an older version.
  const gone = { ...sealed(), line: ['u'], logic: LOGIC_VERSION - 1 };
  assert.equal(levelStatus(gone).status, 'prove');
  assert.deepEqual(reproveOutcome('older', proveLevel(gone)), { status: 'failed', text: 'Made for an older version of Foldwork' });
  assert.deepEqual(reproveOutcome('older', null), { status: 'failed', text: PROVE_WORDS.older });
  // Unproven levels are proven the same way; failing says why.
  assert.deepEqual(levelStatus(courier()), { status: 'prove', reason: 'unproven' });
  assert.deepEqual(reproveOutcome('unproven', proveLevel(sealed())), { status: 'failed', text: PROVE_WORDS.unsolvable });
  // A line that claims this version and doesn't win isn't a sound code.
  assert.deepEqual(levelStatus({ ...courier(), line: ['u'] }), { status: 'bad' });
});

test('?level= links: read strictly, with the words to show', () => {
  assert.equal(readLevelLink({}), null);
  assert.equal(readLevelLink(null), null);
  assert.deepEqual(readLevelLink({ [LEVEL_PARAM]: 'not a code' }), { ok: false, text: 'This level code doesn\'t read' });
  assert.deepEqual(readLevelLink({ [LEVEL_PARAM]: '' }), { ok: false, text: 'This level code doesn\'t read' });
  const proven = proveLevel(courier()).level;
  const code = encodeLevel(proven);
  const url = levelUrl(code, 'https://example.test/foldwork/');
  const params = Object.fromEntries(new URL(url).searchParams);
  assert.equal(params.level, code);
  const read = readLevelLink(params);
  assert.equal(read.ok, true);
  assert.deepEqual(read.level, proven);
  assert.equal(read.status.status, 'ready');
  // A typo (the CRC fails) never half-loads.
  const typo = code.slice(0, -2) + (code.endsWith('00') ? '11' : '00');
  assert.equal(readLevelLink({ level: typo }).ok, false);
  // Made by a newer game.
  const newer = encodeLevel({ ...proven, logic: LOGIC_VERSION + 1 });
  assert.deepEqual(readLevelLink({ level: newer }), { ok: false, text: 'Made for a newer Foldwork' });
  assert.equal(codeProblemText('version'), 'Made for a newer Foldwork');
  assert.equal(codeProblemText('check'), 'This level code doesn\'t read');
  // An older proof that needs the solver comes back for it.
  const old = readLevelLink({ level: encodeLevel({ ...proven, line: ['u', 'u'], logic: LOGIC_VERSION - 1 }) });
  assert.deepEqual(old.status, { status: 'prove', reason: 'older' });
});

test('saved levels: a proven level keeps its proof and lists as proven', () => {
  const data = new Map();
  const storage = { getItem: (k) => data.get(k) ?? null, setItem: (k, v) => data.set(k, String(v)) };
  const store = createLevelStore(storage);
  const proven = proveLevel(courier()).level;
  const { id } = store.save(null, proven);
  const again = createLevelStore(storage);
  assert.deepEqual(again.get(id), proven);
  const [entry] = again.list();
  assert.equal(entry.proven, true);
  assert.equal(levelStatus(entry.level).status, 'ready');
  const unproven = again.save(id, { ...proven, line: null });
  assert.equal(createLevelStore(storage).list()[0].proven, false);
  assert.equal(unproven.id, id);
});
