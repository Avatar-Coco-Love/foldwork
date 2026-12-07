// Levels (2.0, L1): a hand-made puzzle as plain data, its lint, its
// floor setup and its level code. Pure; no DOM. Design: docs/08-roadmap.md
// "2.0 design (D0)", OPEN-QUESTIONS "Level editor design".
//
//   Level = { w, h, cells, charges, spirit, title, line, logic, material, scores, verb }
//     w, h     4-7 each
//     cells    w*h Cells, row-major
//     charges  fold charges, 0-9 (a spirit's setup hook may add to them:
//              the Fox's +1)
//     spirit   null or a SPIRIT_DEFS id: its HP and rules apply (a Frog
//              level is played, and proven, with diagonal creases)
//     title    up to TITLE_MAX characters from TITLE_CHARS
//     line     null (not proven) or the proof's winning line, as replay
//              codes (core/replay.js): replaying it is the check, and it
//              gives the par (levelPar)
//     logic    the LOGIC_VERSION the line was proven under (codes carry
//              it; L3 re-proves a level from an older one)
//     material optional (absent: 'paper'): a LEVEL_MATERIALS id (2.9, X1;
//              core/materials.js)
//     scores   optional: card's scored lines, score keys ('v3', 'd5') in
//              allScores order; ignored on other materials
//     verb     optional (absent or null: none): a fold verb the level
//              lends (D6, VL1; a LEVEL_VERBS id), as rules.verb, once a
//              floor like a run's (core/verbs.js)
//   Cell = { height, tile, key, creature }
//     height    1-3 layers of paper; the lower ones are plain floor
//     tile      the top layer: a LEVEL_TILES id
//     key       a key lies on the top layer
//     creature  null, 'player' or an enemy kind in LEVEL_CREATURES
//
// Level codes: 'FL-' then Crockford base32 in groups of four, read as
// forgivingly as save codes (core/codeBits.js). The bits, most
// significant first:
//
//   version 4 | LOGIC_VERSION 6 | w-4 2 | h-4 2 | charges 4 | spirit 3
//   (CODE_SPIRITS index) | title length 5, then 6 per character
//   (TITLE_CHARS index) | from code version 3: material 2
//   (LEVEL_MATERIALS index), and for card a score count 6 then per score
//   axis 2 (FOLD_AXES index), index 4 | from code version 4: verb 2
//   (LEVEL_VERBS index + 1; 0 = none) | per cell, row-major: special 1 (0 = height 1
//   floor with nothing on it), then height-1 2, tile 4 (LEVEL_TILES
//   index), key 1, creature 3 (LEVEL_CREATURES index; 4 from code
//   version 2) | line length 6 (0 = not proven), then per action 3
//   (LINE_ACTIONS index); a fold adds axis 2 (FOLD_AXES index), index 4,
//   side 1 (1 = after), and from code version 4 verb 1 (1 = the level's
//   verb) | CRC-10 | zero padding to a whole character.
//
// Code versions (CREATURE_BITS): 1 has 3-bit creatures (the first 8
// LEVEL_CREATURES), 2 (2.6, M1) 4-bit ones, 3 (2.9, X1) adds the material
// and scores, 4 (3.8, VL1) the fold verb. encodeLevel writes the oldest
// version that holds the level,
// so a paper level without a newer creature keeps its version 1 code (and
// its puzzleKey, and older games still read it); decodeLevel reads all.
//
// Decoding is strict: every field in range, the CRC, and the lint. A code
// that fails any of them is refused whole, never half-loaded.

import { createBoard, createLayer, getCell } from './board.js';
import { TILE, ITEM, tileDef } from './tiles.js';
import { AXES, VERB_DEFS } from './fold.js';
import { creatureDef } from './creatures.js';
import { spiritDef, spiritHook, isSpirit } from './spirits.js';
import { DEFAULT_RULES, createFloorState } from './turn.js';
import { encodeAction, decodeAction, replay } from './replay.js';
import { CODE_SPIRITS } from './saveCode.js';
import {
  DEFAULT_MATERIAL, materialDef, materialRules, parseScore, scoreFits, sortScores,
} from './materials.js';
import {
  fieldsToCode, codeToBits, bitReader, endsWithCrc,
} from './codeBits.js';
import { LOGIC_VERSION } from '../config.js';

