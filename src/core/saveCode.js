// Save codes (playtest P6): a short code that moves a run to another
// device (Settings > Data). Pure; no DOM.
//
// A code holds the run as it was at the start of its current floor (or on
// its waiting relic offer): seed, spirit, floor, HP, relics, landings,
// floors cleared, fold kills (paper scraps), hint counts. Moves made on the floor are not in it, so
// the floor starts over on the other device, as Restart Floor would (no
// new power). The offer itself is not stored: it is rolled again from the
// seed, which gives the same relics.
//
// Format: 'FW-' then Crockford base32 (no I, L, O, U) in groups of four,
// e.g. FW-2ABC-DEFG-HJKM-NPQR. Reading is forgiving: case, spaces and
// dashes don't matter, O reads as 0 and I / L as 1, and the 'FW' prefix
// may be left off (a code's first character is never F). The bits, most
// significant first:
//
//   version 4 | seed 32 | spirit 3 | floor 4 | lastFloor 4 | hp 4 |
//   maxHp 4 | landings 3 | cleared 4 | offer 1 | clean 1 |
//   fold kills 6 (version 2+, capped at 63) |
//   open pool 1 (version 3+: 1 = the run offers every relic, a challenge
//   or daily run; 0 = the player's own unlocks, which are the loading
//   device's: decodeSaveCode's `pool`) |
//   relic count 5, then 6 per relic (CODE_RELICS index), in order taken |
//   rewinds 2 (version 4+: Rewind Charm uses left) |
//   daily 1 (version 5+: 1 = a daily run, then day 16 (days since
//   1970-01-01, core/daily.js dayNumber) and practice 1; its seed field
//   is 0, the seed being the day's date) |
//   endless 1 (version 6+: 1 = an endless run (core/endless.js), then
//   loop 5, gate 1 (on the loop screen), cleared at the win 4 and fold
//   kills at the win 6 (capped at 63); its cleared field is then the
//   floors cleared in this loop (floor - 1), the total being derived, and
//   its fold kills field counts those since the win; version 7+ then
//   adds twist count 4, 4 per twist (CODE_TWISTS index) in order taken,
//   and twist floors 10 (capped at 1023)) |
//   act 1 (version 8+: 1 = a Long Fold run (core/acts.js), then act 2 and
//   gate 1 (between acts: floor 1, its relic offer the between-acts one);
//   its cleared field is then the floors cleared in this act (floor - 1),
//   the total being derived) |
//   verb 2 (version 9+: the run's fold verb, CODE_VERBS index; 0 = none) |
//   grade 4 (version 10+: the run's grade, D7 core/grades.js; 0 = none;
//   never with daily or act) |
//   hint floors 4, then floor 4 + presses 6 each (capped at 63) |
//   CRC-10 of everything before it | zero padding to a whole character
//
// The CRC catches any one mistyped character and any swap of two
// neighbours. Only runs on a plain number seed (every saved run) have a
// code, and daily runs (version 5). Version 1 codes
// (no fold kills) still read, with 0 fold kills; version 1 and 2 codes
// (no pool bit) read as the loading device's own unlocks. Before version
// 4 no relic gave rewinds, so older codes read 0. Before version 5
// there were no daily runs, before version 6 no endless runs, before
// version 7 no twists (read: none held), before version 8 no Long Fold
// runs (read: a Short Run), before version 9 no fold verbs (read: none),
// before version 10 no grades (read: grade 0).
//
// Room to grow: 6 bits per relic index (64 relics) and a 5-bit relic
// count (31 held). Content past that takes a new version with wider
// fields; older versions keep reading as they are.

