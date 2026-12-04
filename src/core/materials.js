// Materials (2.9, X1): what a floor or level's paper is made of. Plain
// data mapped onto turn rules, as twists and relics are. Pure; no DOM.
// Design: docs/08-roadmap.md "After 2.x (D2)", OPEN-QUESTIONS "Materials
// engine (X1)".
//
//   paper  today's rules
//   foil   folded flaps can't be lifted back (the Foil twist's `noLifts`;
//          free undo stays: it is the preview's safety net, not a lift)
//   card   folds only along scored lines: `scores` lists crease keys
//          (scoreKey: axis + index, either side folds). A scored diagonal
//          can be folded without diagonal creases unlocked: the score is
//          the paper saying where it bends.
//
// A level or template carries `material` (absent: paper) and, for card,
// `scores`. materialRules() turns them into createFloorState() rules. A
// template's scores are written for its rows as drawn; a variant's map
// transform maps them (transformScores, A2).
// New materials are appended to MATERIAL_DEFS and to LEVEL_MATERIALS
// (core/level.js, the code order).

import { AXES } from './fold.js';

export const MATERIAL_DEFS = Object.freeze({
  paper: Object.freeze({
    id: 'paper', name: 'Paper', short: 'Paper: folds anywhere, and flaps lift back.', rules: Object.freeze({}),
  }),
  foil: Object.freeze({
    id: 'foil', name: 'Foil', short: 'Foil: folded flaps can\'t be lifted back. Undo still works.', rules: Object.freeze({ noLifts: true }),
  }),
  card: Object.freeze({
    id: 'card', name: 'Card', short: 'Card: folds only along the dashed scored lines.', rules: Object.freeze({}), scored: true,
  }),
});

export const DEFAULT_MATERIAL = 'paper';

export function isMaterial(id) {
  return Object.prototype.hasOwnProperty.call(MATERIAL_DEFS, id);
}

export function materialDef(id) {
  return MATERIAL_DEFS[id ?? DEFAULT_MATERIAL] || MATERIAL_DEFS[DEFAULT_MATERIAL];
}

/** The score a crease folds along: axis + index ('v3', 'd5'); the side doesn't matter. */
export function scoreKey(fold) {
  return `${fold.axis}${fold.index}`;
}

/** { axis, index } of a score key, or null when it isn't one. */
export function parseScore(key) {
  const m = /^([a-z])(\d+)$/.exec(String(key));
  return m && AXES[m[1]] ? { axis: m[1], index: Number(m[2]) } : null;
}

/** Whether `key` names a line on a w x h board. */
export function scoreFits(key, w, h) {
  const s = parseScore(key);
  return !!s && s.index >= 1 && s.index <= AXES[s.axis].lineCount({ w, h });
}

/** Every score key a w x h board has, in AXES order then index. */
export function allScores(w, h) {
  const out = [];
  for (const axis of Object.keys(AXES)) {
    for (let index = 1; index <= AXES[axis].lineCount({ w, h }); index++) out.push(`${axis}${index}`);
  }
  return out;
}

/** `scores` without repeats, in allScores order (how levels keep them). */
export function sortScores(scores, w, h) {
  const set = new Set(scores || []);
  return allScores(w, h).filter((k) => set.has(k));
}

/**
 * Turn-rule overrides for a material: foil's `noLifts`; card's `scores`
 * (the sorted keys; an empty list means nothing can fold).
 */
export function materialRules(material, scores = null) {
  const def = materialDef(material);
  const rules = { ...def.rules };
  if (def.scored) rules.scores = [...(scores || [])];
  return rules;
}

/** Whether `fold` may be played under `rules` as far as scores go. */
export function scoreAllows(rules, fold) {
  return !(rules && rules.scores) || rules.scores.includes(scoreKey(fold));
}

/** Whether a scored line lets this diagonal fold without rules.diagonal. */
export function scoredDiagonal(rules, fold) {
  return !!(rules && rules.scores) && rules.scores.includes(scoreKey(fold));
}

/**
 * Where score `key` lands when a w x h board is mirrored by a map
 * transform (core/maps.js MAP_TRANSFORMS): flipH sends v i to v (w-i) and
 * swaps the diagonals (d i <-> a (w+h-2-i)); flipV sends h i to h (h-i)
 * and swaps them in place (d i <-> a i); rot180 is both. Null for a key
 * that isn't a score.
 */
export function transformScore(key, transform, w, h) {
  const s = parseScore(key);
  if (!s) return null;
  const { axis, index } = s;
  const flipH = transform === 'flipH' || transform === 'rot180';
  const flipV = transform === 'flipV' || transform === 'rot180';
  if (!flipH && !flipV && transform !== 'id') throw new Error(`Unknown map transform: ${transform}`);
  const turn = w + h - 2; // d i and a (turn - i) are mirror images across the middle column
  let out = { axis, index };
  if (flipV) {
    if (out.axis === 'h') out = { axis: 'h', index: h - out.index };
    else if (out.axis === 'd' || out.axis === 'a') out = { axis: out.axis === 'd' ? 'a' : 'd', index: out.index };
  }
  if (flipH) {
    if (out.axis === 'v') out = { axis: 'v', index: w - out.index };
    else if (out.axis === 'd' || out.axis === 'a') out = { axis: out.axis === 'd' ? 'a' : 'd', index: turn - out.index };
  }
  return `${out.axis}${out.index}`;
}

/** A score list under a map transform, sorted (sortScores). */
export function transformScores(scores, transform, w, h) {
  return sortScores((scores || []).map((k) => transformScore(k, transform, w, h)), w, h);
}