/** The newest level code version (decodeLevel reads it and every older one). */
export const LEVEL_CODE_VERSION = 4;
/** Bits per cell creature, by level code version. */
const CREATURE_BITS = Object.freeze({ 1: 3, 2: 4, 3: 4, 4: 4 });
/** The first code version with a material field. */
const MATERIAL_VERSION = 3;
/** The first code version with a fold verb (D6, VL1). */
const VERB_VERSION = 4;

/** Fold verbs a level can lend, in code order (append only; 2 bits, 0 = none). */
export const LEVEL_VERBS = Object.freeze(['tuck', 'flip', 'pleat'].filter((id) => VERB_DEFS[id]));

/** Materials a level can be made of, in code order (append only; 2 bits). */
export const LEVEL_MATERIALS = Object.freeze(['paper', 'foil', 'card']);
export const LEVEL_PREFIX = 'FL';
export const LEVEL_MIN = 4;
export const LEVEL_MAX = 7;
export const MAX_HEIGHT = 3;
export const MAX_CHARGES = 9;
export const TITLE_MAX = 20;
export const LINE_MAX = 60;
/** What a title can hold (6 bits each). Shown as text, never as markup. */
export const TITLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789 -'!?.,";

/**
 * Top tiles a level can use, in code order (append only: the index is
 * what codes store; 4 bits, room for 16). `symbol` is the map letter
 * (core/maps.js MAP_LEGEND), which the editor's keyboard reuses.
 */
export const LEVEL_TILES = Object.freeze([
  { id: 'floor', tile: TILE.FLOOR, symbol: '.' },
  { id: 'wall', tile: TILE.WALL, symbol: '#' },
  { id: 'void', tile: TILE.VOID, symbol: 'o' },
  { id: 'lock', tile: TILE.LOCK, symbol: 'L' },
  { id: 'exit', tile: TILE.EXIT, symbol: 'E' },
  { id: 'plate-1', tile: TILE.PLATE, link: 1, symbol: '1' },
  { id: 'plate-2', tile: TILE.PLATE, link: 2, symbol: '2' },
  { id: 'plate-3', tile: TILE.PLATE, link: 3, symbol: '3' },
  { id: 'gate-a', tile: TILE.GATE, link: 1, symbol: 'a' },
  { id: 'gate-b', tile: TILE.GATE, link: 2, symbol: 'b' },
  { id: 'gate-c', tile: TILE.GATE, link: 3, symbol: 'c' },
  { id: 'ink', tile: TILE.INK, symbol: 'i' }, // 2.1 (T1)
  { id: 'tack', tile: TILE.TACK, symbol: 'h' }, // 2.2 (T2)
].map(Object.freeze));
const TILE_BY_ID = Object.fromEntries(LEVEL_TILES.map((t) => [t.id, t]));

/**
 * Creatures a level can place, in code order (append only; 4 bits from
 * code version 2, 9 used: version 1 codes hold the first 8). No Great
 * Crane or Grand Mantis: their arenas and phases are boss-only.
 */
export const LEVEL_CREATURES = Object.freeze([null, 'player', 'mite', 'wasp', 'brute', 'creaseling', 'lockjaw', 'bloom', 'moth']);

/** The oldest code version that holds `level`: its creatures, and its material if not paper. */
function codeVersionFor(level) {
  const top = Math.max(0, ...level.cells.map((c) => LEVEL_CREATURES.indexOf(c.creature)));
  const min = verbOfLevel(level) ? VERB_VERSION : materialOf(level) === DEFAULT_MATERIAL ? 1 : MATERIAL_VERSION;
  return Object.keys(CREATURE_BITS).map(Number).find((v) => v >= min && top < 2 ** CREATURE_BITS[v]);
}

/** A level's fold verb (a LEVEL_VERBS id), or null for none. */
export function verbOfLevel(level) {
  return level.verb ?? null;
}

/** A level's material id ('paper' when it has none). */
export function materialOf(level) {
  return level.material ?? DEFAULT_MATERIAL;
}

/** The scores that count: card's, sorted; [] on any other material. */
export function levelScores(level) {
  return materialDef(materialOf(level)).scored ? sortScores(level.scores, level.w, level.h) : [];
}

