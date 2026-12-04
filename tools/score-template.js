// Picks card `scores` for a floor template (A4, docs/08-roadmap.md "Acts
// (D3)": "scores chosen by a tool from the template's proven lines (the
// creases a solution uses, plus decoys)"). Prints the scores to paste into
// a card copy (core/floors.js CARD_COPIES).
//
// How (pickScores):
//   1. Start from the creases of the given lines (the tip's line, so the
//      tip still reads true on card), as drawn (base variant).
//   2. Every variant must win at 1 HP folding only scored lines. Where one
//      can't, its paper 1 HP line's creases are scored too (mapped back to
//      the rows as drawn: every map transform is its own inverse), and the
//      variants are tried again. Scores only ever narrow paper, so the
//      template's `needs` still hold (the tests prove them again).
//   3. Decoys: unscored straight lines that fold somewhere on the way (the
//      opening, or a board along the shortest card line), nearest a scored
//      line first, kept only where no variant's shortest card line
//      gets shorter with it (a decoy is a wrong answer, not a shortcut).
// Usage: node tools/score-template.js <templateId> ["line" ...] [--decoys n]
//        (lines are replay codes: 'u l fh4a ...')

import { allVariants, buildFloor, templateById } from '../src/core/floors.js';
import { createFloorState, act } from '../src/core/turn.js';
import { solve } from '../src/core/solver.js';
import { decodeAction } from '../src/core/replay.js';
import { SIDES, validateFold } from '../src/core/fold.js';
import { allScores, parseScore, scoreKey, sortScores, transformScore } from '../src/core/materials.js';

/** The caps the proofs run under (tests/floors.test.js PROOF). */
export const SCORE_CAPS = Object.freeze({ maxStates: 40000, maxTurns: 40 });

/** The score keys a line of actions folds along. */
export function lineScores(actions) {
  return [...new Set(actions.filter((a) => a.type === 'fold').map((a) => scoreKey(a.fold)))];
}

/** `template` as card with `scores`. */
function asCard(template, scores) {
  return { ...template, material: 'card', scores };
}

/** Paper's version of a template (no material, no scores). */
function asPaper(template) {
  const { material, scores, ...rest } = template;
  return rest;
}

/** solve() at 1 HP on variant `v` of `template`. */
function solveAt1(template, v, caps) {
  return solve(createFloorState({ ...buildFloor(template, v), hp: 1 }), caps);
}

/**
 * Card scores for `template`: { scores, used, decoys, added } (`used`: the
 * lines' and the variants' creases; `decoys`: the extra lines; `added`:
 * [variantIndex, keys] where a variant needed creases of its own). Throws
 * if a variant can't be won at 1 HP even as paper.
 */
export function pickScores(template, { lines = [], decoys = 2, caps = SCORE_CAPS } = {}) {
  const paper = asPaper(template);
  const base = buildFloor(paper);
  const { w, h } = base.board;
  const used = new Set(lines.flatMap((line) => lineScores(line.map((c) => (typeof c === 'string' ? decodeAction(c) : c)))));
  const variants = allVariants(paper);
  const added = [];
  for (let i = 0; i < variants.length; i++) {
    const v = variants[i];
    if (solveAt1(asCard(paper, sortScores([...used], w, h)), v, caps).solvable) continue;
    const own = solveAt1(paper, v, caps);
    if (!own.solvable) throw new Error(`${template.id} variant ${i}: no 1 HP win as paper`);
    const keys = lineScores(own.actions).map((k) => transformScore(k, v.transform, w, h)).filter((k) => !used.has(k));
    if (!keys.length) throw new Error(`${template.id} variant ${i}: no win on its own creases`);
    keys.forEach((k) => used.add(k));
    added.push([i, keys]);
    i = -1; // try every variant again with the new scores
  }
  const scored = sortScores([...used], w, h);
  const shortest = (scores) => variants.map((v) => solve(createFloorState(buildFloor(asCard(paper, scores), v)), caps).turns);
  const best = shortest(scored);
  const kept = [];
  // Boards a player meets on the way: the opening and each state of the
  // as-drawn floor's shortest card line.
  const boards = [base.board];
  let state = createFloorState(buildFloor(asCard(paper, scored)));
  for (const a of solve(state, caps).actions) {
    state = act(state, a).state;
    boards.push(state.board);
  }
  for (const key of decoyCandidates(boards, scored, w, h)) {
    if (kept.length >= decoys) break;
    const next = sortScores([...scored, ...kept, key], w, h);
    const turns = shortest(next);
    if (turns.every((t, i) => t !== null && t >= best[i])) kept.push(key);
  }
  return { scores: sortScores([...scored, ...kept], w, h), used: scored, decoys: sortScores(kept, w, h), added };
}

/**
 * Unscored straight lines that fold on one of `boards` (the opening and
 * the boards along a line), nearest a scored line of the same axis first
 * (then allScores order).
 */
export function decoyCandidates(boards, scored, w, h) {
  const near = (key) => {
    const s = parseScore(key);
    const same = scored.map(parseScore).filter((x) => x.axis === s.axis).map((x) => Math.abs(x.index - s.index));
    return same.length ? Math.min(...same) : Infinity;
  };
  const order = allScores(w, h);
  return order
    .filter((k) => !scored.includes(k) && 'hv'.includes(k[0]))
    .filter((k) => boards.some((board) => SIDES.some((side) => validateFold(board, { ...parseScore(k), side }).ok)))
    .sort((a, b) => near(a) - near(b) || order.indexOf(a) - order.indexOf(b));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const args = process.argv.slice(2);
  const at = args.indexOf('--decoys');
  const decoys = at >= 0 ? Number(args.splice(at, 2)[1]) : 2;
  const [id, ...lines] = args;
  const template = id && templateById(id);
  if (!template) {
    console.log('Usage: node tools/score-template.js <templateId> ["line" ...] [--decoys n]');
    process.exit(1);
  }
  const t0 = Date.now();
  const r = pickScores(template, { lines: lines.map((l) => l.split(' ').filter(Boolean)), decoys });
  for (const [i, keys] of r.added) console.log(`  variant ${i} needed ${keys.join(' ')}`);
  console.log(`${id}: scores ${JSON.stringify(r.scores).replace(/"/g, '\'')} (used ${r.used.join(' ')}; decoys ${r.decoys.join(' ') || 'none'}) ${Date.now() - t0}ms`);
}
