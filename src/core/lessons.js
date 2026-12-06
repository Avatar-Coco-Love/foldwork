// The Tutorial's lessons (D4, docs/08-roadmap.md "Tutorial (D4)"). Plain
// data plus pure helpers; no DOM. Each lesson is one idea on a small
// board, in up to three parts; each part is watched (its demo line plays
// through the real rules, with a ghost hand and captions:
// ui/lessonPlayer.js) and then tried: any line that reaches the part's
// goal passes, checked on the state after each action (LESSON_GOALS),
// never by matching the demo's moves.
//
//   Lesson = { id, title, parts, hints, after? }
//     hints   hint ids (core/hints.js) the lesson shows being done
//             (TU3: Show me links, lessonFor)
//     after   what the done panel suggests next besides the next lesson:
//             'puzzles' (after lessons 3 and 6) or 'run' (the last)
//   Part = { rows, under?, on?, charges, material?, scores?, goal, needs,
//            verb?, steps, try }
//     rows / under / on   core/maps.js map rows (parseMap): the board
//     charges             fold charges (HP is the player's default)
//     material / scores   core/materials.js (absent: paper)
//     verb                a fold verb the part lends (core/verbs.js;
//                         rules.verb, once on the board like a run's)
//     goal                a LESSON_GOALS id
//     needs               what the part can't be passed without, proven
//                         by tests/lessons.test.js: 'fold' (no goal line
//                         without folds), 'lift' (none with rules.noLifts),
//                         'wait' (the demo line without its waits gets
//                         bitten), 'tack' (the demo line misses the goal
//                         with the part's tacks as plain floor), 'verb'
//                         (none without the part's verb)
//     steps               the demo line, in order (below)
//     try                 the prompt once it's the player's turn
//   Step = { say?, code?, preview?, cancel?, refused?, lane? }
//     say       the caption, shown before the step's input starts and kept
//               until the next step's (a step without one keeps it)
//     code      a replay code (core/replay.js): the action the step plays
//     preview   the fold `code` is dragged (or keyed) and held, its
//               preview shown, not played
//     cancel    the held fold is cancelled (dragged off the board, or Esc)
//     refused   the reason act() is expected to refuse `code` with (the
//               ghost's drag springs back, ui/lessonPlayer.js, and the
//               floor's own refusal note shows)
//     lane      the row (a 'v' fold) or column (an 'h' fold) the ghost's
//               drag runs along (ui/foldGesture.js dragFor); default the
//               middle one
//   A step with neither `code` nor `cancel` is a caption on its own.

import { parseMap } from './maps.js';
import { decodeAction } from './replay.js';
import { materialRules } from './materials.js';
import { findCreature } from './board.js';
import { bossIds } from './boss.js';
import { PLAYER_ID } from './turn.js';
import { verbInfo, isVerbId } from './verbs.js';