/** Line action codes in code order: moves, wait, fold, undo. */
const LINE_ACTIONS = Object.freeze(['u', 'd', 'l', 'r', 'w', 'f', 'z']);
const FOLD_AXES = Object.freeze(['v', 'h', 'd', 'a']);

/** A height-1 floor cell with nothing on it (codes store it in 1 bit). */
export function plainCell() {
  return { height: 1, tile: 'floor', key: false, creature: null };
}

export function isPlainCell(cell) {
  return cell.height === 1 && cell.tile === 'floor' && !cell.key && !cell.creature;
}

/** A fresh w x h level: plain floor, the player bottom-centre, an exit top-centre. */
export function emptyLevel(w = 6, h = 6) {
  const cells = Array.from({ length: w * h }, plainCell);
  const mid = Math.floor(w / 2);
  cells[mid].tile = 'exit';
  cells[(h - 1) * w + mid].creature = 'player';
  return {
    w, h, cells, charges: 3, spirit: null, title: '', line: null, logic: LOGIC_VERSION, material: DEFAULT_MATERIAL, scores: [],
    verb: null,
  };
}

/** `text` made into a title: upper case, only TITLE_CHARS, at most TITLE_MAX long. */
export function cleanTitle(text) {
  return Array.from(String(text ?? '').toUpperCase()).filter((ch) => TITLE_CHARS.includes(ch)).join('')
    .slice(0, TITLE_MAX);
}

/** Whether a creature can stand, or a key lie, on top tile `id` (a LEVEL_TILES id). */
export function footingTile(id) {
  const def = tileDef(TILE_BY_ID[id].tile);
  return def.walkable && !def.hole;
}

const cellName = (i, w) => `row ${Math.floor(i / w) + 1}, column ${(i % w) + 1}`;

/**
 * What stops `level` from being played, as [{ code, text }] (empty: none).
 * `text` says it in words for the editor. Shape problems (a field out of
 * range) come first and end the list.
 */
export function lintLevel(level) {
  const shape = shapeProblem(level);
  if (shape) return [{ code: 'shape', text: shape }];
  const out = [];
  const { w, cells } = level;
  const players = cells.filter((c) => c.creature === 'player').length;
  if (players === 0) out.push({ code: 'no-player', text: 'Place the player.' });
  if (players > 1) out.push({ code: 'players', text: 'Place only one player.' });
  if (!cells.some((c) => c.tile === 'exit')) out.push({ code: 'no-exit', text: 'Add an exit.' });
  if (materialDef(materialOf(level)).scored && !levelScores(level).length) {
    out.push({ code: 'no-scores', text: 'Card folds only on scored lines: score at least one.' });
  }
  for (const t of LEVEL_TILES.filter((d) => d.tile === TILE.GATE)) {
    if (cells.some((c) => c.tile === t.id)
      && !cells.some((c) => TILE_BY_ID[c.tile].tile === TILE.PLATE && TILE_BY_ID[c.tile].link === t.link)) {
      out.push({ code: 'gate-plate', text: `Gate ${t.symbol.toUpperCase()} needs a plate ${t.link} to open it.` });
    }
  }
  cells.forEach((c, i) => {
    if (c.creature && !footingTile(c.tile)) {
      const who = c.creature === 'player' ? 'The player' : creatureDef(c.creature).name;
      out.push({ code: 'creature-footing', text: `${who} needs floor to stand on (${cellName(i, w)}).` });
    }
    if (c.creature === 'player' && c.tile === 'exit') {
      out.push({ code: 'player-exit', text: `The player can't start on the exit (${cellName(i, w)}).` });
    }
    if (c.key && !footingTile(c.tile)) out.push({ code: 'key-footing', text: `A key needs floor to lie on (${cellName(i, w)}).` });
  });
  return out;
}

