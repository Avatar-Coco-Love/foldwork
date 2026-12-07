// The Fold Book (D6, FB1; docs/08-roadmap.md "Verbs in puzzles and the
// Fold Book (D6)"): every creature, tile, material and fold verb the
// player has met, one page per kind. Pure; no DOM. The screen is
// ui/book.js; the drawings are the game's own painters.
//
// An entry opens once the player has met it: it stood on a floor they
// played (a run, a puzzle, a lesson, a level), or, for a verb, they own
// it. What a floor shows is `floorBookIds(state)`; the floor screen hands
// it to ctx.meetBook, which keeps `meta.book.met`. An older player's book
// is backfilled (`derivedMet`): the creatures and tiles of every layout
// Layouts found lists, the bosses their stats count, the acts their Long
// Fold reached and the verbs they own, so nobody who has played starts
// at zero.
//
//   meta.book = { met: [id], folded: { [kind]: n } }
//     met      ids 'creature:mite', 'tile:ink', 'material:foil', 'verb:tuck'
//     folded   enemies the player's folds killed in runs, by kind (FB2:
//              turn.js foldKillsBy, added at each run floor's end)
//
// Entry text is the game's own hint or How to Play line (core/hints.js,
// core/materials.js, core/verbs.js), never a second copy of the rules;
// only the Stairs and Wall, which have no hint, carry a line of their own.
// `from` is the first Short Run floor an entry turns up on (a test holds
// it to the templates); `where` says it in words for unmet entries.

import { HINTS } from './hints.js';
import { MATERIAL_DEFS } from './materials.js';
import { VERBS } from './verbs.js';
import { TILE } from './tiles.js';
import { creatureDef } from './creatures.js';
import { FLOOR_TEMPLATES, buildFloor, baseVariant } from './floors.js';
import { parseLayouts } from './layouts.js';

const hint = (id) => HINTS[id].text;

/** Pages in book order; each entry { id, name, text, where, hint?, from?, ... }. */
export const BOOK_PAGES = Object.freeze([
  {
    id: 'creatures',
    title: 'Creatures',
    entries: [
      { ref: 'mite', hint: 'mite-bump', from: 1 },
      { ref: 'wasp', hint: 'wasp-sting', from: 2 },
      { ref: 'brute', hint: 'brute-heavy', from: 3 },
      { ref: 'creaseling', hint: 'creaseling-slide', from: 4 },
      { ref: 'lockjaw', hint: 'lockjaw-guard', from: 6 },
      { ref: 'bloom', hint: 'bloom-spawn', from: 7 },
      { ref: 'moth', hint: 'moth-fly', from: 7 },
      { ref: 'crane', hint: 'crane-telegraph', where: 'The Short Run\'s last floor', boss: true },
      { ref: 'mantis', hint: 'mantis-telegraph', where: 'The end of the Long Fold', boss: true },
    ].map((e) => ({ ...e, id: `creature:${e.ref}`, kind: 'creature', name: creatureDef(e.ref).name, text: hint(e.hint) })),
  },
  {
    id: 'tiles',
    title: 'Tiles',
    entries: [
      { ref: 'exit', tile: TILE.EXIT, name: 'Stairs', text: 'The way down: reach the stairs to clear a floor.', from: 1 },
      { ref: 'void', tile: TILE.VOID, name: 'Void', hint: 'fold-bridge', from: 1 },
      { ref: 'wall', tile: TILE.WALL, name: 'Wall', text: 'No one walks through a wall, but its paper folds like any other.', from: 1 },
      { ref: 'thick', tile: TILE.FLOOR, height: 3, name: 'Thick card', hint: 'thick-stack', from: 1 },
      { ref: 'plate', tile: TILE.PLATE, name: 'Plate and gate', hint: 'plate-gate', from: 2 },
      { ref: 'lock', tile: TILE.LOCK, name: 'Lock and key', hint: 'key-lock', from: 3 },
      { ref: 'ink', tile: TILE.INK, name: 'Ink', hint: 'ink', from: 5 },
      { ref: 'tack', tile: TILE.TACK, name: 'Tack', hint: 'tack', from: 6 },
    ].map((e) => ({ ...e, id: `tile:${e.ref}`, kind: 'tile', text: e.text || hint(e.hint) })),
  },
  {
    id: 'materials',
    title: 'Materials',
    entries: [
      { ref: 'paper', where: 'Every run', hint: 'fold-drag' },
      { ref: 'foil', where: 'The Long Fold\'s second act', hint: 'foil' },
      { ref: 'card', where: 'The Long Fold\'s third act', hint: 'card' },
    ].map((e) => ({ ...e, id: `material:${e.ref}`, kind: 'material', name: MATERIAL_DEFS[e.ref].name, text: MATERIAL_DEFS[e.ref].short })),
  },
  {
    id: 'verbs',
    title: 'Fold verbs',
    entries: Object.values(VERBS).map((v) => ({
      ref: v.id, id: `verb:${v.id}`, kind: 'verb', name: v.name, glyph: v.glyph, text: v.how, hint: `verb-${v.id}`,
      where: 'Unlocks, or try it in the Tutorial',
    })),
  },
].map((page) => Object.freeze({
  ...page,
  entries: Object.freeze(page.entries.map((e) => Object.freeze({
    ...e, where: e.where || (e.from === 1 ? 'Every run, from floor 1' : `Runs, from floor ${e.from}`),
  }))),
})));