export const LESSONS = Object.freeze([
  {
    id: 'walk',
    title: 'Walking',
    hints: [],
    parts: [{
      rows: [
        '. . E .',
        '. # # .',
        '. . . .',
        '. @ . .',
      ],
      charges: 0,
      goal: 'exit',
      needs: [],
      steps: [
        { say: 'You are the paper figure. Reach the stairs to clear a floor.', code: 'u' },
        { say: 'Walls block you; walk around.', code: 'l' },
        { code: 'u' },
        { say: 'Moves are free: only folds cost charges.', code: 'u' },
        { code: 'r' },
        { code: 'r' },
      ],
      try: 'Walk to the stairs.',
    }],
  },
  {
    id: 'fold',
    title: 'Your first fold',
    hints: ['fold-drag', 'fold-bridge', 'undo'],
    parts: [{
      rows: [
        '. . E .',
        '. . . .',
        'o o o o',
        '. . . .',
        '. . @ .',
      ],
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'The stairs are across a gap you can\'t walk over.' },
        { say: 'Drag across the board: the outline shows where every tile will land before you let go.', code: 'fh1b', preview: true },
        { say: 'That leaves the gap. Drag off the board to cancel.', cancel: true },
        { say: 'Fold paper onto yourself and you\'re pinned under it: you can\'t move.', code: 'fv2b', lane: 4 },
        { say: 'Undo takes back your last fold for free, charge and all.', code: 'z' },
        { say: 'Fold the far side over the gap: the stairs land in front of you.', code: 'fh2b', lane: 2 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Fold the stairs over to you.',
    }],
  },
  {
    id: 'lift',
    title: 'Ride and lift',
    hints: ['lift-flap'],
    after: 'puzzles',
    parts: [{
      rows: [
        'E . o . .',
        '. . o . .',
        'o o o o o',
        '. . o . @',
      ],
      charges: 3,
      goal: 'exit',
      needs: ['fold', 'lift'],
      steps: [
        { say: 'Anything standing on paper rides along when it folds.' },
        { say: 'Fold the left side over: it lands next to you.', code: 'fv2b', lane: 3 },
        { say: 'Step onto the flap.', code: 'l' },
        { say: 'Fold the same line from the other side: only the flap lifts back, and you ride back with it (the ↺ tag).', code: 'fv2a', lane: 3 },
        { say: 'Now fold your row up and walk to the stairs.', code: 'fh3a', lane: 1 },
        { code: 'u' },
        { code: 'u' },
      ],
      try: 'Ride the flap over and back, then reach the stairs.',
    }],
  },
  {
    id: 'keys',
    title: 'Keys, plates and gates',
    hints: ['key-lock', 'plate-gate', 'thick-stack'],
    parts: [{
      rows: [
        '# E # #',
        '# L # #',
        '. . . k',
        '. @ . .',
      ],
      charges: 0,
      goal: 'exit',
      needs: [],
      steps: [
        { say: 'Walk onto a key to pick it up, then walk into a lock to open it.', code: 'u' },
        { code: 'r' },
        { say: 'You carry the key now.', code: 'r' },
        { say: 'Back to the lock.', code: 'l' },
        { code: 'l' },
        { say: 'Walk into the lock: it opens and you step in.', code: 'u' },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Pick up the key, open the lock and reach the stairs.',
    }, {
      rows: [
        '# E # #',
        '# a # #',
        '. . . .',
        '. 1 @ .',
      ],
      // The top two rows are three sheets thick: full stacks.
      under: [
        ['. . . .', '. . . .', '_ _ _ _', '_ _ _ _'],
        ['. . . .', '. . . .', '_ _ _ _', '_ _ _ _'],
      ],
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'A gate opens while someone stands on the plate with the same mark.' },
        { say: 'The top rows are three sheets thick (see the stacked edges): a full stack, so nothing can land on it.' },
        { say: 'Step onto the plate: the gate opens.', code: 'l' },
        { say: 'Fold your row up to the gate: you ride the plate along, so it stays open.', code: 'fh3a', lane: 3 },
        { say: 'Step into the gate: it can\'t close on you.', code: 'u' },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Get through the gate.',
    }],
  },
  {
    id: 'mites',
    title: 'Mites: bump and pin',
    hints: ['mite-bump', 'pin', 'pinned-self', 'fold-enemies'],
    parts: [{
      rows: [
        '# E # #',
        '. . . .',
        '. m . .',
        '. . . .',
        '. @ . .',
      ],
      charges: 0,
      goal: 'unhurt',
      needs: ['wait'],
      steps: [
        { say: 'A Mite steps toward you each turn. Once it\'s next to you, it bites on its next turn.' },
        { say: 'Wait a turn: it steps up next to you.', code: 'w' },
        { say: 'Walk into it to hit it first. One hit tears a Mite.', code: 'u' },
        { say: 'The way is clear.', code: 'u' },
        { code: 'u' },
        { code: 'u' },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Get past the Mite without getting bitten.',
    }, {
      rows: [
        '. . E .',
        '. . m .',
        'o o o o',
        '. . . .',
        '. . @ .',
      ],
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'Paper folded onto a creature pins it: it can\'t move or bite.' },
        { say: 'Fold your side up over the gap: you ride along and land on the Mite.', code: 'fh3a', lane: 3 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Pin the Mite and reach the stairs.',
    }],
  },
  {
    id: 'drop',
    title: 'Drop through a void',
    hints: ['brute-heavy'],
    after: 'puzzles',
    parts: [{
      rows: [
        '# E # #',
        '# . # #',
        '# B # #',
        '. o . .',
        '@ . . .',
      ],
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'A Card Brute is too heavy to pin, and it blocks the hall.' },
        { say: 'But a void folded onto a creature drops it through the floor.' },
        { say: 'Step under the gap.', code: 'r' },
        { say: 'Fold the gap up onto the Brute, riding along.', code: 'fh3a', lane: 2 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Drop the Brute and reach the stairs.',
    }],
  },
  {
    id: 'ink',
    title: 'Ink and tacks',
    hints: ['ink', 'tack'],
    parts: [{
      rows: [
        '. . E .',
        'i i i i',
        '. . . .',
        '. @ . .',
      ],
      charges: 1,
      goal: 'unhurt',
      needs: ['fold'],
      steps: [
        { say: 'Stepping onto ink costs 1 HP, and this row is all ink.' },
        { say: 'Step under the stairs.', code: 'u' },
        { code: 'r' },
        { say: 'Plain paper folded onto ink just turns to ink, but a tile like the stairs covers it.', code: 'fh1b', lane: 2 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Reach the stairs without stepping on ink.',
    }, {
      rows: [
        '# m E #',
        'o o o o',
        'o o o o',
        '. . . .',
        '. @ . .',
      ],
      // The Mite stands on a tack.
      on: [
        '_ h _ _',
        '_ _ _ _',
        '_ _ _ _',
        '_ _ _ _',
        '_ _ _ _',
      ],
      charges: 1,
      goal: 'unhurt',
      needs: ['fold', 'tack'],
      steps: [
        { say: 'The Mite stands on a tack (the round pin head under it).' },
        { say: 'A tack holds its tile, and whatever stands on it, while the rest folds.' },
        { say: 'Step up, right under the Mite.', code: 'u' },
        { say: 'Fold the stairs down: the Mite on the tack stays behind.', code: 'fh2b', lane: 2 },
        { say: 'Step onto the stairs.', code: 'r' },
      ],
      try: 'Reach the stairs without getting bitten.',
    }],
  },
  {
    id: 'materials',
    title: 'Foil and card',
    hints: ['foil', 'card'],
    parts: [{
      rows: [
        '. . E .',
        '. . . .',
        'o o o o',
        '. . . .',
        '. . @ .',
      ],
      material: 'foil',
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'This board is foil. Foil keeps its creases: a folded flap can\'t be lifted back.' },
        { say: 'Fold the near side up: oops, it lands on the stairs.', code: 'fh2a', lane: 1 },
        { say: 'Folding it back off is a lift, and foil says no.', code: 'fh2b', refused: 'no-lift', lane: 1 },
        { say: 'Undo still takes back your last fold, charge and all.', code: 'z' },
        { say: 'Fold the far side down instead: the stairs land in front of you.', code: 'fh2b', lane: 2 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Reach the stairs on foil.',
    }, {
      rows: [
        '. . E .',
        '. . . .',
        'o o o o',
        '. . . .',
        '. . @ .',
      ],
      material: 'card',
      scores: ['h3'],
      charges: 1,
      goal: 'exit',
      needs: ['fold'],
      steps: [
        { say: 'This board is card. Card bends only along its scored lines, the dashed ones.' },
        { say: 'The only score is on your side: fold your bank up over the gap, riding along.', code: 'fh3a', lane: 3 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Reach the stairs on card.',
    }],
  },
  {
    id: 'crane',
    title: 'The Great Crane',
    hints: ['crane-telegraph', 'crane-swat', 'crane-lift', 'crane-sheet', 'crane-minions', 'crane-double'],
    parts: [{
      rows: [
        'o o . o o',
        'o . G . o',
        '. . . . .',
        '. . . . .',
        '. . . . .',
        '. . @ . .',
      ],
      charges: 0,
      goal: 'dodge',
      needs: [],
      steps: [
        { say: 'The Crane folds the floor too. It marks a crease (the dashed line and hatched tiles), then folds it next turn.' },
        { say: 'Take a step and watch it mark one.', code: 'u' },
        { say: 'Step off the hatched tiles before it folds.', code: 'u' },
      ],
      try: 'Let it fold without hitting you.',
    }, {
      rows: [
        '. . G . .',
        '. . . . .',
        'o o o o o',
        '. . . . .',
        '. . @ . .',
      ],
      charges: 2,
      goal: 'hit',
      needs: ['fold'],
      steps: [
        { say: 'Only folds hurt it: drop a void on it.' },
        { say: 'Fold it to your side of the board first.', code: 'fh1b', lane: 1 },
        { say: 'Then fold the gap up onto it.', code: 'fh2a', lane: 1 },
      ],
      try: 'Hurt the Crane once.',
    }],
  },
  {
    id: 'mantis',
    title: 'The Grand Mantis',
    hints: ['mantis-telegraph', 'mantis-cut', 'mantis-slice', 'mantis-smooth', 'mantis-quick', 'mantis-sheet'],
    parts: [{
      rows: [
        '. . N . .',
        '. . . . .',
        '. . . . .',
        '. . . . .',
        '. . @ . .',
      ],
      // Card with no scores: nothing folds until the Mantis cuts.
      material: 'card',
      scores: [],
      charges: 2,
      goal: 'hit',
      needs: ['fold'],
      steps: [
        { say: 'The Mantis never folds: its blades cut the card. This card has no scores yet, so nothing folds.' },
        { say: 'Walk up to it.', code: 'u' },
        { code: 'u' },
        { say: 'It marks the line between you (the sawtooth line), and cuts it next turn.', code: 'u' },
        { say: 'Step away from the line.', code: 'd' },
        { say: 'Its cut is a scored line now: fold your side over the cut onto it.', code: 'fh1a', lane: 1 },
      ],
      try: 'Hurt the Mantis once.',
    }],
  },
  {
    // V3 (D5): one part per verb. A run carries one verb, bought in the
    // Shop; each part here lends the player its verb (part `verb`).
    id: 'verbs',
    title: 'Fold verbs',
    hints: ['verb-tuck', 'verb-flip', 'verb-pleat'],
    after: 'run',
    parts: [{
      rows: [
        '@ . E W',
        '# . . .',
        '. . . .',
      ],
      verb: 'tuck',
      charges: 1,
      goal: 'unhurt',
      needs: ['fold', 'verb'],
      steps: [
        { say: 'A fold verb changes how one fold a floor lands. A run can carry one, from the Shop.' },
        { say: 'The Paper Wasp stings along its row, and you stand in it.' },
        { say: 'A plain fold of its column would stand it on the stairs.', code: 'fv3a', preview: true },
        { cancel: true },
        { say: 'Tuck slides the side under instead: the stairs stay on top, and the Wasp is pinned beneath.', code: 'fv3at' },
        { say: 'Walk to the stairs.', code: 'r' },
        { code: 'r' },
      ],
      try: 'Tuck the Wasp away and reach the stairs unhurt.',
    }, {
      rows: [
        '. . . .',
        '. @ . .',
      ],
      // The stairs lie under the corner's top sheet.
      under: [[
        'E _ _ _',
        '_ _ _ _',
      ]],
      verb: 'flip',
      charges: 1,
      goal: 'exit',
      needs: ['fold', 'verb'],
      steps: [
        { say: 'The corner tile is thick: the stairs are buried under its top sheet.' },
        { say: 'Step up.', code: 'u' },
        { say: 'Flip lands each stack it moves upside down, so the stairs come out on top.', code: 'fv2bf' },
        { say: 'Step onto the stairs.', code: 'r' },
      ],
      try: 'Flip the stairs to the top and reach them.',
    }, {
      rows: [
        '# # # #',
        'E . . .',
        'o o o o',
        '. . . .',
        '# @ # #',
      ],
      verb: 'pleat',
      charges: 1,
      goal: 'exit',
      needs: ['fold', 'verb'],
      steps: [
        { say: 'Pleat moves a side one step across the crease, instead of turning it over.' },
        { say: 'Step up, then left: the stairs are across the gap.', code: 'u' },
        { code: 'l' },
        { say: 'A plain fold of the top would carry the stairs over the gap, but turn the walls over onto you.', code: 'fh2b', preview: true, lane: 2 },
        { cancel: true },
        { say: 'Pleat it: the top slides down one step, so the stairs cross the gap and the walls stop short.', code: 'fh2bl', lane: 2 },
        { say: 'Step onto the stairs.', code: 'u' },
      ],
      try: 'Pleat the stairs over the gap and reach them.',
    }],
  },
]);

/**
 * All eleven lessons in order (the Tutorial screen's list; a lesson planned
 * but not in LESSONS shows as coming soon).
 */
export const LESSON_PLAN = Object.freeze([
  { id: 'walk', title: 'Walking' },
  { id: 'fold', title: 'Your first fold' },
  { id: 'lift', title: 'Ride and lift' },
  { id: 'keys', title: 'Keys, plates and gates' },
  { id: 'mites', title: 'Mites: bump and pin' },
  { id: 'drop', title: 'Drop through a void' },
  { id: 'ink', title: 'Ink and tacks' },
  { id: 'materials', title: 'Foil and card' },
  { id: 'crane', title: 'The Great Crane' },
  { id: 'mantis', title: 'The Grand Mantis' },
  { id: 'verbs', title: 'Fold verbs' },
]);

/** The built lesson with `id`, or null. */
export function lessonById(id) {
  return LESSONS.find((l) => l.id === id) || null;
}

/** A lesson's number in the plan (1-10), or 0. */
export function lessonNumber(id) {
  return LESSON_PLAN.findIndex((l) => l.id === id) + 1;
}

/** The next built lesson after `id`, or null. */
export function nextLesson(id) {
  const i = LESSONS.findIndex((l) => l.id === id);
  return i >= 0 ? LESSONS[i + 1] || null : null;
}

/** The lesson that shows hint `hintId` being done, or null (TU3: Show me). */
export function lessonFor(hintId) {
  return LESSONS.find((l) => l.hints.includes(hintId)) || null;
}

/** createFloorState() options for a part: its board, charges, material rules and verb. */
export function lessonSetup(part) {
  const { board, player, enemies } = parseMap(part.rows, { under: part.under || [], on: part.on || null });
  const rules = {
    ...(part.material ? materialRules(part.material, part.scores || null) : {}),
    ...(part.verb ? { verb: part.verb } : {}),
  };
  return { board, player, enemies, charges: part.charges, ...(Object.keys(rules).length ? { rules } : {}) };
}

/** The action a step plays (decoded), or null for a caption or a cancel. */
export function stepAction(step) {
  return step.code ? decodeAction(step.code) : null;
}

/** What a step asks of the input, for howText: an action, or { type: 'preview' | 'cancel' | 'none' }. */
export function stepKind(step) {
  if (step.cancel) return { type: 'cancel' };
  if (!step.code) return { type: 'none' };
  const action = stepAction(step);
  return step.preview ? { ...action, type: 'preview' } : action;
}

/** The player's HP in `state` (0 once off the board). */
function playerHp(state) {
  const me = findCreature(state.board, PLAYER_ID);
  return me ? me.creature.hp : 0;
}

/** Each boss's HP in `state`: Map id → hp. */
function bossHp(state) {
  const out = new Map();
  for (const id of bossIds(state.board)) out.set(id, findCreature(state.board, id).creature.hp);
  return out;
}

/**
 * Part goals: (state, events, start) → bool, on the state after an
 * action (`events` are that action's; `start` the part's first state).
 *   exit    the floor is won
 *   unhurt  won with the HP it started with
 *   dodge   a boss's own fold or cut resolved and the player's HP is
 *           unchanged
 *   hit     a boss has lost HP (or left the board)
 */
export const LESSON_GOALS = Object.freeze({
  exit: (state) => state.status === 'won',
  unhurt: (state, events, start) => state.status === 'won' && playerHp(state) === playerHp(start),
  dodge: (state, events, start) => state.status === 'playing'
    && events.some((e) => (e.type === 'fold' && e.by) || e.type === 'cut')
    && playerHp(state) === playerHp(start),
  hit: (state, events, start) => {
    const now = bossHp(state);
    for (const [id, hp] of bossHp(start)) {
      if (!now.has(id) || now.get(id) < hp) return true;
    }
    return false;
  },
});

/**
 * Whether a try can no longer meet `part`'s goal (and wasn't met): the
 * floor ended (lost, or won hurt), or an `unhurt` part's player has
 * lost HP, so the lesson says so at once instead of letting them walk on.
 */
export function goalMissed(part, state, events, start) {
  if (goalMet(part, state, events, start)) return false;
  if (state.status !== 'playing') return true;
  return part.goal === 'unhurt' && playerHp(state) < playerHp(start);
}

/** Whether `part`'s goal is met by the state after an action. */
export function goalMet(part, state, events, start) {
  const goal = LESSON_GOALS[part.goal];
  return !!goal && goal(state, events || [], start);
}

// --- The generated how line (input parity) ----------------------------------

const ARROWS = { up: '↑', down: '↓', left: '←', right: '→' };
const WASD = { up: 'W', down: 'S', left: 'A', right: 'D' };
const WHERE = { up: 'above you', down: 'below you', left: 'to your left', right: 'to your right' };
/** Key names (KeyboardEvent.key, as ui/foldGesture.js keysFor gives them) → the glyph a key cap shows. */
export const KEY_GLYPHS = Object.freeze({
  ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→', Enter: 'Enter', Escape: 'Esc', ' ': 'Space', f: 'F', F: 'F', r: 'R', R: 'R', u: 'U', U: 'U', v: 'V', V: 'V',
});

/** The input family a source belongs to: 'key' or 'pointer'. */
export function inputFamily(source) {
  return source === 'key' ? 'key' : 'pointer';
}

/**
 * The line that says how to do `action` (stepKind: move, wait, undo,
 * fold, preview, cancel) with `source` ('touch', 'pen', 'mouse', 'key').
 * Folds by key list `keys` (ui/foldGesture.js keysFor: 'F', arrows, 'F'
 * flips, 'R' turns, 'Enter'); without them the line is generic. Null for
 * a caption-only step.
 */
export function howText(action, source, { keys = null } = {}) {
  if (!action || action.type === 'none') return null;
  const key = source === 'key';
  const tap = source === 'mouse' ? 'Click' : 'Tap';
  // A fold verb (D5): its button (or V) first.
  const verb = action.fold && isVerbId(action.fold.verb) ? verbInfo(action.fold.verb) : null;
  switch (action.type) {
    case 'move':
      return key
        ? `Press ${ARROWS[action.dir]} (or ${WASD[action.dir]}) to step ${action.dir}.`
        : `${tap} the tile ${WHERE[action.dir]}.`;
    case 'wait':
      return key ? 'Press Space to wait.' : `${tap} Wait.`;
    case 'undo':
      return key ? 'Press U to undo.' : `${tap} Undo.`;
    case 'cancel':
      return key ? 'Press Esc to cancel.' : 'Drag off the board to cancel.';
    case 'preview':
      return key
        ? `${foldKeysText(keys, false, verb)} Nothing folds until Enter.`
        : `${verb ? `${tap} ${verb.name}, then drag` : 'Drag'} across the board and hold: nothing folds until you let go.`;
    case 'fold':
      return key
        ? foldKeysText(keys, true, verb)
        : `${verb ? `${tap} ${verb.name}, then drag` : 'Drag'} the side that folds over to where it lands, then let go.`;
    default:
      return null;
  }
}

/**
 * "Press F, then ↑ ↑ to move the line, F to flip the side, Enter to fold."
 * A verb fold's keys start with V ("Press V for Tuck, then F, then …").
 */
function foldKeysText(keys, confirm, verb = null) {
  const press = verb ? `Press V for ${verb.name}, then F` : 'Press F';
  if (keys && (keys[0] === 'v' || keys[0] === 'V')) keys = keys.slice(1);
  if (!keys) return confirm ? `${press}, then the arrows to move the line, F to flip the side, Enter to fold.` : `${press}, then the arrows to move the line.`;
  const body = keys.slice(1).filter((k) => k !== 'Enter');
  const moves = body.filter((k) => /^Arrow/.test(k)).map((k) => KEY_GLYPHS[k]);
  const flips = body.filter((k) => k === 'f' || k === 'F').length;
  const turns = body.filter((k) => k === 'r' || k === 'R').length;
  const parts = [];
  if (turns) parts.push(`${Array(turns).fill('R').join(' ')} to turn the line`);
  if (moves.length) parts.push(`${moves.join(' ')} to move the line`);
  if (flips) parts.push('F to flip the side');
  if (confirm) parts.push('Enter to fold');
  if (!parts.length) return `${press}.`;
  return `${press}, then ${parts.join(', ')}.`;
}
