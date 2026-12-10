// Twists (endless, E2; spec: docs/08-roadmap.md "Endless mode (1.1)").
// Pure; no DOM. At the start of each endless loop the player takes one
// twist, a burden that lasts the rest of the run, for +2 paper scraps per
// floor cleared per twist held. Rule: a twist never makes a floor
// unwinnable (every template is proven at 1 HP with no damage taken), so
// twists press on the HP economy, offers, information and enemy hits,
// never on fold charges or layouts; the two `checked` twists (Swarm, Foil)
// do, and are on only for floors proven winnable with them.
//
// Like relics (core/relics.js), a twist is data plus hooks; the run stores
// only ids (run.endless.twists, in the order taken; a graded Short Run's
// burdens, D7, come from run.grade: core/grades.js). Hooks:
//
//   gain(run)        → run     once, when the twist is taken
//   rules(rules)     → rules   the turn engine's rules for each floor
//   offer(offer)     → offer   { count, rest } before an offer is rolled
//                              (after the relics' offer hooks)
//   cleanHeal(n)     → n       HP healed for a floor cleared without damage
//
// Def fields: id, name, text, glyph, hooks, `excludes` (spirit ids it
// is never offered to: it would cancel their perk), and `checked` (E4:
// solver-checked per floor, applied by core/twistCheck.js, not by hooks).

import { createRng, fork, shuffle } from './rng.js';
// A cycle (grades.js reads TWIST_DEFS): both only use each other at call time.
import { runGradeTwists } from './grades.js';

/** Paper scraps per floor cleared for each twist held (core/scraps.js). */
export const TWIST_SCRAPS = 2;

/** Twists to choose from at each loop. */
export const TWIST_CHOICES = 3;

export const TWIST_DEFS = Object.freeze({
  'brittle-paper': {
    id: 'brittle-paper',
    name: 'Brittle Paper',
    text: 'No +1 HP for a floor cleared without damage.',
    glyph: '⌇',
    hooks: { cleanHeal: () => 0 },
  },
  'no-rest': {
    id: 'no-rest',
    name: 'No Rest',
    text: 'The offers after floors 4 and 7 have no rest.',
    glyph: '☼',
    hooks: { offer: (offer) => ({ ...offer, rest: false }) },
  },
  'glass-heart': {
    id: 'glass-heart',
    name: 'Glass Heart',
    text: 'Max HP −1 (never below 1).',
    glyph: '♡',
    hooks: {
      gain: (run) => {
        const maxHp = Math.max(1, run.maxHp - 1);
        return { ...run, maxHp, hp: Math.min(run.hp, maxHp) };
      },
    },
  },
  'lean-offers': {
    id: 'lean-offers',
    name: 'Lean Offers',
    text: 'Relic offers show one fewer (never below 1).',
    glyph: '−1',
    hooks: { offer: (offer) => ({ ...offer, count: Math.max(1, offer.count - 1) }) },
  },
  'sharp-teeth': {
    id: 'sharp-teeth',
    name: 'Sharp Teeth',
    text: 'Enemy hits deal +1 damage.',
    glyph: '⩘',
    hooks: { rules: (rules) => ({ ...rules, enemyDamage: rules.enemyDamage + 1 }) },
  },
  'quiet-spirits': {
    id: 'quiet-spirits',
    name: 'Quiet Spirits',
    text: 'The Hint button is off.',
    glyph: '…',
    hooks: { rules: (rules) => ({ ...rules, noHints: true }) },
  },
  // Checked twists (E4): they change the layout's options, so each is on
  // for a floor only where the solver proved a clean win with it
  // (core/twistCheck.js applies them; no hooks here).
  swarm: {
    id: 'swarm',
    name: 'Swarm',
    text: 'One more Scrap Mite on each floor (off where it would leave no clean win).',
    glyph: '⁂',
    checked: true,
    hooks: {},
  },
  foil: {
    id: 'foil',
    name: 'Foil',
    text: 'Folded flaps can\'t be lifted back (off where it would leave no clean win).',
    glyph: '◈',
    checked: true,
    excludes: ['crab'], // the Crab's perk is instant lifts
    hooks: {},
  },
});

export function twistDef(id) {
  const def = TWIST_DEFS[id];
  if (!def) throw new Error(`Unknown twist: ${id}`);
  return def;
}

/**
 * The twist ids a run (or a telemetry loadout) holds: its grade's burdens
 * first (D7, core/grades.js), then endless twists in the order taken. A
 * loadout's `twists` already list both (it is recorded from this).
 */
export function twistsOf(run) {
  if (!run) return [];
  const grade = runGradeTwists(run);
  const own = endlessTwists(run);
  return grade.length ? [...grade, ...own.filter((id) => !grade.includes(id))] : own;
}

/**
 * The twists taken on endless loop screens only (not a grade's): what
 * twistFloors counts and the endless stats' "Twists held". A loadout's
 * `twists` (no run.endless) read as is.
 */
export function endlessTwists(run) {
  if (!run) return [];
  if (run.endless && Array.isArray(run.endless.twists)) return run.endless.twists;
  return Array.isArray(run.twists) ? run.twists : [];
}

/** Run each held twist's `name` hook over `value`. */
export function twistHooks(twists, name, value, ...args) {
  let out = value;
  for (const id of twists) {
    const hook = twistDef(id).hooks[name];
    if (hook) out = hook(out, ...args);
  }
  return out;
}

/**
 * The twists offered at the start of loop `loop`: up to TWIST_CHOICES not
 * yet held nor excluded for the spirit, in TWIST_DEFS order shuffled by
 * the run seed's `twists-<L>` stream. Fewer once few are left; none once
 * all are held.
 */
export function twistChoices(run, loop) {
  const held = twistsOf(run);
  const open = Object.values(TWIST_DEFS)
    .filter((t) => !held.includes(t.id) && !(t.excludes || []).includes(run.spirit))
    .map((t) => t.id);
  const rng = fork(createRng(run.seed), `twists-${loop}`);
  return shuffle(rng, open).slice(0, TWIST_CHOICES);
}

/** The run with twist `id` taken (its `gain` hook run). Held twists are ignored. */
export function addTwist(run, id) {
  twistDef(id);
  if (!run.endless || twistsOf(run).includes(id)) return run;
  const next = { ...run, endless: { ...run.endless, twists: [...run.endless.twists, id] } };
  return twistDef(id).hooks.gain ? twistDef(id).hooks.gain(next) : next;
}
