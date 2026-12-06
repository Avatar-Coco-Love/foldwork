// Fold verbs in runs (D5; spec: docs/08-roadmap.md "Fold verbs (D5)").
// Pure; no DOM. The geometry is core/fold.js (VERB_DEFS: how each verb
// lands); the turn rules are core/turn.js (rules.verb, uses.verb). This
// module holds what a player sees and buys, and where a verb is off.
//
// Def fields (like a spirit's, core/spirits.js): id, name, perk (one line
// for the spirit screen and the shop), glyph (a short mark shown with the
// name; never color alone), how (How to Play's line), cost in paper scraps
// (core/unlocks.js sells them). Ids are forever (save codes, CODE_VERBS).

import { VERB_DEFS } from './fold.js';
import { layoutOf } from './layouts.js';

export const VERBS = Object.freeze({
  tuck: Object.freeze({
    id: 'tuck',
    name: 'Tuck',
    glyph: '⤓',
    perk: 'Once a floor, fold a side under the other: nothing there is covered, and what you fold away is pinned beneath.',
    how: 'Tuck (a fold verb): the folding side slides under the other side\'s paper. What was on top stays on top, and anyone riding the folded side is pinned underneath. You can\'t tuck yourself under.',
    cost: 40,
  }),
  flip: Object.freeze({
    id: 'flip',
    name: 'Flip',
    glyph: '⇅',
    perk: 'Once a floor, fold a side upside down: each stack lands bottom-up, so buried paper comes to the top.',
    how: 'Flip (a fold verb): each moved stack lands upside down, its bottom sheet on top. A single sheet folds as usual; on a stack, whatever stood on top ends up pinned under its own paper.',
    cost: 50,
  }),
  pleat: Object.freeze({
    id: 'pleat',
    name: 'Pleat',
    glyph: '⇶',
    perk: 'Once a floor, shift a side one step across the crease instead of mirroring it.',
    how: 'Pleat (a fold verb): the folding side moves one step across the crease instead of turning over, so everything on it shifts one tile, the way it faced. Straight creases only.',
    cost: 60,
  }),
});

/** Verbs a run can carry, in shop order (every VERB_DEFS entry has one). */
export const VERB_IDS = Object.freeze(Object.keys(VERBS).filter((id) => VERB_DEFS[id]));

export function isVerbId(id) {
  return typeof id === 'string' && Object.prototype.hasOwnProperty.call(VERBS, id);
}

export function verbInfo(id) {
  const def = VERBS[id];
  if (!def) throw new Error(`Unknown verb: ${id}`);
  return def;
}

/**
 * Layouts where a verb is off (D5, measured in the design round and held
 * by tests/floors.test.js): there it would skip the floor's lesson (a
 * tuck clears a thick row out of the way, then a plain fold lands in the
 * gap). Keyed by layout id, so material copies follow their layout
 * (core/layouts.js layoutOf). Every template not listed is proven to keep
 * its `needs` with the verb on.
 */
export const VERB_OFF = Object.freeze({
  tuck: Object.freeze(['f3-vault', 'f4-relay', 'f4-gatehouse', 'f6-drop']),
  flip: Object.freeze([]),
  pleat: Object.freeze([]),
});

/** Whether `verb` is off on the template `templateId` (none: a dev or level floor, never off). */
export function verbOffOn(verb, templateId) {
  if (!verb || !templateId) return false;
  return (VERB_OFF[verb] || []).includes(layoutOf(templateId));
}

/**
 * A floor's setup with the run's verb in its rules (`rules.verb`), unless
 * it is off on this template. Returns { setup, off } (off: the verb id when
 * it was dropped here, for the HUD's "off here" tag).
 */
export function applyVerb(setup, verb, templateId) {
  if (!isVerbId(verb)) return { setup, off: null };
  if (verbOffOn(verb, templateId)) return { setup, off: verb };
  return { setup: { ...setup, rules: { ...(setup.rules || {}), verb } }, off: null };
}
