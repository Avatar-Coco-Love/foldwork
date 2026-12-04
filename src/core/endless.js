// Endless mode (1.1, E1; spec: docs/08-roadmap.md "Endless mode (1.1)").
// Pure; no DOM. After a won run (the Great Crane beaten) the player may
// Keep folding: the same run goes on as loop 2, 3, ... Each loop is floors
// 1-9 again, drawn from deeper layouts.
//
//   run.endless = {
//     loop,    the loop being played (2+; a run without endless is loop 1)
//     twists,  twist ids held, in the order taken (core/twists.js)
//     twistFloors, floors cleared times twists held then (+2 scraps each)
//     gate,    true while the run waits on the loop screen before its
//              floor 1 (Begin loop / End here), else absent
//     won,     { cleared, foldKills } at the win: scraps since the win
//              count from here (the win banked the rest)
//   }
//
// A loop is a pure function of the run seed and its number (loopPlan), so
// saves and challenge links need nothing more than `loop`. Loop 1 is the
// normal run, untouched: its floors (generateFloor) and offers (rollOffer)
// use the same streams as before endless existed.

import { FLOOR_TEMPLATES, templatesFor, templateById, generateFloor, templateMaterial } from './floors.js';
import { DEFAULT_MATERIAL } from './materials.js';
import { BOSS_FLOOR, RUN_FLOORS } from './run.js';
import { createRng, fork, pickWeighted } from './rng.js';
import { twistChoices, addTwist } from './twists.js';

/** The first endless loop (loop 1 is the normal run). */
export const FIRST_LOOP = 2;

/** The loop `run` is on: 1 for a run that isn't endless. */
export function loopOf(run) {
  return (run && run.endless && run.endless.loop) || 1;
}

/** The Crane arena a loop's floor 9 uses (loop 1: generateFloor's own pick). */
export function loopArena(seed, loop, templates = FLOOR_TEMPLATES) {
  if (loop < FIRST_LOOP) {
    // The same draw generateFloor makes first on its floor-9 stream.
    const rng = fork(createRng(seed), `floor-${BOSS_FLOOR}`);
    return pickWeighted(rng, templatesFor(BOSS_FLOOR, templates), (t) => t.weight ?? 1).id;
  }
  return loopPlan(seed, loop, templates)[BOSS_FLOOR];
}

/**
 * The template id for each floor of loop `loop` (2+): { 1: id, ..., 9: id }.
 * Floor k draws from the templates of floors k..min(8, k + loop - 1),
 * weight 1 each, with no template twice in the loop (should a window ever
 * run dry, repeats are allowed rather than failing). Floor 9 is a Crane
 * arena other than the last loop's. From the run seed's `loop-<L>` stream.
 */
export function loopPlan(seed, loop, templates = FLOOR_TEMPLATES) {
  if (!Number.isInteger(loop) || loop < FIRST_LOOP) throw new Error(`Not an endless loop: ${loop}`);
  const rng = fork(createRng(seed), `loop-${loop}`);
  const used = new Set();
  const plan = {};
  for (let k = 1; k <= RUN_FLOORS; k++) {
    const top = Math.min(RUN_FLOORS, k + loop - 1);
    const window = templates.filter((t) => t.floor >= k && t.floor <= top && templateMaterial(t) === DEFAULT_MATERIAL);
    const fresh = window.filter((t) => !used.has(t.id));
    const pick = pickWeighted(rng, fresh.length ? fresh : window, () => 1);
    used.add(pick.id);
    plan[k] = pick.id;
  }
  const arenas = templatesFor(BOSS_FLOOR, templates);
  const last = loopArena(seed, loop - 1, templates);
  const others = arenas.filter((t) => t.id !== last);
  plan[BOSS_FLOOR] = pickWeighted(rng, others.length ? others : arenas, (t) => t.weight ?? 1).id;
  return plan;
}

/**
 * The seeded floor `floor` of loop `loop`: generateFloor's { setup, info }.
 * Loop 1 is generateFloor itself; later loops build their planned template
 * from their own stream (`loop-<L>-floor-<k>`), and info gains `loop`.
 */
export function loopFloor(floor, seed, loop = 1, opts = {}) {
  if (loop < FIRST_LOOP) return generateFloor(floor, seed, opts);
  const template = templateById(loopPlan(seed, loop, opts.templates)[floor]);
  const out = generateFloor(floor, seed, { ...opts, template, stream: `loop-${loop}-floor-${floor}` });
  return { setup: out.setup, info: { ...out.info, loop } };
}

/** Whether the run summary may offer Keep folding for `run`. */
export function canKeepFolding(run) {
  return !!run && run.status === 'won' && run.lastFloor === BOSS_FLOOR && !run.daily && !run.endless && !run.act;
}

/** The won run reopened as loop 2, waiting on the loop screen. */
export function enterEndless(run) {
  if (!canKeepFolding(run)) return run;
  return {
    ...run,
    status: 'playing',
    cause: null,
    floor: 1,
    offer: null,
    clean: false,
    endless: {
      loop: FIRST_LOOP, twists: [], twistFloors: 0, gate: true, won: { cleared: run.cleared, foldKills: run.foldKills || 0 },
    },
  };
}

/** The twists the loop screen offers now (core/twists.js twistChoices). */
export function loopTwists(run) {
  return atGate(run) ? twistChoices(run, run.endless.loop) : [];
}

/**
 * Leave the loop screen with `twist` taken: floor 1 of the loop starts.
 * While twists are offered one must be taken (anything else is refused:
 * the run comes back unchanged); with none left, `twist` is null.
 */
export function beginLoop(run, twist = null) {
  if (!atGate(run)) return run;
  const offered = loopTwists(run);
  if (offered.length ? !offered.includes(twist) : twist != null) return run;
  const { gate, ...endless } = run.endless;
  const next = { ...run, endless };
  return twist ? addTwist(next, twist) : next;
}

/** Whether the run waits on the loop screen. */
export function atGate(run) {
  return !!(run && run.status === 'playing' && run.endless && run.endless.gate);
}

/**
 * End here (loop screen): the endless run is over, as an endless finish
 * (no loss counted). Only once a loop past the win has been cleared.
 */
export function canEndHere(run) {
  return atGate(run) && run.endless.loop > FIRST_LOOP;
}

export function endHere(run) {
  return canEndHere(run) ? { ...run, status: 'ended' } : run;
}

/**
 * The deepest point an endless run reached: { loop, floor }. On the loop
 * screen that is the last loop's floor 9 (cleared); else the floor being
 * (or last) played.
 */
export function endlessReach(run) {
  const { loop, gate } = run.endless;
  return gate ? { loop: loop - 1, floor: BOSS_FLOOR } : { loop, floor: run.floor };
}

/** Great Crane wins since the first one (each banks the boss bonus again). */
export function cranesAgain(run) {
  return run.endless ? Math.max(0, run.endless.loop - FIRST_LOOP) : 0;
}

/** "Loop 2 · Floor 3" (HUD, pause menu, loop screen). */
export function loopLabel(loop, floor) {
  return `Loop ${loop} · Floor ${floor}`;
}
