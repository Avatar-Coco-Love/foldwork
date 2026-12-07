// Level editor model (2.0, L2): the tools, painting, undo/redo and the
// level-wide edits (size, charges, spirit, title, material and card's
// scored lines: X1). Pure; no DOM. The
// screen is ui/editor.js; the level data model is core/level.js. Design:
// docs/08-roadmap.md "2.0 design (D0)", OPEN-QUESTIONS "Level editor
// details".
//
// Painting follows one rule: the latest paint wins. Whatever it conflicts
// with on the same cell goes, so painting never fails and never leaves a
// cell lint can complain about:
//   - a tile a creature can't stand on (wall, void, lock, gate) clears the
//     cell's creature and key; the exit clears the player
//   - a creature or key put on such a tile turns it into floor (the
//     player put on the exit, too)
//   - there is one player: placing it takes it off its old cell
// Tapping a piece again takes it off (key, player, an enemy of the same
// kind); tapping a plate or gate again cycles its link (1-3, a-c). A drag
// paints each cell it crosses once, never cycling or taking off.
//
// Every change but the title clears the level's proof (`line`): the
// puzzle is no longer the one proven.

import {
  LEVEL_TILES, LEVEL_MIN, LEVEL_MAX, MAX_HEIGHT, MAX_CHARGES, plainCell, cleanTitle, footingTile, levelBoard,
  LEVEL_MATERIALS, materialOf, LEVEL_VERBS,
} from './level.js';
import { DEFAULT_MATERIAL, scoreFits, sortScores } from './materials.js';
import { getCell } from './board.js';
import { createCreature } from './creatures.js';
import { syncGates } from './environment.js';
import { PLAYER_ID } from './turn.js';
import { spiritDef } from './spirits.js';
import { CODE_SPIRITS } from './saveCode.js';

export const HISTORY_MAX = 50;
export const LINKS = 3; // plates 1-3, gates a-c (LEVEL_TILES)
/** Spirits a level can use, in the Spirit control's order (null: none). */
export const LEVEL_SPIRITS = CODE_SPIRITS;

/**
 * The palette, in display order: { id, label, key, kind, ... }. `key` is
 * the keyboard letter (the map letters of core/maps.js where there is
 * one). kind: 'tile' (sets the top tile), 'linked' (plate or gate; `key`
 * picks link 1, KEY_LINKS the others), 'key', 'height' (`step`),
 * 'creature', 'erase' (back to plain height-1 floor).
 */
export const EDITOR_TOOLS = Object.freeze([
  { id: 'floor', label: 'Floor', key: '.', kind: 'tile', tile: 'floor' },
  { id: 'wall', label: 'Wall', key: '#', kind: 'tile', tile: 'wall' },
  { id: 'void', label: 'Void', key: 'o', kind: 'tile', tile: 'void' },
  { id: 'ink', label: 'Ink', key: 'i', kind: 'tile', tile: 'ink' },
  { id: 'tack', label: 'Tack', key: 'h', kind: 'tile', tile: 'tack' },
  { id: 'exit', label: 'Exit', key: 'E', kind: 'tile', tile: 'exit' },
  { id: 'lock', label: 'Lock', key: 'L', kind: 'tile', tile: 'lock' },
  { id: 'key', label: 'Key', key: 'k', kind: 'key' },
  { id: 'plate', label: 'Plate', key: '1', kind: 'linked', tile: 'plate' },
  { id: 'gate', label: 'Gate', key: 'a', kind: 'linked', tile: 'gate' },
  { id: 'thicker', label: 'Thicker', key: '+', kind: 'height', step: 1 },
  { id: 'thinner', label: 'Thinner', key: '-', kind: 'height', step: -1 },
  { id: 'player', label: 'Player', key: '@', kind: 'creature', creature: 'player' },
  { id: 'mite', label: 'Mite', key: 'm', kind: 'creature', creature: 'mite' },
  { id: 'wasp', label: 'Wasp', key: 'W', kind: 'creature', creature: 'wasp' },
  { id: 'brute', label: 'Brute', key: 'B', kind: 'creature', creature: 'brute' },
  { id: 'creaseling', label: 'Creaseling', key: 'C', kind: 'creature', creature: 'creaseling' },
  { id: 'lockjaw', label: 'Lockjaw', key: 'J', kind: 'creature', creature: 'lockjaw' },
  { id: 'bloom', label: 'Bloom', key: 'S', kind: 'creature', creature: 'bloom' },
  { id: 'moth', label: 'Moth', key: 'M', kind: 'creature', creature: 'moth' }, // 2.6 (M1)
  { id: 'eraser', label: 'Eraser', key: 'x', kind: 'erase' },
].map(Object.freeze));
const TOOL_BY_ID = Object.fromEntries(EDITOR_TOOLS.map((t) => [t.id, t]));