/** Every entry id, in book order. */
export const BOOK_IDS = Object.freeze(BOOK_PAGES.flatMap((p) => p.entries.map((e) => e.id)));

/** An entry's name by id ('' for an unknown id). */
export function bookName(id) {
  for (const p of BOOK_PAGES) {
    const e = p.entries.find((x) => x.id === id);
    if (e) return e.name;
  }
  return '';
}

/** meta.book read back: string ids, no repeats (unknown ids kept, from a newer build). */
export function parseBook(data) {
  const met = data && Array.isArray(data.met) ? data.met : [];
  const folded = {};
  if (data && data.folded && typeof data.folded === 'object' && !Array.isArray(data.folded)) {
    for (const [kind, n] of Object.entries(data.folded)) if (Number.isInteger(n) && n > 0) folded[kind] = n;
  }
  return { met: [...new Set(met.filter((id) => typeof id === 'string' && id))], folded };
}

/** The meta with a run floor's fold kills (`by`: { [kind]: n }) added to the tallies; unchanged for none. */
export function tallyBook(meta, by) {
  const kinds = Object.entries(by || {}).filter(([, n]) => Number.isInteger(n) && n > 0);
  if (!kinds.length) return meta;
  const book = parseBook(meta.book);
  const folded = { ...book.folded };
  for (const [kind, n] of kinds) folded[kind] = (folded[kind] || 0) + n;
  return { ...meta, book: { ...book, folded } };
}

/**
 * The book ids a floor's starting state shows: its creatures (bosses
 * too), its tiles (top layers; a key means the lock's entry, a 3-high
 * stack thick card), its material (from its rules) and its fold verb.
 */
export function floorBookIds(state) {
  const ids = new Set(boardBookIds(state.board));
  for (const e of state.enemies || []) ids.add(`creature:${e.kind}`);
  const { rules = {} } = state;
  ids.add(`material:${rules.scores && rules.scores.length ? 'card' : rules.noLifts ? 'foil' : 'paper'}`);
  if (rules.verb) ids.add(`verb:${rules.verb}`);
  return [...ids].filter((id) => BOOK_IDS.includes(id));
}

const TILE_IDS = {
  [TILE.EXIT]: 'exit', [TILE.VOID]: 'void', [TILE.WALL]: 'wall', [TILE.PLATE]: 'plate', [TILE.GATE]: 'plate',
  [TILE.GATE_OPEN]: 'plate', [TILE.LOCK]: 'lock', [TILE.DOOR]: 'lock', [TILE.INK]: 'ink', [TILE.TACK]: 'tack',
};