import {
  RUN_VERSION, BOSS_FLOOR, RELIC_POOL_ALL, rollOffer, runLength,
} from './run.js';
import { RELIC_DEFS } from './relics.js';
import { SPIRIT_DEFS } from './spirits.js';
import { templateFloors } from './floors.js';
import { isDailyDate, dayNumber, dateOfDay } from './daily.js';
import { FIRST_LOOP } from './endless.js';
import { TWIST_DEFS } from './twists.js';
import {
  ACT_COUNT, ACT_LENGTH, atActGate, clearedBefore, isLongRun,
} from './acts.js';
import { fieldsToCode, codeToBits, bitReader } from './codeBits.js';
import { VERBS } from './verbs.js';
import { MAX_GRADE, gradeOf } from './grades.js';

export const SAVE_CODE_VERSION = 10;

/**
 * Code order for spirits and relics. Append only: an id's position is
 * what codes store (0 = no spirit). tests check every def is listed.
 */
export const CODE_SPIRITS = Object.freeze([null, 'fox', 'frog', 'turtle', 'crab', 'heron']);
export const CODE_RELICS = Object.freeze([
  'extra-crease', 'thick-paper', 'recycled-crease', 'spring-crease', 'diagonal-crease',
  'paper-heart', 'laminate', 'soft-landing', 'folded-shield', 'mender', 'wax-coat',
  'master-key', 'paper-cut', 'heavy-stamp', 'origami-luck',
  'sharp-edge', 'echo-fold', 'crease-trap', 'pocket-fold', 'sticky-tape', 'scouts-eye', 'lucky-scrap',
  'compass', 'rewind-charm', 'blotting-paper', 'wet-ink',
]);

/** Code order for endless twists (core/twists.js). Append only. */
export const CODE_TWISTS = Object.freeze([
  'brittle-paper', 'no-rest', 'glass-heart', 'lean-offers', 'sharp-teeth', 'quiet-spirits', 'swarm', 'foil',
]);
const MAX_TWIST_FLOORS = 1023;

/** Code order for fold verbs (core/verbs.js; D5). Append only: 0 = none. */
export const CODE_VERBS = Object.freeze([null, 'tuck', 'flip', 'pleat']);

const PREFIX = 'FW';
const MAX_HINTS = 63;
const MAX_FOLD_KILLS = 63;

/** Whether `seed` is a plain run seed: a whole number below 2^32, no leading zeros. */
export function isCodeSeed(seed) {
  return typeof seed === 'string' && /^(0|[1-9]\d{0,9})$/.test(seed) && Number(seed) < 2 ** 32;
}

/** The save code for `run` (a RunState still being played), or null if it has none. */
export function encodeSaveCode(run) {
  if (!run || run.status !== 'playing') return null;
  const daily = isDailyDate(run.daily) && run.seed === run.daily;
  if (!daily && !isCodeSeed(run.seed)) return null;
  const spirit = CODE_SPIRITS.indexOf(run.spirit ?? null);
  const relics = run.relics.map((id) => CODE_RELICS.indexOf(id));
  const hints = Object.entries(run.hints || {})
    .map(([floor, n]) => [Number(floor), Math.min(MAX_HINTS, n)])
    .filter(([floor, n]) => n > 0 && floor >= 1 && floor < 16);
  const { endless } = run;
  const won = endless && endless.won;
  // An endless run's totals are derived from its loop (toRun); its fields
  // hold the floors cleared this loop and the fold kills since the win.
  const act = isLongRun(run) ? run.act : null;
  const cleared = endless || act ? run.floor - 1 : run.cleared;
  if (act && (endless || daily || run.cleared !== clearedBefore(act.act, run.floor))) return null;
  const grade = gradeOf(run);
  if (grade && (daily || act)) return null;
  const kills = (run.foldKills || 0) - (won ? won.foldKills : 0);
  if (endless && run.cleared !== won.cleared + (endless.loop - FIRST_LOOP) * run.lastFloor + run.floor - 1) return null;
  const fields = [
    [SAVE_CODE_VERSION, 4], [daily ? 0 : Number(run.seed), 32], [spirit, 3], [run.floor, 4], [run.lastFloor, 4],
    [run.hp, 4], [run.maxHp, 4], [run.landings || 0, 3], [cleared, 4], [run.offer ? 1 : 0, 1],
    [run.clean ? 1 : 0, 1], [Math.min(MAX_FOLD_KILLS, kills), 6],
    [Array.isArray(run.pool) ? 0 : 1, 1], [relics.length, 5], ...relics.map((r) => [r, 6]),
    [run.rewinds || 0, 2],
    [daily ? 1 : 0, 1], ...(daily ? [[dayNumber(run.daily), 16], [run.practice ? 1 : 0, 1]] : []),
    [endless ? 1 : 0, 1],
    ...(endless ? [
      [endless.loop, 5], [endless.gate ? 1 : 0, 1], [won.cleared, 4], [Math.min(MAX_FOLD_KILLS, won.foldKills), 6],
      [endless.twists.length, 4], ...endless.twists.map((id) => [CODE_TWISTS.indexOf(id), 4]),
      [Math.min(MAX_TWIST_FLOORS, endless.twistFloors || 0), 10],
    ] : []),
    [act ? 1 : 0, 1], ...(act ? [[act.act, 2], [atActGate(run) ? 1 : 0, 1]] : []),
    [CODE_VERBS.indexOf(run.verb ?? null), 2],
    [grade, 4],
    [hints.length, 4], ...hints.flatMap(([floor, n]) => [[floor, 4], [n, 6]]),
  ];
  // Anything that doesn't fit (or is unknown) means no code, never a wrong one.
  return fieldsToCode(fields, PREFIX);
}