/** The first shape problem (a field out of range or of the wrong type), or null. */
function shapeProblem(level) {
  if (!level || typeof level !== 'object') return 'Not a level.';
  const { w, h, cells } = level;
  const size = (n) => Number.isInteger(n) && n >= LEVEL_MIN && n <= LEVEL_MAX;
  if (!size(w) || !size(h)) return `The board must be ${LEVEL_MIN} to ${LEVEL_MAX} cells each way.`;
  if (!Array.isArray(cells) || cells.length !== w * h) return 'The cells don\'t match the board size.';
  for (const c of cells) {
    if (!c || !Number.isInteger(c.height) || c.height < 1 || c.height > MAX_HEIGHT) return `Paper is 1 to ${MAX_HEIGHT} layers thick.`;
    if (!TILE_BY_ID[c.tile]) return 'Unknown tile.';
    if (typeof c.key !== 'boolean') return 'Unknown key.';
    if (!LEVEL_CREATURES.includes(c.creature)) return 'Unknown creature.';
  }
  if (!Number.isInteger(level.charges) || level.charges < 0 || level.charges > MAX_CHARGES) return `Charges go from 0 to ${MAX_CHARGES}.`;
  if (level.spirit !== null && (!isSpirit(level.spirit) || !CODE_SPIRITS.includes(level.spirit))) return 'Unknown spirit.';
  const title = level.title ?? '';
  if (typeof title !== 'string' || title.length > TITLE_MAX || Array.from(title).some((ch) => !TITLE_CHARS.includes(ch))) {
    return `A title is up to ${TITLE_MAX} letters, digits, spaces and - ' ! ? . ,`;
  }
  if (level.line != null && (!Array.isArray(level.line) || level.line.length > LINE_MAX)) return `A line is up to ${LINE_MAX} actions.`;
  if (level.material != null && !LEVEL_MATERIALS.includes(level.material)) return 'Unknown material.';
  if (level.scores != null && (!Array.isArray(level.scores) || level.scores.some((k) => !scoreFits(k, w, h)))) {
    return 'A scored line is off the board.';
  }
  if (level.verb != null && !LEVEL_VERBS.includes(level.verb)) return 'Unknown fold verb.';
  return null;
}

/**
 * createFloorState() options for `level` (it must lint clean): the board,
 * player, enemies (row-major), charges, and the spirit's HP and rules,
 * as a run's floor gets them (core/run.js floorSetupFor), with no relics.
 */
export function levelSetup(level) {
  const problems = lintLevel(level);
  if (problems.length) throw new Error(`Level doesn't lint: ${problems[0].text}`);
  const { spirit } = level;
  const { board, player, enemies } = levelBoard(level);
  const hp = spirit ? spiritDef(spirit).hp : creatureDef('player').hp;
  const { charges } = spiritHook(spirit, 'setup', { charges: level.charges });
  return {
    board,
    player,
    enemies,
    charges,
    hp,
    maxHp: hp,
    rules: {
      ...spiritHook(spirit, 'rules', { ...DEFAULT_RULES }),
      ...materialRules(materialOf(level), levelScores(level)),
      ...(verbOfLevel(level) ? { verb: verbOfLevel(level) } : {}),
    },
  };
}

/**
 * The board `level`'s cells build, with no creatures on it: { board,
 * player ({ col, row } or null), enemies ([{ kind, col, row }], row-major) }.
 * Needs only a sound shape, not a clean lint (the editor draws drafts
 * with it: core/editor.js previewBoard).
 */
export function levelBoard(level) {
  const { w, h } = level;
  const board = createBoard(w, h);
  let player = null;
  const enemies = [];
  level.cells.forEach((c, i) => {
    const col = i % w;
    const row = (i - col) / w;
    const def = TILE_BY_ID[c.tile];
    const top = createLayer(def.tile);
    if (def.link != null) top.link = def.link;
    if (c.key) top.item = ITEM.KEY;
    getCell(board, col, row).layers = [...Array.from({ length: c.height - 1 }, () => createLayer(TILE.FLOOR)), top];
    if (c.creature === 'player') player = { col, row };
    else if (c.creature) enemies.push({ kind: c.creature, col, row });
  });
  return { board, player, enemies };
}

/**
 * Replay `level.line` from the level's start: { won, refused, state, par }.
 * won: every action accepted and the floor won. par: { folds, turns } of
 * the line (folds played, turns taken), the Puzzle mode stars' bars.
 */
export function checkLine(level) {
  const line = level.line || [];
  const { state, refused } = replay(createFloorState(levelSetup(level)), line);
  const won = line.length > 0 && !refused.length && state.status === 'won';
  return {
    won, refused, state, par: { folds: line.filter((code) => code[0] === 'f').length, turns: state.turn },
  };
}

/**
 * The level code for `level`, or null if it doesn't lint or doesn't fit a
 * code. It is written at the oldest code version that holds it
 * (codeVersionFor); `version` asks for a given one (tests).
 */
