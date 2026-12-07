// Puzzle mode (2.0, L4): stars, the player's best per level, and the
// campaign's order. Pure; no DOM. Design: docs/08-roadmap.md "2.0 design
// (D0)", decisions in OPEN-QUESTIONS "Puzzle mode details".
//
// Puzzle mode plays a level (core/level.js) outside the roguelike: no
// relics, no run HP, no scraps. A win earns up to three stars against the
// proof line's par (checkLine: { folds, turns }):
//   STAR.CLEAR  the level won
//   STAR.FOLDS  won with no more folds than par
//   STAR.TURNS  won in no more turns than par
// Stars are goals, kept separately: a player who wins once under the fold
// par and once under the turn par has all three (a mask in the meta).
//
//   meta.puzzles = { [puzzleKey]: { stars, folds, turns } }
//     stars  the STAR bits earned so far
//     folds  fewest folds in a win (null before one)
//     turns  fewest turns in a win (null before one)
//
// A level's key hashes its code with the proof line and LOGIC_VERSION left
// out, so a level keeps its stars when it is re-proven under newer rules.
//
// The campaign (core/puzzleCampaign.js) is level codes in chapters of 6.
// Each level opens the next once cleared; the first is always open, and
// so is any level already cleared.

import { encodeLevel, decodeLevel, checkLine } from './level.js';

export const STAR = Object.freeze({ CLEAR: 1, FOLDS: 2, TURNS: 4 });
export const STAR_MAX = 3;
export const CHAPTER_SIZE = 6;

/** Chapter names, by chapter number (the Puzzles screen's headings). */
export const CHAPTER_NAMES = Object.freeze({ 1: 'Folding and keys', 2: 'Enemies', 3: 'Ink and tacks', 4: 'Paper Moths', 5: 'Card and Foil', 6: 'Fold verbs' });

/** FNV-1a 32 of `text`, as 8 hex digits. */
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h.toString(16).padStart(8, '0');
}

/**
 * The meta key for `level`: its code without the line or LOGIC_VERSION,
 * hashed. Null for a level that doesn't lint (it has no code).
 */
export function puzzleKey(level) {
  const code = encodeLevel({ ...level, line: null, logic: 0 });
  return code ? `p${hash(code)}` : null;
}

/** How many stars a mask holds (0-3). */
export function starCount(mask) {
  return (mask & STAR.CLEAR ? 1 : 0) + (mask & STAR.FOLDS ? 1 : 0) + (mask & STAR.TURNS ? 1 : 0);
}

/**
 * The stars one win earns: a STAR mask. `play` is { folds, turns } (folds
 * played, turns taken); `par` is checkLine's, or null (no par: only the
 * clear star).
 */
export function starsFor(play, par) {
  let mask = STAR.CLEAR;
  if (par && play.folds <= par.folds) mask |= STAR.FOLDS;
  if (par && play.turns <= par.turns) mask |= STAR.TURNS;
  return mask;
}

/** The three goals of a win in words, each marked met or not (the win panel). */
export function starLines(play, par) {
  const mask = starsFor(play, par);
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  const lines = [{ met: true, text: 'Cleared' }];
  if (par) {
    lines.push(
      { met: !!(mask & STAR.FOLDS), text: `${n(play.folds, 'fold')} (par ${par.folds})` },
      { met: !!(mask & STAR.TURNS), text: `${n(play.turns, 'turn')} (par ${par.turns})` },
    );
  }
  return lines;
}

/** "★★☆": a star count as marks (with words beside it wherever it is shown). */
export function starMarks(count, max = STAR_MAX) {
  return '★'.repeat(count) + '☆'.repeat(Math.max(0, max - count));
}

const best = (a, b) => (a == null ? b : Math.min(a, b));
const count = (n) => (Number.isInteger(n) && n >= 0 ? n : null);

/** meta.puzzles read back: unknown or broken entries are dropped. */
export function parsePuzzles(data) {
  const out = {};
  if (!data || typeof data !== 'object' || Array.isArray(data)) return out;
  for (const [key, rec] of Object.entries(data)) {
    if (!/^p[0-9a-f]{8}$/.test(key) || !rec || typeof rec !== 'object') continue;
    const stars = Number.isInteger(rec.stars) ? rec.stars & 7 : 0;
    if (!stars) continue;
    out[key] = { stars, folds: count(rec.folds), turns: count(rec.turns) };
  }
  return out;
}

/** The record for `key` (an empty one before any win). */
export function puzzleRecord(meta, key) {
  return (meta.puzzles && meta.puzzles[key]) || { stars: 0, folds: null, turns: null };
}

/**
 * The meta after a win at `level` (`play`: { folds, turns }; `par` as
 * starsFor): { meta, stars (this win's mask), gained (stars new to the
 * record) }.
 */
export function recordPuzzle(meta, level, play, par) {
  const key = puzzleKey(level);
  const stars = starsFor(play, par);
  if (!key) return { meta, stars, gained: 0 };
  const before = puzzleRecord(meta, key);
  const rec = { stars: before.stars | stars, folds: best(before.folds, play.folds), turns: best(before.turns, play.turns) };
  return {
    meta: { ...meta, puzzles: { ...(meta.puzzles || {}), [key]: rec } },
    stars,
    gained: starCount(rec.stars) - starCount(before.stars),
  };
}

/**
 * The campaign as playable entries: { id, chapter, index (0-based over the
 * whole campaign), number ("1-3"), level, par, key }. `list` is
 * core/puzzleCampaign.js CAMPAIGN (tests pass their own). A code that doesn't read or win throws:
 * the tests prove every one.
 */
export function campaignLevels(list) {
  const inChapter = {};
  return list.map((entry, index) => {
    const read = decodeLevel(entry.code);
    if (!read.ok) throw new Error(`Campaign level ${entry.id} doesn't read: ${read.reason}`);
    const check = checkLine(read.level);
    if (!check.won) throw new Error(`Campaign level ${entry.id}'s line doesn't win`);
    inChapter[entry.chapter] = (inChapter[entry.chapter] || 0) + 1;
    return {
      id: entry.id,
      chapter: entry.chapter,
      index,
      number: `${entry.chapter}-${inChapter[entry.chapter]}`,
      level: read.level,
      par: check.par,
      key: puzzleKey(read.level),
    };
  });
}

/**
 * Whether campaign entry `i` of `levels` is open: the first, one already
 * cleared, or its previous one cleared. (A level cleared stays open when
 * one before it is replaced: 2.3 swapped 2-3, and 2-4 on stay open.)
 */
export function isOpen(meta, levels, i) {
  if (i === 0) return true;
  const cleared = (lv) => !!(puzzleRecord(meta, lv.key).stars & STAR.CLEAR);
  return cleared(levels[i - 1]) || cleared(levels[i]);
}

/**
 * The campaign's progress in `meta`: { stars, max, cleared, total, next }
 * (next: the first open level not yet cleared, or null when all are).
 */
export function campaignProgress(meta, levels) {
  let stars = 0;
  let cleared = 0;
  let next = null;
  levels.forEach((lv, i) => {
    const mask = puzzleRecord(meta, lv.key).stars;
    stars += starCount(mask);
    if (mask & STAR.CLEAR) cleared++;
    else if (next == null && isOpen(meta, levels, i)) next = lv;
  });
  return { stars, max: levels.length * STAR_MAX, cleared, total: levels.length, next };
}
