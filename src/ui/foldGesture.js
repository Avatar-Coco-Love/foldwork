// Fold gesture math: turns a drag or key presses into a crease. Pure (no
// DOM), so it is unit tested; ui/input.js feeds it pointer and key events.
//
// Drag model, like real paper: you grab the paper where the drag starts and
// pull it, so the crease is the perpendicular bisector of the drag (its
// midpoint), snapped to the nearest grid line. The dominant drag direction
// picks the axis (a diagonal too, when unlocked). The start cell is always
// on the folding side. In pocket mode (Pocket Fold) the crease is straight
// and only the start cell's lane folds: its row for a 'v' crease, its
// column for an 'h' one. On card (X1: `scores`, the floor's
// rules.scores) the crease snaps to the nearest scored line of its axis,
// and the keyboard steps from score to score.

import { AXES, axesFor, pocketLanes } from '../core/fold.js';

/** Scored indexes on `axis` (ascending), or null when every line folds. */
function scoredOn(scores, axis) {
  if (!scores) return null;
  return scores.filter((k) => k[0] === axis).map((k) => Number(k.slice(1))).sort((a, b) => a - b);
}

/** The scored index on `axis` nearest `index`, or `index` when not on card or none is scored there. */
function nearestScore(scores, axis, index) {
  const list = scoredOn(scores, axis);
  if (!list || !list.length) return index;
  return list.reduce((best, i) => (Math.abs(i - index) < Math.abs(best - index) ? i : best), list[0]);
}

/** Axes a crease may take: diagonals when unlocked, or when a diagonal is scored. */
function axesWith(diagonal, scores) {
  if (!scores) return axesFor({ diagonal });
  const scored = axesFor({ diagonal: true }).filter((axis) => scoredOn(scores, axis).length);
  return scored.length ? scored : axesFor({ diagonal });
}

/** Drag shorter than this (in cells) is not a fold gesture yet (e.g. a tap). */
export const MIN_DRAG_CELLS = 0.5;
/** Pointer this far (in cells) outside the board means "abort the fold". */
export const OFF_BOARD_CELLS = 0.6;

/** Point in CSS px → board-local position in cell units (may be outside). */
export function toCellUnits(layout, px, py) {
  return { x: (px - layout.boardX) / layout.cellSize, y: (py - layout.boardY) / layout.cellSize };
}

export function isOffBoard(layout, px, py) {
  const p = toCellUnits(layout, px, py);
  const m = OFF_BOARD_CELLS;
  return p.x < -m || p.y < -m || p.x > layout.cols + m || p.y > layout.rows + m;
}

/** Drags within this angle (degrees) of a diagonal snap to a diagonal crease. */
export const DIAGONAL_SNAP_DEG = 22.5;
const DIAGONAL_RATIO = Math.tan((DIAGONAL_SNAP_DEG * Math.PI) / 180);

/**
 * Crease for a drag from `start` to `current` (CSS px). Returns
 * { axis, index, side } or null when the drag is too short, starts off the
 * board, or the snapped crease would not leave the start cell on the folding
 * side moving in the drag direction (a diagonal's hinge cells never are).
 * With `diagonal`, a drag close to 45° gives a diagonal crease; with
 * `pocket`, the crease is straight and folds the start cell's lane only.
 */
export function creaseFromDrag(layout, start, current, { diagonal = false, pocket = false, scores = null } = {}) {
  const a = toCellUnits(layout, start.x, start.y);
  const b = toCellUnits(layout, current.x, current.y);
  const startCol = Math.floor(a.x);
  const startRow = Math.floor(a.y);
  if (startCol < 0 || startRow < 0 || startCol >= layout.cols || startRow >= layout.rows) return null;

  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const ax = Math.abs(dx);
  const ay = Math.abs(dy);
  if (Math.max(ax, ay) < MIN_DRAG_CELLS) return null;

  // The drag runs along the crease's normal: horizontal drag → 'v' crease,
  // down-right drag → 'a' (the "/" line), up-right drag → 'd' (the "\" line).
  let axis;
  const diagonals = diagonal || (!!scores && scores.some((k) => AXES[k[0]] && AXES[k[0]].diagonal));
  if (diagonals && !pocket && Math.min(ax, ay) >= Math.max(ax, ay) * DIAGONAL_RATIO) axis = dx * dy > 0 ? 'a' : 'd';
  else axis = ax >= ay ? 'v' : 'h';
  const board = { w: layout.cols, h: layout.rows };
  const geo = AXES[axis];
  const lines = geo.lineCount(board);
  if (lines < 1) return null;

  // Snap the drag's midpoint to the nearest line (lines are 1 apart in n·p).
  const [nx, ny] = geo.normal;
  const mid = (nx * (a.x + b.x) + ny * (a.y + b.y)) / 2;
  const index = nearestScore(scores, axis, Math.min(lines, Math.max(1, Math.round(mid - geo.offset(board, 0)))));

  // Dragging along +n means the folding half is the 'before' half.
  const side = nx * dx + ny * dy > 0 ? 'before' : 'after';
  const crease = { axis, index, side };
  if (pocket) crease.pocket = axis === 'v' ? startRow : startCol;
  return geo.onFoldingSide(crease, startCol, startRow, board) ? crease : null;
}