/** Keys that pick a plate or gate with a given link (the map letters). */
const KEY_LINKS = {
  1: ['plate', 1], 2: ['plate', 2], 3: ['plate', 3], a: ['gate', 1], b: ['gate', 2], c: ['gate', 3],
};
/** Unshifted spellings of the shifted keys. */
const KEY_ALIASES = { '=': '+', _: '-' };

export function toolDef(id) {
  return TOOL_BY_ID[id] || null;
}

/**
 * The tool a key picks: { tool, link? } or null. Exact letters first
 * (`C` Creaseling, `c` gate c); failing that, the other case, so `e`
 * and `w` work without Shift.
 */
export function toolForKey(key) {
  if (typeof key !== 'string' || key.length !== 1) return null;
  const k = KEY_ALIASES[key] || key;
  const exact = (ch) => {
    if (KEY_LINKS[ch]) return { tool: KEY_LINKS[ch][0], link: KEY_LINKS[ch][1] };
    const t = EDITOR_TOOLS.find((d) => d.key === ch);
    return t ? { tool: t.id } : null;
  };
  return exact(k) || exact(k === k.toLowerCase() ? k.toUpperCase() : k.toLowerCase());
}

/** The LEVEL_TILES id of a linked tool's tile with `link` ('plate-2', 'gate-c'). */
export function linkedTile(tool, link) {
  const def = LEVEL_TILES.filter((t) => t.id.startsWith(`${tool}-`))[link - 1];
  return def ? def.id : null;
}

/** A plate's or gate's link (1-3) from its LEVEL_TILES id, else 0. */
export function linkOf(tileId) {
  const def = LEVEL_TILES.find((t) => t.id === tileId);
  return def && def.link != null ? def.link : 0;
}

/** How a plate's or gate's link reads: 1-3 for plates, a-c for gates. */
export function linkName(tool, link) {
  return tool === 'gate' ? 'abc'[link - 1] : String(link);
}

function withTile(cell, tile) {
  const out = { ...cell, tile };
  if (!footingTile(tile)) {
    out.creature = null;
    out.key = false;
  } else if (tile === 'exit' && out.creature === 'player') out.creature = null;
  return out;
}

/**
 * `level` with `toolId` painted on cell `index` (a new level; the same
 * object when nothing changed). cycle: this is a fresh tap (not a drag
 * crossing the cell), so a plate or gate cycles its link and a piece
 * already there comes off. link: the link a new plate or gate gets.
 */
