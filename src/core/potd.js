// Puzzle of the Day (2.0, L5): one proven template floor a day, the same on
// every device, played in Puzzle mode (core/puzzles.js stars). Pure; no
// DOM. Design: docs/08-roadmap.md "2.0 design (D0)", decisions in
// OPEN-QUESTIONS "Puzzle of the Day details".
//
// The pool is every (template variant, spirit) pair in PAR_TABLE
// (core/parTable.js, built by tools/par-table.js): a floor 1-8 template
// variant that a level can hold (core/level.js levelFromBuilt), with a
// spirit (any, not just unlocked ones) whose proof fit the table's caps.
// The day's pick comes from the `potd-<YYYY-MM-DD>` stream (UTC date, as
// the daily seed), so it changes only when the pool does (a template or
// spirit added: re-run the tool).

import { createRng, pick } from './rng.js';
import { FLOOR_TEMPLATES, allVariants, buildFloor, templateById, floorMaterial } from './floors.js';
import { levelFromBuilt } from './level.js';
import { variantKey } from './twistCheck.js';
import { PAR_TABLE } from './parTable.js';
import { RUN_FLOORS } from './run.js';

/** The caps the par table's proofs run under (tools/par-table.js). */
export const PAR_CAPS = Object.freeze({ maxStates: 100000, maxTurns: 40 });

/**
 * The templates the Puzzle of the Day draws from: floors 1-8 (no Crane
 * arenas), not material copies of a paper layout (A3: the paper one is in
 * the pool already).
 */
export function potdTemplates(templates = FLOOR_TEMPLATES) {
  return templates.filter((t) => t.floor >= 1 && t.floor <= RUN_FLOORS && !t.layout);
}

/**
 * The level for one template variant with `spirit`, or null when a level
 * can't hold it. Its title is empty: the screens name it by date. A
 * template's material (A2) comes along: the level is made of it too.
 */
export function variantLevel(template, variant, spirit) {
  const level = levelFromBuilt(buildFloor(template, variant));
  return level ? { ...level, spirit, ...floorMaterial(template, variant) } : null;
}

/** Every pool entry, in table order: [{ templateId, key, spirit, par }]. */
export function potdPool(table = PAR_TABLE) {
  const out = [];
  for (const [templateId, variants] of Object.entries(table)) {
    for (const [key, spirits] of Object.entries(variants)) {
      for (const [spirit, [folds, turns]] of Object.entries(spirits)) {
        out.push({ templateId, key, spirit, par: { folds, turns } });
      }
    }
  }
  return out;
}

/**
 * The Puzzle of the Day for `date` ('YYYY-MM-DD'): { date, templateId,
 * key, spirit, par, level }, or null with an empty pool.
 */
export function puzzleOfTheDay(date, table = PAR_TABLE) {
  const pool = potdPool(table);
  if (!pool.length) return null;
  const entry = pick(createRng(`potd-${date}`), pool);
  const template = templateById(entry.templateId);
  const variant = template && allVariants(template).find((v) => variantKey(v) === entry.key);
  const level = variant && variantLevel(template, variant, entry.spirit);
  return level ? { date, ...entry, level } : null;
}