/**
 * Keyboard fold mode starts at the vertical centre line, left half folding
 * (in pocket mode, its middle row only).
 */
export function defaultCrease(board, { pocket = false, scores = null } = {}) {
  if (scores && scores.length && !pocket) {
    const axis = axesWith(false, scores)[0];
    return centreCrease(board, axis, 'before', false, scores);
  }
  const crease = board.w > 1
    ? { axis: 'v', index: Math.floor(board.w / 2), side: 'before' }
    : { axis: 'h', index: Math.floor(board.h / 2), side: 'before' };
  if (pocket) crease.pocket = Math.floor(pocketLanes(board, crease.axis) / 2);
  return crease;
}

/** Key → the direction it pushes the crease, in cell units. */
const KEY_DIRS = {
  ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0],
  ArrowRight: [1, 0], d: [1, 0], D: [1, 0],
  ArrowUp: [0, -1], w: [0, -1], W: [0, -1],
  ArrowDown: [0, 1], s: [0, 1], S: [0, 1],
};

/** The crease line of `axis` nearest the board's centre (its middle lane, for a pocket fold). */
function centreCrease(board, axis, side, pocket = false, scores = null) {
  const lines = AXES[axis].lineCount(board);
  if (lines < 1) return null;
  const crease = { axis, index: nearestScore(scores, axis, Math.max(1, Math.floor((lines + 1) / 2))), side };
  if (pocket) crease.pocket = Math.floor(pocketLanes(board, axis) / 2);
  return crease;
}

/**
 * Keyboard fold mode. Arrows/WASD push the crease that way: on a vertical
 * or horizontal crease, the other pair switches axis (starting at the
 * centre line); a diagonal moves with any arrow. F flips which side folds.
 * With `diagonal`, R turns the crease to the next axis (v → h → d → a),
 * starting at that axis's centre line. A pocket crease (Pocket Fold) stays
 * straight: the arrows along it move its lane, and R turns it v ↔ h.
 * Returns the new crease, or the same object if the key does nothing.
 */
export function stepCrease(board, crease, key, { diagonal = false, scores = null } = {}) {
  const pocket = crease.pocket != null;
  if (key === 'f' || key === 'F') {
    return { ...crease, side: crease.side === 'before' ? 'after' : 'before' };
  }
  if (key === 'r' || key === 'R') {
    if (pocket) return centreCrease(board, crease.axis === 'v' ? 'h' : 'v', crease.side, true) || crease;
    const axes = axesWith(diagonal, scores);
    if (axes.length < 2) return crease;
    for (let n = 1; n < axes.length; n++) {
      const next = centreCrease(board, axes[(axes.indexOf(crease.axis) + n) % axes.length], crease.side, false, scores);
      if (next) return next;
    }
    return crease;
  }
  const dir = KEY_DIRS[key];
  if (!dir) return crease;
  const [nx, ny] = AXES[crease.axis].normal;
  const push = nx * dir[0] + ny * dir[1];
  if (push === 0 && pocket) {
    const lane = Math.min(pocketLanes(board, crease.axis) - 1, Math.max(0, crease.pocket + dir[0] + dir[1]));
    return lane === crease.pocket ? crease : { ...crease, pocket: lane };
  }
  if (push === 0) return centreCrease(board, dir[0] ? 'v' : 'h', crease.side, false, scores) || crease;
  const list = !pocket && scoredOn(scores, crease.axis);
  if (list && list.length) {
    const next = push > 0 ? list.find((i) => i > crease.index) : [...list].reverse().find((i) => i < crease.index);
    return next == null ? crease : { ...crease, index: next };
  }
  const lines = AXES[crease.axis].lineCount(board);
  const index = Math.min(lines, Math.max(1, crease.index + Math.sign(push)));
  return index === crease.index ? crease : { ...crease, index };
}

export function sameCrease(a, b) {
  if (a === b) return true;
  if (!a || !b) return false;
  return a.axis === b.axis && a.index === b.index && a.side === b.side && (a.pocket ?? null) === (b.pocket ?? null);
}

// --- Scripts for the lesson demos (D4: ui/lessonPlayer.js) ------------------
// The inverses of the gesture maths above: the drag and the keys that give
// a crease, so the ghost hand does exactly what a player would.

/** A unit layout (cell units as px) for a board: creaseFromDrag works on it directly. */
function unitLayout(board) {
  return { boardX: 0, boardY: 0, cellSize: 1, cols: board.w, rows: board.h };
}