/** Tile and creature ids on a board (any layer: a creature may stand on a lower one). */
function boardBookIds(board) {
  const ids = [];
  for (const { layers } of board.cells) {
    if (layers.length >= 3) ids.push('tile:thick');
    const top = layers[layers.length - 1];
    if (top) {
      if (TILE_IDS[top.tile]) ids.push(`tile:${TILE_IDS[top.tile]}`);
      if (top.item) ids.push('tile:lock');
    }
    for (const l of layers) if (l.creature && l.creature.kind !== 'player') ids.push(`creature:${l.creature.kind}`);
  }
  return ids;
}

// The ids each template's base variant shows (built once, on first use).
let templateIdsCache = null;
function templateIds(id) {
  if (!templateIdsCache) {
    templateIdsCache = new Map(FLOOR_TEMPLATES.map((t) => {
      const built = buildFloor(t, baseVariant(t));
      return [t.id, [...boardBookIds(built.board), ...built.enemies.map((e) => `creature:${e.kind}`)]];
    }));
  }
  return templateIdsCache.get(id) || [];
}

/** What an older player has met, from the rest of the meta (see the header). */
export function derivedMet(meta) {
  const ids = new Set();
  const layouts = parseLayouts(meta.layouts, meta.runs || 0);
  for (const id of layouts) for (const x of templateIds(id)) ids.add(x);
  if (layouts.length || meta.runs > 0) ids.add('material:paper');
  const stats = meta.stats || {};
  if (stats.crane > 0) ids.add('creature:crane');
  if (stats.mantis > 0) ids.add('creature:mantis');
  const best = (stats.long && stats.long.best) || 0;
  if (best >= 2) ids.add('material:foil');
  if (best >= 3) ids.add('material:card');
  for (const v of (meta.unlocks && meta.unlocks.verb) || []) ids.add(`verb:${v}`);
  return [...ids].filter((id) => BOOK_IDS.includes(id));
}

/** The set of ids `meta` has met: recorded and derived. */
export function metIds(meta) {
  return new Set([...parseBook(meta.book).met, ...derivedMet(meta)]);
}

/** { met, total }: entries of this build met. */
export function bookCount(meta) {
  const met = metIds(meta);
  return { met: BOOK_IDS.filter((id) => met.has(id)).length, total: BOOK_IDS.length };
}

/**
 * The meta after meeting `ids`: { meta, fresh } (fresh: the ids met for
 * the first time; the meta is unchanged when there are none).
 */
export function meetBook(meta, ids) {
  const met = metIds(meta);
  const fresh = [...new Set(ids)].filter((id) => BOOK_IDS.includes(id) && !met.has(id));
  if (!fresh.length) return { meta, fresh };
  const book = parseBook(meta.book);
  return { meta: { ...meta, book: { ...book, met: [...book.met, ...fresh] } }, fresh };
}

/**
 * The page `pageId` for `meta`: its entries, each with `met` and, for a
 * creature, `tally`: { label, n } ("Folded away" for an enemy, "Beaten"
 * for a boss, from the stats), or null.
 */
export function bookPage(meta, pageId) {
  const page = BOOK_PAGES.find((p) => p.id === pageId) || BOOK_PAGES[0];
  const met = metIds(meta);
  const { folded } = parseBook(meta.book);
  const stats = meta.stats || {};
  const tallyOf = (e) => {
    if (e.kind !== 'creature') return null;
    if (e.boss) return { label: 'Beaten', n: Number.isInteger(stats[e.ref]) ? stats[e.ref] : 0 };
    return { label: 'Folded away', n: folded[e.ref] || 0 };
  };
  return { ...page, entries: page.entries.map((e) => ({ ...e, met: met.has(e.id), tally: tallyOf(e) })) };
}
