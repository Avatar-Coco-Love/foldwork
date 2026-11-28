// Layouts found (9g, OPEN-QUESTIONS "Content push"): which floor templates
// the player has seen, so a new one gets a "New layout" tag the first time
// it comes up and Stats & History can say "Layouts found: n / total".
// Pure; no DOM. The list lives in the meta (core/meta.js) as
// `meta.layouts`: template ids, in the order first seen.
//
// A meta from before 9g has no list. If that player has finished a run,
// every layout in this build counts as found (OPEN-QUESTIONS "Layouts
// found: existing players"): the tag is for content added from now on,
// not for floors they have already played. A new player starts empty.

import { FLOOR_TEMPLATES } from './floors.js';

/** Template ids that count toward the total, in template order. */
export function layoutIds(templates = FLOOR_TEMPLATES) {
  return templates.map((t) => t.id);
}

/**
 * meta.layouts read back: string ids, no repeats, unknown ids kept (from a
 * newer build, or a template since removed). `runs` is the meta's banked
 * runs, for a meta that has no list yet.
 */
export function parseLayouts(data, runs = 0) {
  if (!Array.isArray(data)) return runs > 0 ? layoutIds() : [];
  return [...new Set(data.filter((id) => typeof id === 'string' && id))];
}

/** Whether template `id` hasn't been seen yet. */
export function isNewLayout(meta, id) {
  return !!id && !parseLayouts(meta.layouts, meta.runs).includes(id);
}

/**
 * The meta after template `id` is seen: { meta, fresh }; `fresh` is true
 * the first time (the meta is unchanged otherwise).
 */
export function seeLayout(meta, id) {
  if (!isNewLayout(meta, id)) return { meta, fresh: false };
  return { meta: { ...meta, layouts: [...parseLayouts(meta.layouts, meta.runs), id] }, fresh: true };
}

/** { found, total }: layouts of this build seen, out of all of them. */
export function layoutsFound(meta, templates = FLOOR_TEMPLATES) {
  const seen = new Set(parseLayouts(meta.layouts, meta.runs));
  const ids = layoutIds(templates);
  return { found: ids.filter((id) => seen.has(id)).length, total: ids.length };
}