export function encodeLevel(level, { version = null } = {}) {
  if (lintLevel(level).length) return null;
  const { w, h } = level;
  const title = level.title || '';
  const v = version ?? codeVersionFor(level);
  if (!CREATURE_BITS[v]) return null;
  if (v < MATERIAL_VERSION && materialOf(level) !== DEFAULT_MATERIAL) return null;
  const verb = verbOfLevel(level);
  if (v < VERB_VERSION && verb) return null;
  const fields = [
    [v, 4], [level.logic ?? LOGIC_VERSION, 6], [w - LEVEL_MIN, 2], [h - LEVEL_MIN, 2],
    [level.charges, 4], [CODE_SPIRITS.indexOf(level.spirit), 3],
    [title.length, 5], ...Array.from(title).map((ch) => [TITLE_CHARS.indexOf(ch), 6]),
  ];
  if (v >= MATERIAL_VERSION) {
    fields.push([LEVEL_MATERIALS.indexOf(materialOf(level)), 2]);
    if (materialDef(materialOf(level)).scored) {
      const scores = levelScores(level);
      fields.push([scores.length, 6]);
      for (const key of scores) {
        const { axis, index } = parseScore(key);
        fields.push([FOLD_AXES.indexOf(axis), 2], [index, 4]);
      }
    }
  }
  if (v >= VERB_VERSION) fields.push([verb ? LEVEL_VERBS.indexOf(verb) + 1 : 0, 2]);
  for (const c of level.cells) {
    if (isPlainCell(c)) fields.push([0, 1]);
    else {
      fields.push([1, 1], [c.height - 1, 2], [LEVEL_TILES.indexOf(TILE_BY_ID[c.tile]), 4], [c.key ? 1 : 0, 1],
        [LEVEL_CREATURES.indexOf(c.creature), CREATURE_BITS[v]]);
    }
  }
  const line = level.line || [];
  fields.push([line.length, 6]);
  for (const code of line) {
    const action = decodeAction(code);
    const n = action && action.type !== 'rewind' ? LINE_ACTIONS.indexOf(code[0]) : -1;
    if (n < 0) return null;
    fields.push([n, 3]);
    if (code[0] !== 'f') {
      if (code.length !== 1) return null;
      continue;
    }
    const { fold } = action;
    if (fold.pocket != null || !foldFits(fold, w, h)) return null;
    if (fold.verb && (fold.verb !== verb || v < VERB_VERSION)) return null;
    fields.push([FOLD_AXES.indexOf(fold.axis), 2], [fold.index, 4], [fold.side === 'after' ? 1 : 0, 1]);
    if (v >= VERB_VERSION) fields.push([fold.verb ? 1 : 0, 1]);
  }
  return fieldsToCode(fields, LEVEL_PREFIX);
}

function foldFits(fold, w, h) {
  return FOLD_AXES.includes(fold.axis) && Number.isInteger(fold.index) && fold.index >= 1
    && fold.index <= AXES[fold.axis].lineCount({ w, h });
}

/**
 * Read a level code. Returns { ok: true, level } or { ok: false, reason }:
 * 'empty', 'format' (not a level code), 'check' (a typo: the CRC failed),
 * 'version' (made by a newer game: a newer code version or LOGIC_VERSION)
 * or 'data' (checks out, but out of range or doesn't lint; `problems`
 * then lists the lint). The player-facing text for all but 'version' is
 * "This level code doesn't read" (docs/08-roadmap.md).
 */