/**
 * A drag that gives `crease` back through creaseFromDrag: { from, to } in
 * cell units (board-local; (0,0) is the board's top-left corner). It
 * grabs a folding-side cell's centre and ends on that cell's landing
 * spot, the farthest such cell whose landing is on the board (grab the far
 * side and pull it over, like paper), in lane `lane` when that works (the
 * row of a 'v' crease, the column of an 'h' one; default the middle lane).
 * Null if no drag gives the crease.
 * `opts`: { diagonal, pocket, scores } as for creaseFromDrag, and `lane`.
 */
export function dragFor(board, crease, opts = {}) {
  const geo = AXES[crease.axis];
  if (!geo) return null;
  const layout = unitLayout(board);
  const gesture = { diagonal: !!opts.diagonal, pocket: crease.pocket != null, scores: opts.scores || null };
  const centreLane = crease.axis === 'h' ? Math.floor((board.w - 1) / 2) : Math.floor((board.h - 1) / 2);
  const lane = opts.lane != null ? opts.lane : crease.pocket != null ? crease.pocket : centreLane;
  let best = null;
  for (let row = 0; row < board.h; row++) {
    for (let col = 0; col < board.w; col++) {
      if (!geo.onFoldingSide(crease, col, row, board)) continue;
      const to = geo.mirror(crease, col, row, board);
      if (to.col < 0 || to.row < 0 || to.col >= board.w || to.row >= board.h) continue;
      const from = { x: col + 0.5, y: row + 0.5 };
      const end = { x: to.col + 0.5, y: to.row + 0.5 };
      if (!sameCrease(creaseFromDrag(layout, from, end, gesture), crease)) continue;
      const along = crease.axis === 'h' ? col : row;
      const length = Math.hypot(end.x - from.x, end.y - from.y);
      // In the asked lane first, then the longest drag, then the lane nearest it.
      const score = [along === lane ? 0 : 1, -length, Math.abs(along - lane)];
      if (!best || lessThan(score, best.score)) best = { from, to: end, score };
    }
  }
  return best && { from: best.from, to: best.to };
}

function lessThan(a, b) {
  for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i] < b[i];
  return false;
}

/** The keys fold mode steps with, in the order keysFor tries them. */
const STEP_KEYS = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'f', 'r'];

/**
 * The fewest key presses that fold along `crease`: ['F', ...steps,
 * 'Enter'] (KeyboardEvent.key names; 'f' flips, 'r' turns), found
 * breadth-first over stepCrease from defaultCrease, as ui/input.js plays
 * them. `opts`: { diagonal, scores } as for stepCrease. Null if the keys
 * can't reach it.
 */
export function keysFor(board, crease, opts = {}) {
  const pocket = crease.pocket != null;
  const options = { diagonal: !!opts.diagonal, scores: opts.scores || null };
  const start = defaultCrease(board, { pocket, scores: options.scores });
  // Breadth-first over (crease, last key): among lists of the same length
  // the one that changes key least comes first ("↓ ↓" rather than "↑ ↓"),
  // which reads better on a caption.
  const id = (c, last) => `${c.axis}${c.index}${c.side}${c.pocket ?? ''}:${last}`;
  let level = [{ crease: start, keys: [], changes: 0 }];
  const seen = new Set([id(start, '')]);
  while (level.length) {
    const hits = level.filter((n) => sameCrease(n.crease, crease));
    if (hits.length) {
      const best = hits.reduce((a, b) => (b.changes < a.changes ? b : a));
      return ['F', ...best.keys, 'Enter'];
    }
    const found = [];
    for (const node of level) {
      const last = node.keys[node.keys.length - 1];
      for (const key of STEP_KEYS) {
        const to = stepCrease(board, node.crease, key, options);
        if (to === node.crease || seen.has(id(to, key))) continue;
        found.push({ crease: to, keys: [...node.keys, key], changes: node.changes + (last && last !== key ? 1 : 0) });
      }
    }
    // Fewest changes first, so the one kept for each state is its best.
    found.sort((a, b) => a.changes - b.changes);
    level = found.filter((n) => {
      const k = id(n.crease, n.keys[n.keys.length - 1]);
      if (seen.has(k)) return false;
      seen.add(k);
      return true;
    });
  }
  return null;
}

/**
 * How long each part of a lesson demo takes (ms), from the motion
 * settings ({ speed, reducedMotion }: ctx.motion()): a drag glides over
 * `drag`, a tap over `tap`, each key cap lights for `key`, and `beat` is
 * the pause after a turn's own clips before the next step. Divided by
 * the speed like every fx duration. Reduced motion has no glide (still
 * frames, advanced by Step), so its times are 0.
 */
export function demoTiming({ speed = 1, reducedMotion = false } = {}) {
  const s = speed > 0 ? speed : 1;
  const ms = (base) => (reducedMotion ? 0 : Math.round(base / s));
  return { drag: ms(900), tap: ms(350), key: ms(300), beat: ms(700) };
}
