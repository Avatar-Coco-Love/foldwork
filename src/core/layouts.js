// Layouts found (9g, OPEN-QUESTIONS "Content push"): which floor templates
// the player has seen, so a new one gets a "New layout" tag the first time
// it comes up and Stats & History can say "Layouts found: n / total".
// Pure; no DOM. The list lives in the meta (core/meta.js) as
// `meta.layouts`: template ids, in the order first seen.
//
// A meta from before 9g has no list. If that player has finished a run,
// every layout 9g shipped (LAYOUTS_9G) counts as found (OPEN-QUESTIONS
// "Layouts found: existing players"): the tag is for content added from
// 9g on, not for floors they have already played. A new player starts
// empty. The list is frozen (9h1), so a pre-9g player who updates later
// still gets the tag on layouts added since.
//
// A material copy of a paper layout (A3: a foil template with `layout`)
// is the same layout: seeing it counts as seeing its paper template, and
// it doesn't add to the total.

import { FLOOR_TEMPLATES } from './floors.js';

/** The templates 9g shipped: what a pre-9g player has already played. */
export const LAYOUTS_9G = Object.freeze([
  'f1-bridge', 'f2-plate', 'f2-wasp', 'f3-vault', 'f3-ferry', 'f3-brute', 'f4-relay', 'f4-gatehouse',
  'f5-sweep', 'f5-press', 'f6-drop', 'f6-twin', 'f7-pocket', 'f8-crossing', 'f8-jaws', 'f9-crane',
]);

/** Template ids that count toward the total, in template order (copies don't). */
export function layoutIds(templates = FLOOR_TEMPLATES) {
  return templates.filter((t) => !t.layout).map((t) => t.id);
}

/** The layout template `id` shows: its paper template's for a copy, else itself. */
export function layoutOf(id, templates = FLOOR_TEMPLATES) {
  const t = templates.find((x) => x.id === id);
  return (t && t.layout) || id;
}

/**
 * meta.layouts read back: string ids, no repeats, unknown ids kept (from a
 * newer build, or a template since removed). `runs` is the meta's banked
 * runs, for a meta that has no list yet.
 */
export function parseLayouts(data, runs = 0) {
  if (!Array.isArray(data)) return runs > 0 ? [...LAYOUTS_9G] : [];
  return [...new Set(data.filter((id) => typeof id === 'string' && id))];
}

/** Whether template `id` hasn't been seen yet. */
export function isNewLayout(meta, id) {
  return !!id && !parseLayouts(meta.layouts, meta.runs).includes(layoutOf(id));
}

/**
 * The meta after template `id` is seen (its layout: layoutOf): { meta,
 * fresh }; `fresh` is true the first time (the meta is unchanged otherwise).
 */
export function seeLayout(meta, id) {
  if (!isNewLayout(meta, id)) return { meta, fresh: false };
  return { meta: { ...meta, layouts: [...parseLayouts(meta.layouts, meta.runs), layoutOf(id)] }, fresh: true };
}

/** { found, total }: layouts of this build seen, out of all of them. */
export function layoutsFound(meta, templates = FLOOR_TEMPLATES) {
  const seen = new Set(parseLayouts(meta.layouts, meta.runs));
  const ids = layoutIds(templates);
  return { found: ids.filter((id) => seen.has(id)).length, total: ids.length };
}
