// Checked twists (endless, E4; spec: docs/08-roadmap.md "Endless mode
// (1.1)"). Pure; no DOM. Swarm (one more Scrap Mite) and Foil (flaps can't
// be lifted back) press on the layout itself, so unlike the other twists
// they could make a floor unwinnable. Each is on for a floor only where
// the solver found a clean win (1 HP, so no damage taken) with it on; else
// it is off there and the HUD says so.
//
// The check is proven up front, not at floor start: a failed search runs
// to its cap, seconds on a phone. tools/twist-table.js solves every
// variant of every template (FLOOR_TEMPLATES) with each checked twist
// held, and writes core/twistTable.js; tests/twistCheck.test.js checks the
// table covers every variant and (full suite) re-proves every "on" entry.
// The check uses the floor as built, without relics or spirit perks, which
// only add ways to win (the same assumption as every floor's proofs); the
// Crab, whose instant lifts Foil would cancel, is never offered Foil.
//
// Table entry per variant: { s, f, b }
//   s  Swarm's Mite spot [col, row], or null (Swarm off)
//   f  1 when Foil is on, else 0
//   b  the Mite spot with both held, or null (then the twist taken first
//      that is on alone stays on)

import { buildFloor, checkFloor, freeAnchors, templateById } from './floors.js';
import { topLayer } from './board.js';
import { TILE, tileDef } from './tiles.js';
import { TWIST_TABLE } from './twistTable.js';

/** Twists that are solver-checked per floor, in TWIST_DEFS order. */
export const CHECKED_TWISTS = Object.freeze(['swarm', 'foil']);

/** Solver caps for building the table (as the floor proofs: tests/floors.test.js). */
export const TABLE_SOLVE = Object.freeze({ maxStates: 40000, maxTurns: 40 });

/** Swarm spots tried per variant, best first. */
const SPOT_TRIES = 3;

/** Fewest steps from the player's start to a fallback Swarm spot. */
const SPOT_DISTANCE = 4;

/** A variant's table key: "transform/picks/anchors". */
export function variantKey(variant) {
  return `${variant.transform}/${variant.picks.join('.')}/${variant.anchors.join('.')}`;
}

/**
 * Where Swarm's extra Mite may stand on a built floor, best first: the
 * anchors the variant left empty (reading order), then plain floor cells
 * at least SPOT_DISTANCE steps from the player (farthest first, then
 * reading order) with nothing on them, below the stack cap.
 */
export function swarmSpots(built) {
  const out = freeAnchors(built.template, built.variant).map(({ col, row }) => [col, row]);
  if (out.length) return out;
  const { board, player } = built;
  const taken = new Set(built.enemies.map((e) => `${e.col},${e.row}`));
  const cells = [];
  for (let row = 0; row < board.h; row++) {
    for (let col = 0; col < board.w; col++) {
      const top = topLayer(board, col, row);
      const d = player ? Math.abs(col - player.col) + Math.abs(row - player.row) : SPOT_DISTANCE;
      if (!top || top.creature || top.item || taken.has(`${col},${row}`) || d < SPOT_DISTANCE) continue;
      const def = tileDef(top.tile);
      if (top.tile !== TILE.FLOOR || def.hole || def.exit) continue;
      cells.push({ col, row, d });
    }
  }
  cells.sort((a, b) => b.d - a.d || a.row - b.row || a.col - b.col);
  return cells.map(({ col, row }) => [col, row]);
}

/** The built floor with the checked twists in `on` applied (`spot`: Swarm's Mite). */
export function withChecked(setup, { swarm = null, foil = false } = {}) {
  let out = setup;
  if (swarm) out = { ...out, enemies: [...out.enemies, { kind: 'mite', col: swarm[0], row: swarm[1] }] };
  if (foil) out = { ...out, rules: { ...(out.rules || {}), noLifts: true } };
  return out;
}

/** Whether a built floor has a clean win (1 HP) with the given twists on. */
function cleanWin(built, on, caps) {
  const floor = { ...withChecked(built, on), hp: 1, maxHp: 1 };
  return checkFloor(floor, caps, { needs: false }).ok;
}

/** The table entry for one variant (tools/twist-table.js). */
export function checkVariant(template, variant, caps = TABLE_SOLVE) {
  const built = buildFloor(template, variant);
  const spots = swarmSpots(built).slice(0, SPOT_TRIES);
  const f = cleanWin(built, { foil: true }, caps) ? 1 : 0;
  const s = spots.find((spot) => cleanWin(built, { swarm: spot }, caps)) || null;
  const b = s && f ? spots.find((spot) => cleanWin(built, { swarm: spot, foil: true }, caps)) || null : null;
  return { s, f, b };
}

/** A variant's table entry, or null when the table doesn't have it. */
export function tableEntry(templateId, variant, table = TWIST_TABLE) {
  const t = table[templateId];
  return (t && t[variantKey(variant)]) || null;
}

/**
 * Which checked twists are on for a floor: { swarm: spot | null, foil,
 * off: [ids] }. `twists` are the run's twists in the order taken; only
 * checked ones matter. A floor the table doesn't know (a dev floor) has
 * them all off.
 */
export function checkedFor(twists, templateId, variant, table = TWIST_TABLE) {
  const held = twists.filter((id) => CHECKED_TWISTS.includes(id));
  const out = { swarm: null, foil: false, off: [] };
  if (!held.length) return out;
  const e = templateId && variant ? tableEntry(templateId, variant, table) : null;
  if (!e) return { ...out, off: held.slice() };
  if (held.length > 1 && e.b) return { ...out, swarm: e.b, foil: true };
  // Both held but not both at once: the one taken first stays on if it can.
  let first = true;
  for (const id of held) {
    const ok = id === 'swarm' ? !!e.s : !!e.f;
    if (ok && first) {
      if (id === 'swarm') out.swarm = e.s;
      else out.foil = true;
      first = false;
    } else {
      out.off.push(id);
    }
  }
  return out;
}

/**
 * The floor setup with the run's checked twists applied: { setup,
 * checked } (checked: checkedFor's result, which goes into the floor's
 * loadout so replays rebuild it). `info` is the floor's info
 * (templateId, variant).
 */
export function applyCheckedTwists(setup, twists, info) {
  const checked = checkedFor(twists, info && info.templateId, info && info.variant);
  return { setup: withChecked(setup, checked), checked };
}

/** Rebuild a floor's checked twists from a loadout's record (replays). */
export function checkedFromLoadout(setup, loadout) {
  return loadout && loadout.checked ? withChecked(setup, loadout.checked) : setup;
}

/** Whether a template's variants are all in the table (tests). */
export function tableCovers(templateId, variants, table = TWIST_TABLE) {
  return !!templateById(templateId) && variants.every((v) => !!tableEntry(templateId, v, table));
}
