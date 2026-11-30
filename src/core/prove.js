// Prove & share (2.0, L3): proving a level with the solver, and checking a
// proven level again under a newer LOGIC_VERSION. Pure; no DOM. The
// worker that runs proofs off the main thread is ui/proveWorker.js (its
// message handler, proveMessage, lives here so it can be tested); the
// screens are ui/editor.js (Prove & share) and ui/levelLink.js (?level=
// links). Design: docs/08-roadmap.md "Solver-gated sharing" and
// "Versions"; OPEN-QUESTIONS "Prove and share details".
//
// A proof is the solver's shortest winning line, stored on the level as
// replay codes with the LOGIC_VERSION it was found under. It is only kept
// if it survives the level code (encode, strict decode) and replays to a
// win (checkLine): a line that can't be shared is no proof.

import { solve } from './solver.js';
import { createFloorState } from './turn.js';
import { encodeAction } from './replay.js';
import {
  lintLevel, levelSetup, checkLine, encodeLevel, decodeLevel,
} from './level.js';
import { LOGIC_VERSION } from '../config.js';

/** The editor's solver caps: the floor proofs' (docs/08-roadmap.md). */
export const PROVE_CAPS = Object.freeze({ maxStates: 40000, maxTurns: 40 });

/** What the player reads for each way a proof or a code can fail. */
export const PROVE_WORDS = Object.freeze({
  capped: 'Too big for the solver: try fewer pieces or a smaller board',
  unsolvable: 'No way to win yet',
  older: 'Made for an older version of Foldwork',
  code: 'This level code doesn\'t read',
  newer: 'Made for a newer Foldwork',
  error: 'The proof stopped: try again',
});

/** The words for decodeLevel()'s failure `reason`. */
export function codeProblemText(reason) {
  return reason === 'version' ? PROVE_WORDS.newer : PROVE_WORDS.code;
}

/**
 * Prove `level` (it must lint clean): solve it with its own spirit HP and
 * rules (levelSetup; the Frog's diagonals) within `caps`. Returns
 *   { status: 'won', level (with line and logic), par, explored }
 *   { status: 'capped' | 'unsolvable' | 'lint', explored }
 * `onProgress(explored, maxStates)` is passed on to the solver. `logic`
 * is the version to stamp (tests pass an older one).
 */
export function proveLevel(level, { caps = PROVE_CAPS, onProgress = null, logic = LOGIC_VERSION } = {}) {
  if (lintLevel(level).length) return { status: 'lint', explored: 0 };
  const result = solve(createFloorState(levelSetup(level)), {
    maxStates: caps.maxStates, maxTurns: caps.maxTurns, onProgress,
  });
  if (!result.solvable) return { status: result.capped ? 'capped' : 'unsolvable', explored: result.explored };
  const proven = { ...level, line: result.actions.map(encodeAction), logic };
  const par = soundPar(proven);
  // A line the code can't carry, or that doesn't replay to a win, can't be
  // shared: as good as no line (never expected: levels have no relics, so
  // no pocket folds or take-backs).
  if (!par) return { status: 'unsolvable', explored: result.explored };
  return {
    status: 'won', level: proven, par, explored: result.explored,
  };
}

/**
 * The par of proven `level` if its line survives the code and wins, else
 * null.
 */
export function soundPar(level) {
  const code = encodeLevel(level);
  if (!code) return null;
  const read = decodeLevel(code);
  if (!read.ok || (read.level.line || []).join() !== level.line.join()) return null;
  const check = checkLine(read.level);
  return check.won ? check.par : null;
}

/**
 * Whether `level` can be played as it is (`current`: this game's
 * LOGIC_VERSION; tests pass a newer one to fake an older level):
 *   { status: 'ready', level, par }   its line wins; `level` carries
 *                                     logic = current (re-stamped when an
 *                                     older line still wins)
 *   { status: 'prove', reason }       needs a solver run (editor caps):
 *                                     reason 'older' (its line no longer
 *                                     wins) or 'unproven' (no line)
 *   { status: 'bad' }                 doesn't lint, or its line claims
 *                                     this version and doesn't win (not a
 *                                     sound code)
 *   { status: 'newer' }               proven by a newer game
 */
export function levelStatus(level, current = LOGIC_VERSION) {
  if (lintLevel(level).length) return { status: 'bad' };
  if (!level.line || !level.line.length) return { status: 'prove', reason: 'unproven' };
  const logic = level.logic ?? current;
  if (logic > current) return { status: 'newer' };
  const check = checkLine(level);
  if (check.won) return { status: 'ready', level: logic === current ? level : { ...level, logic: current }, par: check.par };
  return logic < current ? { status: 'prove', reason: 'older' } : { status: 'bad' };
}

/**
 * The outcome of re-proving a level levelStatus() sent to the solver
 * (`reason` from it, `proof` from proveLevel): { status: 'ready', level,
 * par } or { status: 'failed', text } in words. A level proven before
 * that can't be proven now was made for an older game; an unproven one
 * says why the proof failed.
 */
export function reproveOutcome(reason, proof) {
  if (proof && proof.status === 'won') return { status: 'ready', level: proof.level, par: proof.par };
  if (reason === 'older') return { status: 'failed', text: PROVE_WORDS.older };
  return { status: 'failed', text: PROVE_WORDS[proof && proof.status] || PROVE_WORDS.unsolvable };
}

/** "2 folds, 9 turns": a par in words. */
export function parText(par) {
  const n = (k, one) => `${k} ${one}${k === 1 ? '' : 's'}`;
  return `${n(par.folds, 'fold')}, ${n(par.turns, 'turn')}`;
}

/**
 * The proof worker's message handler (ui/proveWorker.js): `data` is
 * { id, level }; `post` gets { id, progress: { explored, max } } now and
 * then, and { id, result } (proveLevel's) once. Never throws: a failure
 * posts { status: 'error' }.
 */
export function proveMessage(data, post) {
  const { id, level } = data || {};
  let result;
  try {
    result = proveLevel(level, { onProgress: (explored, max) => post({ id, progress: { explored, max } }) });
  } catch {
    result = { status: 'error', explored: 0 };
  }
  post({ id, result });
}