/**
 * Read a code back. Returns { ok: true, run } with a RunState ready to
 * save, or { ok: false, reason }: 'empty', 'format' (not a code: bad
 * characters or too short), 'check' (a typo: the check failed), 'version'
 * (made by a newer game) or 'data' (checks out, but this game can't play
 * it: an unknown relic, a floor it doesn't have). `pool` is the run's
 * relic pool unless the code says it offers every relic: the player's
 * own unlocks on this device (core/unlocks.js relicPool).
 */
export function decodeSaveCode(text, { floors = templateFloors(), pool = RELIC_POOL_ALL } = {}) {
  const { bits, reason } = codeToBits(text, PREFIX);
  if (!bits) return { ok: false, reason };
  const { read, check } = bitReader(bits);
  let f;
  try {
    const version = read(4);
    // A newer game's layout can't be read here, so not even checked.
    if (version < 1 || version > SAVE_CODE_VERSION) return { ok: false, reason: version > SAVE_CODE_VERSION ? 'version' : 'format' };
    f = {
      version, seed: read(32), spirit: read(3), floor: read(4), lastFloor: read(4), hp: read(4), maxHp: read(4),
      landings: read(3), cleared: read(4), offer: read(1), clean: read(1),
    };
    f.foldKills = version >= 2 ? read(6) : 0;
    f.pool = version >= 3 && read(1) ? RELIC_POOL_ALL : pool;
    f.relics = Array.from({ length: read(5) }, () => read(6));
    f.rewinds = version >= 4 ? read(2) : 0;
    f.daily = version >= 5 && read(1) ? { day: read(16), practice: read(1) } : null;
    f.endless = version >= 6 && read(1) ? {
      loop: read(5), gate: read(1), cleared: read(4), foldKills: read(6),
    } : null;
    if (f.endless) {
      f.endless.twists = version >= 7 ? Array.from({ length: read(4) }, () => read(4)) : [];
      f.endless.twistFloors = version >= 7 ? read(10) : 0;
    }
    f.act = version >= 8 && read(1) ? { act: read(2), gate: read(1) } : null;
    f.verb = version >= 9 ? read(2) : 0;
    f.grade = version >= 10 ? read(4) : 0;
    f.hints = Array.from({ length: read(4) }, () => [read(4), read(6)]);
    if (!check()) return { ok: false, reason: 'check' };
  } catch {
    return { ok: false, reason: 'format' };
  }
  const run = toRun(f, floors);
  return run ? { ok: true, run } : { ok: false, reason: 'data' };
}

