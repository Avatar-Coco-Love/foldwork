// Grades (D7a; spec: docs/08-roadmap.md "Grades (D7)"). Pure; no DOM.
// A Short Run can be started at a grade 1-8 (paper grades: heavier paper
// is harder to fold). Each grade adds one of endless's proven twists
// (core/twists.js) on top of the grade below, in a fixed order, so a
// grade's burdens behave, show and are recorded exactly as twists do:
// core/twists.js twistsOf(run) lists them first. Grade 0 is the plain
// run, the default; the daily, Puzzles, lessons and Long Fold are never
// graded.
//
//   run.grade   0-8 (absent reads 0: every older save is a grade 0 run)
//
//   meta.grade = {
//     open,     the highest grade open (0 until the first Crane win)
//     last,     the grade last picked (the picker's default; never above open)
//     best,     { [spirit id, or 'none']: highest grade won (1+) }
//   }
//
// Opening: winning a Short Run (the Great Crane) at grade g opens g + 1
// (up to MAX_GRADE), with any spirit: one ladder. A win raises the ladder
// only from a grade already open, so a challenge link at a higher grade
// can be played but skips no rungs. Backfill: a meta with Crane wins opens
// grade 1 (meta.grade absent; no META_VERSION bump).

import { TWIST_DEFS } from './twists.js';

/** The grades' burdens, easiest first: grade g holds the first g. Append only. */
export const GRADE_TWISTS = Object.freeze([
  'brittle-paper', 'lean-offers', 'quiet-spirits', 'no-rest', 'swarm', 'sharp-teeth', 'glass-heart', 'foil',
]);

/** The top grade. */
export const MAX_GRADE = GRADE_TWISTS.length;

/** The meta.grade.best key for a run with no spirit (as core/stats.js). */
const NO_SPIRIT = 'none';

const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** `g` as a grade: a whole number 0..MAX_GRADE (anything else reads 0; above the top, the top). */
export function clampGrade(g) {
  const n = typeof g === 'string' && /^\d+$/.test(g) ? Number(g) : g;
  return Math.min(MAX_GRADE, count(n));
}

/** A run's grade (0 for an ungraded run, older saves too). */
export function gradeOf(run) {
  return clampGrade(run && run.grade);
}

/** Whether a run started with these options may carry a grade: Short Runs only, never a daily. */
export function canGrade({ daily = null, long = false } = {}) {
  return !daily && !long;
}

/**
 * The burdens (twist ids) grade `grade` puts on `spirit`: the first
 * `grade` of GRADE_TWISTS, less any the spirit is excluded from (the
 * Crab's Foil: that rung carries nothing for it).
 */
export function gradeTwists(grade, spirit = null) {
  return GRADE_TWISTS.slice(0, clampGrade(grade))
    .filter((id) => !(TWIST_DEFS[id].excludes || []).includes(spirit));
}

/** The burdens a run's grade puts on it (core/twists.js twistsOf lists them first). */
export function runGradeTwists(run) {
  return run ? gradeTwists(gradeOf(run), run.spirit ?? null) : [];
}

/** A new player's meta.grade. */
export function emptyGrades() {
  return { open: 0, last: 0, best: {} };
}

/**
 * meta.grade read back. Absent or broken: built with the backfill (`stats`
 * is the meta's parsed stats: Crane wins open grade 1). `last` is never
 * above `open`; best grades are 1..MAX_GRADE per key.
 */
export function parseGrades(data, stats = null) {
  const backfill = stats && (count(stats.crane) > 0 || count(stats.won) > 0) ? 1 : 0;
  if (!data || typeof data !== 'object' || Array.isArray(data)) return { ...emptyGrades(), open: backfill };
  const open = Math.max(backfill, clampGrade(data.open));
  const best = {};
  if (data.best && typeof data.best === 'object' && !Array.isArray(data.best)) {
    for (const [id, g] of Object.entries(data.best)) {
      const n = clampGrade(g);
      if (n > 0) best[id] = n;
    }
  }
  return { ...data, open, last: Math.min(open, clampGrade(data.last)), best };
}

/** The highest grade open (0: none yet). */
export function gradeOpen(meta) {
  return parseGrades(meta && meta.grade, meta && meta.stats).open;
}

/** Whether `run` is a won Short Run (the Crane beaten; not a daily, Long Fold or endless finish). */
function wonShortRun(run, bossFloor) {
  return !!run && run.status === 'won' && !run.daily && !run.act && !run.endless
    && (bossFloor == null || run.lastFloor === bossFloor);
}

/**
 * The meta after a won Short Run at grade g: from an open grade, opens
 * g + 1 (capped at MAX_GRADE); any win at grade 1+ keeps the spirit's
 * best. A loss, daily, Long Fold or endless finish changes nothing; a
 * grade above the open one (a challenge link) records the best but opens
 * nothing. `bossFloor` (core/run.js BOSS_FLOOR) makes sure the run was a
 * full one.
 */
export function raiseGrade(meta, run, bossFloor = null) {
  if (!meta || !wonShortRun(run, bossFloor)) return meta;
  const grades = parseGrades(meta.grade, meta.stats);
  const g = gradeOf(run);
  const open = g <= grades.open ? Math.max(grades.open, Math.min(MAX_GRADE, g + 1)) : grades.open;
  const key = run.spirit || NO_SPIRIT;
  const best = g > 0 ? { ...grades.best, [key]: Math.max(grades.best[key] || 0, g) } : grades.best;
  return { ...meta, grade: { ...grades, open, best } };
}

/** The meta with `grade` remembered as the last pick (clamped to what is open). */
export function pickGrade(meta, grade) {
  const grades = parseGrades(meta.grade, meta.stats);
  return { ...meta, grade: { ...grades, last: Math.min(grades.open, clampGrade(grade)) } };
}
