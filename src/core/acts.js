// Acts (Long Fold, A1; spec: docs/08-roadmap.md "Acts (D3)"). Pure; no DOM.
// A Long Fold run is three acts, one material each (Paper, Foil, Card), of
// ACT_FLOORS floors and a boss. Its floors are numbered within the act
// (run.floor 1..ACT_LENGTH, run.lastFloor ACT_LENGTH), and the act lives in
//
//   run.act = {
//     act,   the act being played (1..ACT_COUNT)
//     gate,  true while the run waits between acts (the act screen) before
//            its floor 1, else absent; the between-acts relic offer is
//            taken first
//   }
//
// absent for a Short Run (older saves, daily runs, endless). An act is a
// pure function of the run seed and its number (actPlan), so saves and
// codes need nothing more than `act`. A mode on the title screen since
// 3.0.0, open after the first Great Crane win (core/stats.js
// longFoldOpen; OPEN-QUESTIONS "Long Fold (3.0.0)"); ?mode=long still
// makes every new run one (OPEN-QUESTIONS "Acts engine (A1)").
//
// Materials (A2): an act draws the templates made of its material
// (core/floors.js `material`; their rules come with the floor). A tier
// with none of them falls back to its paper templates, played as paper:
// the plan lists those floors in `paper`. Act 2 has foil templates on
// every tier it draws, its boss arenas included (A3); act 3 has card
// templates on every tier it draws (F5-F8, A4), and its boss arenas are
// the Grand Mantis's card ones (B1), so no act falls back today.

import { FLOOR_TEMPLATES, templatesFor, templateById, templateMaterial, generateFloor } from './floors.js';
import { createRng, fork, pickWeighted } from './rng.js';

/**
 * The acts, in order: their material (core/materials.js id), name and
 * boss (a CREATURE_DEFS kind: its arenas are the act material's floor 9
 * templates; B1 gave act 3 the Grand Mantis).
 */
export const ACT_DEFS = Object.freeze([
  Object.freeze({ act: 1, material: 'paper', name: 'Paper', boss: 'crane' }),
  Object.freeze({ act: 2, material: 'foil', name: 'Foil', boss: 'crane' }),
  Object.freeze({ act: 3, material: 'card', name: 'Card', boss: 'mantis' }),
]);

export const ACT_COUNT = ACT_DEFS.length;

/** Floors in an act before its boss. */
export const ACT_FLOORS = 6;

/** An act's boss floor, its last (run.lastFloor of a Long Fold run). */
export const ACT_LENGTH = ACT_FLOORS + 1;

/** Act floors whose offer also has a rest option (Short Run's are 4 and 7). */
export const ACT_REST_FLOORS = Object.freeze([3, 6]);

/** HP healed between acts (not a full heal: HP stays a run-long resource). */
export const ACT_HEAL = 2;

/**
 * The template tier boss arenas are listed under (core/run.js BOSS_FLOOR;
 * this module can't import run.js, which imports it). A test keeps them equal.
 */
export const BOSS_TIER = 9;

/** The highest tier an act floor draws from (the last floor before a boss). */
const TOP_TIER = BOSS_TIER - 1;

/** The act definition for act number `act`, or null. */
export function actDef(act) {
  return ACT_DEFS[act - 1] || null;
}

/** Whether `run` is a Long Fold run. */
export function isLongRun(run) {
  return !!(run && run.act && Number.isInteger(run.act.act));
}

/**
 * The run's mode for telemetry (run.start / run.end `mode`, 3.0.0):
 * 'long' for Long Fold, else 'short' (daily and endless runs included).
 */
export function runMode(run) {
  return isLongRun(run) ? 'long' : 'short';
}

/** The act `run` is on (0 for a Short Run). */
export function actOf(run) {
  return isLongRun(run) ? run.act.act : 0;
}

/** The template tier act `act`'s floor `floor` draws (its boss: BOSS_TIER). */
export function actTier(act, floor) {
  if (floor >= ACT_LENGTH) return BOSS_TIER;
  return Math.min(TOP_TIER, floor + 2 * (act - 1));
}

/** Total floors in a Long Fold run (every act's floors and bosses). */
export const LONG_FLOORS = ACT_COUNT * ACT_LENGTH;

/**
 * Floors cleared before floor `floor` of act `act` (the run's `cleared`,
 * since no floor is ever skipped).
 */
export function clearedBefore(act, floor) {
  return (act - 1) * ACT_LENGTH + floor - 1;
}

/**
 * The templates act `act`'s floor of tier `tier` draws from: those made of
 * the act's material, else the tier's paper ones (none today: B1 gave act
 * 3's boss its card arenas).
 * { options, fallback } (fallback: true when paper stands in).
 */