export function paint(level, index, toolId, { cycle = true, link = 1 } = {}) {
  const tool = toolDef(toolId);
  const cell = level.cells[index];
  if (!tool || !cell) return level;
  let next = cell;
  if (tool.kind === 'tile') next = withTile(cell, tool.tile);
  else if (tool.kind === 'linked') {
    const was = cell.tile.startsWith(`${tool.tile}-`) ? linkOf(cell.tile) : 0;
    const to = was && cycle ? (was % LINKS) + 1 : link;
    next = withTile(cell, linkedTile(tool.tile, to));
  } else if (tool.kind === 'key') {
    if (cell.key && cycle) next = { ...cell, key: false };
    else next = { ...cell, key: true, tile: footingTile(cell.tile) ? cell.tile : 'floor' };
  } else if (tool.kind === 'height') {
    next = { ...cell, height: Math.min(MAX_HEIGHT, Math.max(1, cell.height + tool.step)) };
  } else if (tool.kind === 'erase') next = plainCell();
  else if (tool.kind === 'creature') {
    const kind = tool.creature;
    if (cell.creature === kind && cycle) next = { ...cell, creature: null };
    else {
      const stand = footingTile(cell.tile) && !(kind === 'player' && cell.tile === 'exit');
      next = { ...cell, creature: kind, tile: stand ? cell.tile : 'floor' };
    }
  }
  if (sameCell(next, cell)) return level;
  const cells = level.cells.map((c, i) => {
    if (i === index) return next;
    // One player: placing it takes it off its old cell.
    if (next.creature === 'player' && c.creature === 'player') return { ...c, creature: null };
    return c;
  });
  return { ...level, cells, line: null };
}

function sameCell(a, b) {
  return a.height === b.height && a.tile === b.tile && a.key === b.key && a.creature === b.creature;
}

/**
 * `level` at w x h (each kept in LEVEL_MIN..LEVEL_MAX): the cells that
 * still fit stay where they are (top-left anchored), new ones are plain
 * floor. If the player was cut off, it goes to the bottom-centre cell
 * (made floor it can start on), so a level always keeps its player.
 */
export function resizeLevel(level, w, h) {
  const clamp = (n) => Math.min(LEVEL_MAX, Math.max(LEVEL_MIN, Math.round(n) || LEVEL_MIN));
  const nw = clamp(w);
  const nh = clamp(h);
  if (nw === level.w && nh === level.h) return level;
  const cells = [];
  for (let row = 0; row < nh; row++) {
    for (let col = 0; col < nw; col++) {
      cells.push(col < level.w && row < level.h ? level.cells[row * level.w + col] : plainCell());
    }
  }
  // Scored lines that no longer fit go (an index counts from the top-left, so the rest keep their place).
  const scores = level.scores ? level.scores.filter((k) => scoreFits(k, nw, nh)) : level.scores;
  const resized = { ...level, w: nw, h: nh, cells, line: null, scores };
  const hadPlayer = level.cells.some((c) => c.creature === 'player');
  if (!hadPlayer || cells.some((c) => c.creature === 'player')) return resized;
  return paint(resized, (nh - 1) * nw + Math.floor(nw / 2), 'player', { cycle: false });
}

/** `level` with `n` fold charges (0..MAX_CHARGES). */
export function setCharges(level, n) {
  const charges = Math.min(MAX_CHARGES, Math.max(0, Math.round(n) || 0));
  return charges === level.charges ? level : { ...level, charges, line: null };
}

/** `level` played as `spirit` (null or a LEVEL_SPIRITS id; anything else is none). */
export function setSpirit(level, spirit) {
  const id = LEVEL_SPIRITS.includes(spirit) ? spirit : null;
  return id === level.spirit ? level : { ...level, spirit: id, line: null };
}

/** `level` lending fold verb `verb` (D6, VL1: null or a LEVEL_VERBS id; anything else is none). */
export function setVerb(level, verb) {
  const id = LEVEL_VERBS.includes(verb) ? verb : null;
  return id === (level.verb ?? null) ? level : { ...level, verb: id, line: null };
}

/** `level` made of `material` (a LEVEL_MATERIALS id; anything else is paper). Its scores stay for a later switch back to card. */
export function setMaterial(level, material) {
  const id = LEVEL_MATERIALS.includes(material) ? material : DEFAULT_MATERIAL;
  return id === materialOf(level) ? level : { ...level, material: id, line: null };
}

/** `level` with scored line `key` turned on or off (`on`; default: toggled). */
export function toggleScore(level, key, on = null) {
  if (!scoreFits(key, level.w, level.h)) return level;
  const has = (level.scores || []).includes(key);
  const want = on == null ? !has : !!on;
  if (want === has) return level;
  const scores = want ? [...(level.scores || []), key] : level.scores.filter((k) => k !== key);
  return { ...level, scores: sortScores(scores, level.w, level.h), line: null };
}