/** The RunState a decoded code describes, or null if this game can't play it. */
function toRun(f, floors) {
  const spirit = CODE_SPIRITS[f.spirit];
  const relics = f.relics.map((r) => CODE_RELICS[r]);
  if (spirit === undefined || (spirit && !SPIRIT_DEFS[spirit])) return null;
  if (relics.some((id) => !id || !RELIC_DEFS[id]) || new Set(relics).size !== relics.length) return null;
  if (f.lastFloor < 1 || f.lastFloor > Math.min(BOSS_FLOOR, runLength(floors))) return null;
  if (f.floor < 1 || f.floor > f.lastFloor || f.cleared > f.floor - 1) return null;
  const a = f.act;
  // Between acts (Long Fold) the relic offer waits on floor 1.
  if (f.hp < 1 || f.hp > f.maxHp || (f.offer && f.floor < 2 && !(a && a.gate))) return null;
  if (a && (f.endless || f.daily || a.act < 1 || a.act > ACT_COUNT || f.lastFloor !== ACT_LENGTH
    || (a.gate && (a.act < 2 || f.floor !== 1)))) return null;
  const hints = {};
  for (const [floor, n] of f.hints) {
    if (floor < 1 || floor > f.lastFloor || !n || hints[floor]) return null;
    hints[floor] = n;
  }
  const daily = f.daily && dateOfDay(f.daily.day);
  if (f.daily && (f.seed || !isDailyDate(daily))) return null;
  const e = f.endless;
  if (e && (daily || f.lastFloor !== BOSS_FLOOR || e.loop < FIRST_LOOP || e.cleared > f.lastFloor
    || (e.gate && (f.floor !== 1 || f.offer)))) return null;
  const verb = CODE_VERBS[f.verb];
  if (verb === undefined || (verb && !VERBS[verb])) return null;
  if (f.grade > MAX_GRADE || (f.grade && (daily || a))) return null;
  const twists = e ? e.twists.map((t) => CODE_TWISTS[t]) : [];
  if (twists.some((id) => !id || !TWIST_DEFS[id]) || new Set(twists).size !== twists.length) return null;
  const run = {
    v: RUN_VERSION,
    seed: daily || String(f.seed),
    spirit,
    floor: f.floor,
    lastFloor: f.lastFloor,
    hp: f.hp,
    maxHp: f.maxHp,
    relics,
    pool: !daily && Array.isArray(f.pool) ? f.pool.slice() : RELIC_POOL_ALL,
    landings: f.landings,
    rewinds: f.rewinds,
    cleared: e ? e.cleared + (e.loop - FIRST_LOOP) * f.lastFloor + f.floor - 1 : a ? clearedBefore(a.act, f.floor) : f.cleared,
    foldKills: e ? e.foldKills + f.foldKills : f.foldKills,
    offer: null,
    clean: !!f.clean,
    ...(f.hints.length ? { hints } : {}),
    status: 'playing',
    cause: null,
    ...(daily ? { daily, practice: !!f.daily.practice } : {}),
    ...(e ? {
      endless: {
        loop: e.loop, twists, twistFloors: e.twistFloors, ...(e.gate ? { gate: true } : {}), won: { cleared: e.cleared, foldKills: e.foldKills },
      },
    } : {}),
    ...(a ? { act: { act: a.act, ...(a.gate ? { gate: true } : {}) } } : {}),
    ...(verb ? { verb } : {}),
    ...(f.grade ? { grade: f.grade } : {}),
  };
  // The offer waiting after the floor before this one (core/run.js
  // finishFloor), or between acts the one after the last act's boss.
  if (f.offer) run.offer = rollOffer(run, a && a.gate ? ACT_LENGTH : f.floor - 1);
  return run;
}