export function actOptions(act, tier, templates = FLOOR_TEMPLATES) {
  const { material } = actDef(act);
  const own = templatesFor(tier, templates, material);
  if (own.length || material === 'paper') return { options: own, fallback: false };
  return { options: templatesFor(tier, templates), fallback: true };
}

/**
 * The plan of act `act` (1..ACT_COUNT): { act, material, floors: { 1: id,
 * ..., ACT_LENGTH: id }, paper: [j, ...] }, the last floor being a boss
 * arena. Act k floor j draws a template of tier actTier(k, j) made of the
 * act's material (actOptions; `paper` lists the floors where paper stood
 * in), weight 1, from the run seed's own stream for the act (`act-<k>`),
 * never one used earlier in the run (this act or an earlier one) where
 * another is left; the boss is an arena by its weight (a Great Crane's
 * in acts 1-2, a Grand Mantis's in act 3), likewise fresh where one is
 * left.
 */
export function actPlan(seed, act, templates = FLOOR_TEMPLATES) {
  if (!actDef(act)) throw new Error(`Not an act: ${act}`);
  const used = new Set();
  let plan = null;
  for (let k = 1; k <= act; k++) {
    const rng = fork(createRng(seed), `act-${k}`);
    const floors = {};
    const paper = [];
    for (let j = 1; j <= ACT_LENGTH; j++) {
      const { options, fallback } = actOptions(k, actTier(k, j), templates);
      if (!options.length) throw new Error(`No templates for act ${k} floor ${j}`);
      if (fallback) paper.push(j);
      const fresh = options.filter((t) => !used.has(t.id));
      const weight = j === ACT_LENGTH ? (t) => t.weight ?? 1 : () => 1;
      const pick = pickWeighted(rng, fresh.length ? fresh : options, weight);
      used.add(pick.id);
      floors[j] = pick.id;
    }
    plan = { act: k, material: actDef(k).material, floors, paper };
  }
  return plan;
}

/**
 * The seeded floor `floor` (1..ACT_LENGTH) of act `act`: generateFloor's
 * { setup, info }, built from the planned template on its own stream
 * (`act-<k>-floor-<j>`); info gains `act` and `material`: what the floor
 * is made of (the template's, so 'paper' where the plan fell back), whose
 * rules the setup already carries (core/floors.js buildFloor).
 */
export function actFloor(floor, seed, act, opts = {}) {
  const plan = actPlan(seed, act, opts.templates);
  const id = plan.floors[floor];
  if (!id) throw new Error(`No floor ${floor} in an act`);
  const template = (opts.templates || FLOOR_TEMPLATES).find((t) => t.id === id) || templateById(id);
  const out = generateFloor(floor, seed, { ...opts, template, stream: `act-${act}-floor-${floor}` });
  return { setup: out.setup, info: { ...out.info, act, material: templateMaterial(template) } };
}

/** The seed stream of the relic offer after clearing `floor` of act `act`. */
export function actOfferStream(act, floor) {
  return `act-${act}-offers-${floor}`;
}

/**
 * The act whose floors `run`'s waiting offer follows: the act before, on
 * the act screen (the between-acts offer), else the act being played.
 */
export function offerAct(run) {
  return atActGate(run) ? run.act.act - 1 : actOf(run);
}

/** The run after its act's boss falls: the next act's screen, or the win. */
export function nextAct(run) {
  const act = actOf(run);
  if (act >= ACT_COUNT) return { ...run, status: 'won' };
  return {
    ...run,
    hp: Math.min(run.maxHp, run.hp + ACT_HEAL),
    floor: 1,
    act: { act: act + 1, gate: true },
  };
}

/** Whether the run waits between acts (the act screen, or its relic offer). */
export function atActGate(run) {
  return !!(isLongRun(run) && run.status === 'playing' && run.act.gate);
}

/**
 * Leave the act screen: floor 1 of the act starts. Refused (the run comes
 * back unchanged) while the between-acts offer waits.
 */
export function beginAct(run) {
  if (!atActGate(run) || run.offer) return run;
  return { ...run, act: { act: run.act.act } };
}

/** Bosses beaten in a Long Fold run (0 for a Short Run). */
export function bossesBeaten(run) {
  if (!isLongRun(run)) return 0;
  return run.status === 'won' ? ACT_COUNT : run.act.act - 1;
}

/** Floors in `run` from start to finish: LONG_FLOORS, or run.lastFloor. */
export function runFloors(run) {
  return isLongRun(run) ? LONG_FLOORS : run.lastFloor;
}

/** "Act 2 · Floor 3" (HUD, pause menu, title). */
export function actLabel(act, floor) {
  return `Act ${act} · Floor ${floor}`;
}