/** `level` titled `text` (core/level.js cleanTitle). Keeps the proof. */
export function setTitle(level, text) {
  const title = cleanTitle(text);
  return title === (level.title || '') ? level : { ...level, title };
}

// --- Editor state: the level plus its undo history -------------------------

/**
 * { level, past, future, stroke, links }. past/future: levels to undo to
 * and redo (at most HISTORY_MAX each). stroke: the id of the edit that
 * made the latest step; an edit with the same id joins that step (a drag,
 * or typing a title) instead of adding one. links: the link a new plate
 * or gate gets ({ plate, gate }, 1-3), set by the last one placed.
 */
export function createEditor(level) {
  return {
    level, past: [], future: [], stroke: null, links: { plate: 1, gate: 1 },
  };
}

/**
 * `ed` with `level` as its level, as one undo step, or joined to the
 * latest step when `stroke` (not null) matches it.
 */
export function commit(ed, level, stroke = null) {
  if (level === ed.level) return ed;
  if (stroke != null && stroke === ed.stroke) return { ...ed, level, future: [] };
  const past = [...ed.past, ed.level].slice(-HISTORY_MAX);
  return {
    ...ed, level, past, future: [], stroke,
  };
}

/**
 * Paint `toolId` on cell `index` as part of edit `stroke` (a drag's id;
 * null for a lone tap). first: the stroke's first cell (cycles, takes
 * pieces off).
 */
export function paintCell(ed, index, toolId, { stroke = null, first = true } = {}) {
  const tool = toolDef(toolId);
  if (!tool) return ed;
  const linked = tool.kind === 'linked';
  const level = paint(ed.level, index, toolId, { cycle: first, link: linked ? ed.links[tool.id] : 1 });
  const out = commit(ed, level, stroke);
  if (!linked || out === ed) return out;
  return { ...out, links: { ...out.links, [tool.id]: linkOf(level.cells[index].tile) || out.links[tool.id] } };
}

/** Pick link `link` for new plates or gates (keys 1-3, a-c). */
export function setLink(ed, tool, link) {
  if (!(tool in ed.links) || !(link >= 1 && link <= LINKS)) return ed;
  return { ...ed, links: { ...ed.links, [tool]: link } };
}

export const canUndo = (ed) => ed.past.length > 0;
export const canRedo = (ed) => ed.future.length > 0;

export function undo(ed) {
  if (!canUndo(ed)) return ed;
  return {
    ...ed, level: ed.past[ed.past.length - 1], past: ed.past.slice(0, -1), future: [ed.level, ...ed.future].slice(0, HISTORY_MAX), stroke: null,
  };
}

export function redo(ed) {
  if (!canRedo(ed)) return ed;
  return {
    ...ed, level: ed.future[0], past: [...ed.past, ed.level].slice(-HISTORY_MAX), future: ed.future.slice(1), stroke: null,
  };
}

/**
 * The board to draw for `level`, lint or not: its tiles with every
 * creature on its cell (where it stands, even on a wall, so a problem
 * shows where it is), and gates set by any plates pressed at the start.
 */
export function previewBoard(level) {
  const { board } = levelBoard(level);
  const hp = level.spirit ? spiritDef(level.spirit).hp : undefined;
  // From the cells, not levelBoard's lists: a draft may have two players.
  let n = 0;
  level.cells.forEach((c, i) => {
    if (!c.creature) return;
    const { layers } = getCell(board, i % level.w, Math.floor(i / level.w));
    layers[layers.length - 1].creature = c.creature === 'player'
      ? createCreature('player', { id: n++ ? `${PLAYER_ID}-${n}` : PLAYER_ID, hp })
      : createCreature(c.creature, { id: `${c.creature}-${i}` });
  });
  syncGates(board);
  return board;
}