export function decodeLevel(text) {
  const { bits, reason } = codeToBits(text, LEVEL_PREFIX);
  if (!bits) return { ok: false, reason };
  const { read, check } = bitReader(bits);
  let level;
  try {
    const version = read(4);
    // A newer code version's fields can't be read, but its CRC still
    // closes it: without one it is a typo or stray text, not a newer code.
    if (version > LEVEL_CODE_VERSION) return { ok: false, reason: endsWithCrc(bits) ? 'version' : 'check' };
    if (version < 1) return { ok: false, reason: 'format' };
    const creatureBits = CREATURE_BITS[version];
    const logic = read(6);
    const w = read(2) + LEVEL_MIN;
    const h = read(2) + LEVEL_MIN;
    const charges = read(4);
    const spirit = CODE_SPIRITS[read(3)];
    const title = Array.from({ length: read(5) }, () => TITLE_CHARS[read(6)] ?? '\0').join('');
    let material = DEFAULT_MATERIAL;
    let scores = [];
    let badScores = false;
    if (version >= MATERIAL_VERSION) {
      material = LEVEL_MATERIALS[read(2)];
      if (material && materialDef(material).scored) {
        scores = Array.from({ length: read(6) }, () => `${FOLD_AXES[read(2)]}${read(4)}`);
        badScores = scores.some((k) => !scoreFits(k, w, h)) || sortScores(scores, w, h).join() !== scores.join();
      }
    }
    let verb = null;
    let badVerb = false;
    if (version >= VERB_VERSION) {
      const n = read(2);
      verb = n ? LEVEL_VERBS[n - 1] ?? null : null;
      badVerb = n > 0 && !verb;
    }
    const cells = Array.from({ length: w * h }, () => {
      if (!read(1)) return plainCell();
      return {
        height: read(2) + 1, tile: LEVEL_TILES[read(4)]?.id ?? null, key: !!read(1), creature: LEVEL_CREATURES[read(creatureBits)] ?? null,
      };
    });
    const n = read(6);
    const line = [];
    let bad = false;
    for (let i = 0; i < n; i++) {
      const code = LINE_ACTIONS[read(3)];
      if (!code) bad = true;
      if (code !== 'f') {
        line.push(code);
        continue;
      }
      const fold = { axis: FOLD_AXES[read(2)], index: read(4), side: read(1) ? 'after' : 'before' };
      if (!foldFits(fold, w, h)) bad = true;
      if (version >= VERB_VERSION && read(1)) {
        if (verb) fold.verb = verb;
        else bad = true;
      }
      line.push(encodeAction({ type: 'fold', fold }));
    }
    if (!check()) return { ok: false, reason: 'check' };
    if (logic > LOGIC_VERSION) return { ok: false, reason: 'version' };
    if (bad || logic < 1 || spirit === undefined || cells.some((c) => c.tile === null)
      || n > LINE_MAX || title.includes('\0') || !material || badScores || badVerb) return { ok: false, reason: 'data' };
    level = {
      w, h, cells, charges, spirit, title, line: n ? line : null, logic, material, scores, verb,
    };
  } catch {
    return { ok: false, reason: 'format' };
  }
  const problems = lintLevel(level);
  return problems.length ? { ok: false, reason: 'data', problems } : { ok: true, level };
}

/**
 * The level a built floor (core/floors.js buildFloor, or anything with
 * { board, player, enemies, charges }) is, or null if it uses something a
 * level can't hold: a lower layer that isn't plain floor, a Great Crane,
 * a size or charge count out of range, an enemy holding something other
 * than its own item.
 */
export function levelFromBuilt(built) {
  const { board } = built;
  const size = (n) => n >= LEVEL_MIN && n <= LEVEL_MAX;
  if (!size(board.w) || !size(board.h) || !(built.charges >= 0 && built.charges <= MAX_CHARGES)) return null;
  const cells = [];
  for (const { layers } of board.cells) {
    if (!layers.length || layers.length > MAX_HEIGHT) return null;
    const lower = layers.slice(0, -1);
    if (lower.some((l) => l.tile !== TILE.FLOOR || l.item || l.link != null || l.creature)) return null;
    const top = layers[layers.length - 1];
    const def = LEVEL_TILES.find((t) => t.tile === top.tile && (t.link ?? null) === (top.link ?? null));
    if (!def || (top.item && top.item !== ITEM.KEY)) return null;
    cells.push({ height: layers.length, tile: def.id, key: top.item === ITEM.KEY, creature: null });
  }
  const at = (p) => cells[p.row * board.w + p.col];
  const player = built.player;
  if (!player || at(player).creature) return null;
  at(player).creature = 'player';
  for (const e of built.enemies) {
    if (!LEVEL_CREATURES.includes(e.kind) || e.kind === 'player' || at(e).creature || e.item !== undefined) return null;
    at(e).creature = e.kind;
  }
  return {
    w: board.w, h: board.h, cells, charges: built.charges, spirit: null, title: '', line: null, logic: LOGIC_VERSION,
    material: DEFAULT_MATERIAL, scores: [], verb: null,
  };
}
