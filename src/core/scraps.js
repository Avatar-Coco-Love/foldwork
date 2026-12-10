// Paper scraps (docs/03 meta-progression, Phase 7a): what a finished run
// earns. Pure; no DOM. The meta store (core/meta.js) banks it.
//
// Rates (user's choice, 7a; tune in Phase 9): per floor cleared, per enemy
// killed by a fold (core/turn.js foldKills), and a bonus for beating the
// Great Crane. A lost run keeps everything it earned; only the boss bonus
// is out of reach.

import { BOSS_FLOOR } from './run.js';
import { runHooks } from './relics.js';
import { cranesAgain } from './endless.js';
import { TWIST_SCRAPS } from './twists.js';
import { gradeOf, runGradeTwists } from './grades.js';
import { isLongRun, bossesBeaten } from './acts.js';

export const SCRAP_RATES = Object.freeze({
  floor: 5, foldKill: 2, boss: 25, twist: TWIST_SCRAPS,
});

/**
 * The scraps a won or lost run earns: { lines: [{ id, label, count, each,
 * amount }], total }. Lines with nothing earned are left out. Relics with
 * a `scraps(earned, run)` hook (Lucky Scrap) change the
 * result and may add a line of their own.
 */
export function runScraps(run, rates = SCRAP_RATES) {
  const bossWon = run.status === 'won' && run.lastFloor === BOSS_FLOOR;
  // An endless run (core/endless.js) banked everything up to its win
  // then; it earns what came after: floors, fold kills, and the boss bonus
  // for each Crane beaten again.
  const since = (run.endless && run.endless.won) || { cleared: 0, foldKills: 0 };
  // Long Fold (core/acts.js): the boss bonus for each act's boss beaten.
  // A graded run (D7, core/grades.js): each burden pays like a twist, per
  // floor cleared (since the win, for an endless run).
  const floors = Math.max(0, (run.cleared || 0) - since.cleared);
  const burdens = runGradeTwists(run).length;
  const cranes = run.endless ? cranesAgain(run) : isLongRun(run) ? bossesBeaten(run) : (bossWon ? 1 : 0);
  const lines = [
    { id: 'floors', label: 'Floors cleared', count: floors, each: rates.floor },
    { id: 'foldKills', label: 'Fold kills', count: Math.max(0, (run.foldKills || 0) - since.foldKills), each: rates.foldKill },
    { id: 'boss', label: run.endless ? 'Great Crane again' : isLongRun(run) ? 'Act bosses' : 'Great Crane', count: cranes, each: rates.boss },
    // Endless twists (core/twists.js): per floor cleared per twist held.
    { id: 'twists', label: 'Twists (per floor each)', count: (run.endless && run.endless.twistFloors) || 0, each: rates.twist ?? TWIST_SCRAPS },
    { id: 'grade', label: `Grade ${gradeOf(run)} (per floor each)`, count: burdens * floors, each: rates.twist ?? TWIST_SCRAPS },
  ]
    .map((line) => ({ ...line, amount: line.count * line.each }))
    .filter((line) => line.amount > 0);
  const earned = { lines, total: lines.reduce((sum, line) => sum + line.amount, 0) };
  return runHooks(run.relics || [], 'scraps', earned, run);
}
