// The lesson player (D4, TU1): watch, then try. The floor screen mounts it
// in lesson mode (`params.lesson`, ui/floorScreen.js) and hands it a few
// hooks; it owns the caption bar and its controls (DOM, in the hint
// card's slot: hud.setDock) and drives the board only through the hooks.
//
//   hooks = {
//     state()            the floor state now
//     reset()            the part's board as it began (no playback)
//     dispatch(action)   the floor's own dispatch (real rules, clips and
//                        sounds); true if accepted, false if refused
//     preview(crease)    show a fold preview (null: none)
//     ghost(g)           the canvas ghost (render pass drawGhost; null: none)
//     inputEnabled(on)   the player's board input on or off
//     pressButton(id)    light a HUD button ('undo', 'wait', 'verb') as if
//                        tapped
//     armVerb(on)        arm (or drop) the floor's fold verb (D5), as its
//                        button or V would; a verb fold's input starts so
//   }
//
// The floor screen calls settled(events) once each action's playback has
// ended; while trying, the part's goal is checked there
// (core/lessons.js goalMet). Watching: the demo's steps play one by one:
// the caption shows, the ghost does the input (a drag, a tap, key caps),
// the action goes through dispatch, its clips play, then a beat. Pause /
// Play, Step (run to the next step, then pause), Replay, Your turn. Any
// press on the board, or a key that isn't a control's, pauses the demo
// and offers Your turn. Reduced motion: still frames (the hand at the
// drag's start, an arrow to its end, the preview in full), and Step
// moves on; nothing glides or auto-advances.

import { el } from './dom.js';
import {
  stepAction, stepKind, howText, goalMet, goalMissed, inputFamily, KEY_GLYPHS,
} from '../core/lessons.js';
import { PLAYER_ID } from '../core/turn.js';
import { findCreature } from '../core/board.js';
import {
  dragFor, keysFor, demoTiming, creaseFromDrag, defaultCrease, stepCrease, isOffBoard, sameCrease,
} from './foldGesture.js';

const CANCELLED = Symbol('cancelled');

/** How the player's input family is named on the how lines. */
const SOURCE_LABEL = { touch: 'Touch', pen: 'Touch', mouse: 'Mouse', key: 'Keys' };

export function createLessonPlayer({
  hud, part, partNo, parts, lessonTitle, hooks, motion, inputSource, onPassed, onRetry,
}) {
  const steps = part.steps;
  let mode = 'watch'; // 'watch' | 'ended' (demo done) | 'try' | 'done'
  let paused = false;
  let stopAt = null; // step index the demo pauses at (Step)
  let cursor = 0; // the step playing (or next)
  let gen = 0; // demo generation: a Replay or Your turn cancels the old one
  let waiters = []; // promises waiting while paused
  let settleWaiter = null;
  let ghost = null; // the last ghost sent
  let shownCrease = null;
  let destroyed = false;
  const stats = { watched: 0, skipped: false, tries: 0 };
  const reduced = () => motion().reducedMotion;

  // --- The caption bar --------------------------------------------------------
  const badge = el('span', { class: 'lesson-badge' });
  const counter = el('span', { class: 'lesson-count' });
  const say = el('p', { class: 'lesson-say', 'aria-live': 'polite' });
  const how = el('p', { class: 'lesson-how' });
  const alt = el('p', { class: 'lesson-alt' });
  const controls = el('div', { class: 'lesson-controls' });
  // The words scroll inside the bar if a short landscape panel can't fit
  // them; the controls always stay in view below them.
  const bar = el('section', { class: 'hud-hint lesson-bar', 'aria-label': `Lesson: ${lessonTitle}` },
    el('div', { class: 'lesson-text' },
      el('div', { class: 'lesson-head' }, badge, counter),
      say, how, alt),
    controls);

  const btn = (label, onclick, extra = {}) => el('button', {
    class: `btn${extra.primary ? ' btn-primary' : ''}`, type: 'button', onclick, 'data-lesson': extra.id, 'aria-keyshortcuts': extra.keys || null,
  }, label);

  function setControls(list) {
    const focused = document.activeElement && controls.contains(document.activeElement) ? document.activeElement.dataset.lesson : null;
    controls.replaceChildren(...list.filter(Boolean));
    const again = focused && controls.querySelector(`[data-lesson="${focused}"]`);
    if (again) again.focus({ preventScroll: true });
  }

  function watchControls() {
    if (mode === 'ended') {
      setControls([
        btn('Your turn', yourTurn, { primary: true, id: 'turn', keys: 'Enter' }),
        btn('Replay', replay, { id: 'replay', keys: 'R' }),
      ]);
      return;
    }
    setControls([
      reduced() ? null : btn(paused ? 'Play' : 'Pause', togglePause, { id: 'pause', keys: 'Space' }),
      btn(reduced() ? 'Next' : 'Step', stepOnce, { id: 'step', keys: 'ArrowRight N', primary: reduced() }),
      btn('Replay', replay, { id: 'replay', keys: 'R' }),
      btn('Your turn', yourTurn, { id: 'turn', keys: 'Enter', primary: !reduced() && paused }),
    ]);
  }

  function tryControls() {
    setControls([
      btn('Watch again', watchAgain, { id: 'watch' }),
      btn('Reset', resetTry, { id: 'reset' }),
    ]);
  }

  const partText = parts > 1 ? ` · Part ${partNo} of ${parts}` : '';

  /** Caption and how lines for step `i` (or the try prompt). */
  function showStep(i) {
    const step = steps[i];
    let caption = null;
    for (let k = i; k >= 0 && caption == null; k--) caption = steps[k].say || null;
    badge.textContent = 'Watch';
    counter.textContent = `Step ${i + 1} of ${steps.length}${partText}`;
    if (say.textContent !== caption) say.textContent = caption || '';
    showHow(step);
  }

  function showHow(step) {
    const kind = step ? stepKind(step) : null;
    const src = source();
    const other = inputFamily(src) === 'key' ? pointerSource() : 'key';
    const keys = kind && (kind.type === 'fold' || kind.type === 'preview') ? foldKeys(kind) : null;
    const mine = kind && howText(kind, src, { keys: keys && (kind.type === 'preview' ? keys.slice(0, -1) : keys) });
    const theirs = kind && howText(kind, other, { keys: keys && (kind.type === 'preview' ? keys.slice(0, -1) : keys) });
    how.textContent = mine ? `${SOURCE_LABEL[src]}: ${mine}` : '';
    alt.textContent = theirs ? `${SOURCE_LABEL[other]}: ${theirs}` : '';
    how.hidden = !mine;
    alt.hidden = !theirs;
  }

  /** The player's input source ('touch', 'pen', 'mouse', 'key'): before any input, touch on a coarse pointer. */
  function source() {
    const s = inputSource();
    return SOURCE_LABEL[s] ? s : pointerSource();
  }

  function pointerSource() {
    const s = inputSource();
    if (s === 'mouse' || s === 'touch' || s === 'pen') return s;
    return globalThis.matchMedia && globalThis.matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse';
  }

  function foldKeys(kind) {
    const s = hooks.state();
    return withVerbKey(kind.fold, keysFor(s.board, kind.fold, { diagonal: !!s.rules.diagonal, scores: s.rules.scores || null }));
  }

  /** A verb fold's keys start with V (the verb's toggle), then the fold's own. */
  function withVerbKey(fold, keys) {
    return fold.verb && keys ? ['v', ...keys] : keys;
  }

  /** A crease as the demo's fold plays it: with its verb, if it has one. */
  function withVerb(fold, crease) {
    return crease && fold.verb ? { ...crease, verb: fold.verb } : crease;
  }

  // --- Demo clock: pause-aware waits and animations ---------------------------

  function check(token) {
    if (token !== gen || destroyed) throw CANCELLED;
  }

  /** Resolves once the demo is playing (immediately unless paused). */
  function gate(token) {
    check(token);
    if (!paused) return Promise.resolve();
    return new Promise((resolve) => waiters.push(resolve)).then(() => check(token));
  }

  function release() {
    const list = waiters;
    waiters = [];
    for (const w of list) w();
  }

  /** Runs `frame(t)` (t 0→1) over `ms` of playing time (paused time doesn't count). */
  function animate(token, ms, frame) {
    check(token);
    if (!(ms > 0)) {
      frame(1);
      return Promise.resolve();
    }
    return new Promise((resolve, reject) => {
      let done = 0;
      let last = performance.now();
      const tick = (now) => {
        if (token !== gen || destroyed) {
          reject(CANCELLED);
          return;
        }
        if (paused) {
          // Sleep until Play (or a cancel, which releases the waiters
          // too) instead of ticking every frame while paused (H4).
          waiters.push(() => requestAnimationFrame((t) => {
            last = t;
            tick(t);
          }));
          return;
        }
        done += now - last;
        last = now;
        const t = Math.min(1, done / ms);
        frame(t);
        if (t >= 1) resolve();
        else requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  }

  const wait = (token, ms) => animate(token, ms, () => {});

  function setGhost(g) {
    ghost = g;
    hooks.ghost(g);
  }

  function setPreview(crease) {
    if (sameCrease(crease, shownCrease)) return;
    shownCrease = crease;
    hooks.preview(crease);
  }

  // --- Demo -----------------------------------------------------------------

  async function runDemo(token) {
    try {
      for (let i = 0; i < steps.length; i++) {
        const step = steps[i];
        cursor = i;
        if (stopAt != null && i >= stopAt) {
          stopAt = null;
          setPaused(true);
        }
        showStep(i);
        if (reduced()) {
          // A still frame, then wait for Step (Next).
          stillFrame(step);
          setPaused(true);
          await gate(token);
          await playStep(token, step, true);
          continue;
        }
        if (step.say) await wait(token, readMs(step.say, !step.code && !step.cancel));
        await gate(token);
        await playStep(token, step, false);
        if (step.code && !step.preview) await wait(token, timing().beat);
      }
      await wait(token, timing().beat);
      check(token);
      demoEnded();
    } catch (err) {
      if (err !== CANCELLED) throw err;
    }
  }

  /** Time to read a caption before its input starts (longer for a caption on its own). */
  function readMs(text, alone) {
    const s = motion().speed > 0 ? motion().speed : 1;
    const ms = alone ? Math.min(4200, Math.max(1600, text.length * 55)) : Math.min(2400, Math.max(700, text.length * 28));
    return Math.round(ms / s);
  }

  const timing = () => demoTiming(motion());

  function centre(at) {
    return { x: at.col + 0.5, y: at.row + 0.5 };
  }

  function playerCell() {
    const me = findCreature(hooks.state().board, PLAYER_ID);
    return me ? { col: me.col, row: me.row } : null;
  }

  /** The step's drag (pointer folds) or keys, against the board now. */
  function scriptFor(step) {
    const s = hooks.state();
    const action = stepAction(step);
    const opts = { diagonal: !!s.rules.diagonal, scores: s.rules.scores || null, lane: step.lane };
    return { action, drag: dragFor(s.board, action.fold, opts), keys: withVerbKey(action.fold, keysFor(s.board, action.fold, opts)) };
  }

  /** Reduced motion: the hand where the input starts, an arrow to its end, the preview in full. */
  function stillFrame(step) {
    const key = inputFamily(source()) === 'key';
    if (step.cancel) {
      if (key) setGhost({ keys: caps(['Escape'], -1) });
      else {
        const from = ghost && ghost.x != null ? { x: ghost.x, y: ghost.y } : null;
        const to = from && offPoint(from);
        setGhost(from ? { x: from.x, y: from.y, down: true, arrow: { from, to } } : null);
      }
      return;
    }
    if (!step.code) {
      setGhost(null);
      return;
    }
    const action = stepAction(step);
    if (action.type === 'fold') {
      const { drag, keys } = scriptFor(step);
      if (action.fold.verb) armVerb(true);
      setPreview(action.fold);
      if (key) setGhost({ keys: caps(step.preview ? keys.slice(0, -1) : keys, -1) });
      else setGhost({ x: drag.from.x, y: drag.from.y, down: true, arrow: { from: drag.from, to: drag.to } });
      return;
    }
    if (action.type === 'move') {
      const me = playerCell();
      const to = moveTarget(me, action.dir);
      if (key) setGhost({ keys: caps([ARROW_KEYS[action.dir]], -1) });
      else setGhost({ x: to.x, y: to.y, down: false, arrow: { from: centre(me), to } });
      return;
    }
    // Undo or Wait: the key's cap, or the HUD button lit until Step.
    setGhost(key ? { keys: caps([action.type === 'undo' ? 'u' : ' '], -1) } : null);
    if (!key) {
      held = action.type;
      hooks.pressButton(held, 600000);
    }
  }
  let held = null; // a HUD button lit by a still frame

  function releaseHeld() {
    if (held) hooks.pressButton(held, 0);
    held = null;
  }

  const ARROW_KEYS = { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight' };
  const DIR_STEP = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };

  function moveTarget(me, dir) {
    const [dx, dy] = DIR_STEP[dir];
    return { x: me.col + dx + 0.5, y: me.row + dy + 0.5 };
  }

  /** Key caps for a key list, cap `lit` pressed (those before it done). */
  function caps(keys, lit) {
    return keys.map((k, i) => ({ label: KEY_GLYPHS[k] || k, state: i === lit ? 'lit' : i < lit ? 'done' : 'next' }));
  }

  /** One demo step: the input (unless `still`: reduced motion), then the action and its turn. */
  async function playStep(token, step, still) {
    if (step.cancel) {
      await playCancel(token, still);
      return;
    }
    if (!step.code) return;
    const action = stepAction(step);
    const key = inputFamily(source()) === 'key';
    if (!still) {
      if (action.type === 'fold') await (key ? keyFold(token, step) : dragFold(token, step));
      else if (action.type === 'move') await (key ? keyPress(token, [ARROW_KEYS[action.dir]]) : tapCell(token, moveTarget(playerCell(), action.dir)));
      else await (key ? keyPress(token, [action.type === 'undo' ? 'u' : ' ']) : tapButton(token, action.type));
    }
    check(token);
    if (step.preview) {
      setPreview(action.fold);
      return; // held: the next step plays it or cancels it
    }
    if (step.refused) {
      // Let go and the rules say no: the floor's refusal note shows, and
      // the paper springs back with the hand (a still frame: at once).
      releaseHeld();
      await turn(token, action);
      await springBack(token, still);
      return;
    }
    // Let go: the hand lifts away, so the turn plays in full view.
    releaseHeld();
    setPreview(null);
    setGhost(null);
    await turn(token, action);
  }

  /** A refused fold: the preview goes and the hand slides back to where the drag began. */
  async function springBack(token, still) {
    setPreview(null);
    const g = ghost;
    if (still || !g || g.x == null || !g.from) {
      setGhost(null);
      return;
    }
    const from = { x: g.x, y: g.y };
    const to = g.from;
    await animate(token, timing().tap * 1.4, (u) => {
      const e = ease(u);
      setGhost({ x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, down: u < 0.85 });
    });
    await wait(token, timing().tap);
    setGhost(null);
  }

  /** Dispatch `action` and wait until its playback ends (or it's refused). */
  function turn(token, action) {
    check(token);
    const settled = new Promise((resolve) => { settleWaiter = resolve; });
    const ok = hooks.dispatch(action);
    if (!ok) {
      settleWaiter = null;
      return Promise.resolve();
    }
    return settled.then(() => check(token));
  }

  /** The hand glides to `to` (cell units), pen up. */
  async function glide(token, to, ms) {
    const entering = !(ghost && ghost.x != null);
    const from = entering ? entryPoint(to) : { x: ghost.x, y: ghost.y };
    await animate(token, ms, (t) => {
      const e = ease(t);
      const g = { x: from.x + (to.x - from.x) * e, y: from.y + (to.y - from.y) * e, down: false };
      // A hand that wasn't there fades in on its way.
      if (entering && t < 0.5) g.alpha = t * 2;
      setGhost(g);
    });
  }

  /**
   * Where the hand comes in from: below and right of the target, on the
   * board (so it never passes over the caption bar under it).
   */
  function entryPoint(to) {
    const { board } = hooks.state();
    return { x: Math.min(board.w - 0.3, to.x + 0.6), y: Math.min(board.h - 0.4, to.y + 1.2) };
  }

  async function tapCell(token, at) {
    const t = timing();
    await glide(token, at, t.tap);
    setGhost({ x: at.x, y: at.y, down: true });
    await wait(token, t.tap * 0.4);
  }

  async function tapButton(token, id) {
    setGhost(null);
    hooks.pressButton(id, timing().tap * 1.4);
    await wait(token, timing().tap * 1.4);
  }

  /** Arm the verb (its HUD button lit as if tapped, a beat for it to read). */
  function armVerb(on) {
    hooks.armVerb?.(on);
  }

  async function dragFold(token, step) {
    const { action, drag } = scriptFor(step);
    const t = timing();
    const opts = gestureOpts();
    if (action.fold.verb) {
      setGhost(null);
      hooks.pressButton('verb', t.tap * 1.4);
      armVerb(true);
      await wait(token, t.tap * 1.4);
    }
    await glide(token, drag.from, t.tap);
    setGhost({ x: drag.from.x, y: drag.from.y, down: true, from: drag.from });
    await wait(token, t.tap * 0.4);
    await animate(token, t.drag, (u) => {
      const e = ease(u);
      const p = { x: drag.from.x + (drag.to.x - drag.from.x) * e, y: drag.from.y + (drag.to.y - drag.from.y) * e };
      setGhost({ x: p.x, y: p.y, down: true, from: drag.from });
      setPreview(withVerb(action.fold, creaseFromDrag(unitLayout(), drag.from, p, opts)));
    });
    setPreview(action.fold);
    await wait(token, t.tap);
  }

  async function keyFold(token, step) {
    const { action, keys } = scriptFor(step);
    const list = step.preview ? keys.slice(0, -1) : keys;
    const s = hooks.state();
    const opts = { diagonal: !!s.rules.diagonal, scores: s.rules.scores || null };
    let crease = null;
    setGhost({ keys: caps(list, -1) });
    await wait(token, timing().key);
    for (let i = 0; i < list.length; i++) {
      setGhost({ keys: caps(list, i) });
      const k = list[i];
      if (k === 'v') armVerb(true); // the verb's toggle, before F
      else if (k === 'F' && !crease) crease = defaultCrease(s.board, { scores: opts.scores });
      else if (k !== 'Enter') crease = stepCrease(s.board, crease, k, opts);
      if (k !== 'Enter' && k !== 'v') setPreview(withVerb(action.fold, crease));
      await wait(token, timing().key * (i === 0 ? 1.6 : 1.2));
    }
    setGhost({ keys: caps(list, list.length) });
  }

  async function keyPress(token, keys) {
    setGhost({ keys: caps(keys, -1) });
    await wait(token, timing().key);
    setGhost({ keys: caps(keys, 0) });
    await wait(token, timing().key * 1.2);
  }

  /** Cancel a held fold: the hand carries on off the board, or Esc. */
  async function playCancel(token, still) {
    const key = inputFamily(source()) === 'key';
    if (key) {
      if (!still) {
        await keyPress(token, ['Escape']);
      }
      setPreview(null);
      setGhost(null);
      return;
    }
    const { board } = hooks.state();
    const from = ghost && ghost.x != null ? { x: ghost.x, y: ghost.y } : { x: board.w / 2, y: board.h / 2 };
    const off = offPoint(from);
    if (still) {
      setPreview(null);
      setGhost(null);
      return;
    }
    const layout = unitLayout();
    await animate(token, timing().drag * 0.8, (u) => {
      const e = ease(u);
      const p = { x: from.x + (off.x - from.x) * e, y: from.y + (off.y - from.y) * e };
      setGhost({ x: p.x, y: p.y, down: true, from: ghost && ghost.from });
      if (isOffBoard(layout, p.x, p.y)) setPreview(null);
    });
    setPreview(null);
    setGhost({ x: off.x, y: off.y, down: false });
    await wait(token, timing().tap);
    setGhost(null);
  }

  /** Straight out past the nearest side edge of the board. */
  function offPoint(from) {
    const { board } = hooks.state();
    return from.x < board.w / 2 ? { x: -1.2, y: from.y } : { x: board.w + 1.2, y: from.y };
  }

  function unitLayout() {
    const { board } = hooks.state();
    return { boardX: 0, boardY: 0, cellSize: 1, cols: board.w, rows: board.h };
  }

  function gestureOpts() {
    const s = hooks.state();
    return { diagonal: !!s.rules.diagonal, scores: s.rules.scores || null };
  }

  function ease(t) {
    return t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2;
  }

  // --- Controls -------------------------------------------------------------

  function setPaused(on) {
    paused = !!on;
    if (!paused) release();
    if (mode === 'watch') watchControls();
  }

  function togglePause() {
    if (mode !== 'watch') return;
    setPaused(!paused);
  }

  function stepOnce() {
    if (mode !== 'watch') return;
    stopAt = cursor + 1;
    setPaused(false);
  }

  function startDemo() {
    gen += 1;
    stats.watched += 1;
    mode = 'watch';
    stopAt = null;
    settleWaiter = null;
    hooks.inputEnabled(false);
    hooks.reset();
    clearBoardMarks();
    paused = false;
    release();
    watchControls();
    runDemo(gen);
  }

  function replay() {
    startDemo();
  }

  function clearBoardMarks() {
    releaseHeld();
    shownCrease = null;
    hooks.preview(null);
    setGhost(null);
  }

  function demoEnded() {
    mode = 'ended';
    clearBoardMarks();
    badge.textContent = 'Watch';
    counter.textContent = `Done${partText}`;
    say.textContent = 'That\'s how it\'s done. Now you try.';
    showHow(null);
    watchControls();
    controls.querySelector('[data-lesson="turn"]')?.focus({ preventScroll: true });
  }

  function yourTurn() {
    if (mode === 'watch') stats.skipped = true;
    gen += 1;
    release();
    paused = false;
    settleWaiter = null;
    beginTry();
  }

  function beginTry() {
    mode = 'try';
    hooks.reset();
    clearBoardMarks();
    hooks.inputEnabled(true);
    badge.textContent = 'Your turn';
    counter.textContent = parts > 1 ? `Part ${partNo} of ${parts}` : '';
    say.textContent = part.try;
    showTryHow();
    tryControls();
  }

  /** While trying: the how lines say how to fold and how to step, for both inputs. */
  function showTryHow() {
    const src = source();
    const key = inputFamily(src) === 'key';
    const pointer = key ? pointerSource() : src;
    const tap = pointer === 'mouse' ? 'Click' : 'Tap';
    const folds = part.charges > 0;
    const pointerLine = `${tap} a tile next to you to step${folds ? '; drag across the board to fold' : ''}.`;
    const keyLine = `Arrows or WASD to step${folds ? '; F, then arrows and Enter to fold' : ''}.`;
    how.textContent = `${SOURCE_LABEL[key ? 'key' : pointer]}: ${key ? keyLine : pointerLine}`;
    alt.textContent = `${SOURCE_LABEL[key ? pointer : 'key']}: ${key ? pointerLine : keyLine}`;
    how.hidden = false;
    alt.hidden = false;
  }

  function watchAgain() {
    startDemo();
  }

  function resetTry() {
    stats.tries += 1;
    onRetry?.();
    beginTry();
  }

  /** Board presses while watching pause the demo and offer Your turn. */
  function interrupt() {
    if (mode !== 'watch') return;
    if (!paused) setPaused(true);
    controls.querySelector('[data-lesson="turn"]')?.focus({ preventScroll: true });
  }

  const onBoardPress = (e) => {
    if (mode === 'watch' && e.target === hooks.canvas) interrupt();
  };

  // Lesson keys while watching: Space Pause/Play, → or N Step, R Replay,
  // Enter Your turn. Any other key (Esc aside: the pause menu) pauses.
  const onKey = (e) => {
    if (mode !== 'watch' && mode !== 'ended') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    if (hud.overlayShown) return;
    const onButton = e.target && e.target.closest && e.target.closest('button');
    if ((e.key === ' ' || e.key === 'Enter') && onButton) return; // the button clicks
    const k = e.key;
    if (k === 'Escape' || k === 'Tab' || k === 'Shift') return; // the pause menu; focus moves
    if (k === ' ' && mode === 'watch') (reduced() ? stepOnce : togglePause)();
    else if ((k === 'ArrowRight' || k === 'n' || k === 'N') && mode === 'watch') stepOnce();
    else if (k === 'r' || k === 'R') replay();
    else if (k === 'Enter') yourTurn();
    else interrupt();
    e.preventDefault();
    // Keys switch the how lines to the key family at once.
    if (mode === 'watch') showHow(steps[cursor]);
  };

  /**
   * The bar keeps the height of its tallest step, so the board (which
   * makes room for it in portrait) doesn't jump as captions change.
   */
  function fitBar() {
    if (destroyed || !bar.isConnected) return;
    // Only portrait moves the board for the bar; the landscape panel scrolls.
    if (window.innerWidth > window.innerHeight) {
      bar.style.minHeight = '';
      return;
    }
    const keep = [badge.textContent, counter.textContent, say.textContent, how.textContent, alt.textContent, how.hidden, alt.hidden];
    bar.style.minHeight = '';
    let tallest = 0;
    const measure = () => {
      tallest = Math.max(tallest, bar.getBoundingClientRect().height);
    };
    steps.forEach((step, i) => {
      showStep(i);
      measure();
    });
    say.textContent = part.try;
    showTryHow();
    measure();
    [badge.textContent, counter.textContent, say.textContent, how.textContent, alt.textContent, how.hidden, alt.hidden] = keep;
    if (tallest > 0) bar.style.minHeight = `${Math.ceil(tallest)}px`;
  }
  let fitWidth = 0;
  let fitHeight = 0;
  const onResize = () => {
    if (window.innerWidth === fitWidth && (window.innerHeight > window.innerWidth) === (fitHeight > fitWidth)) return;
    fitWidth = window.innerWidth;
    fitHeight = window.innerHeight;
    fitBar();
  };

  window.addEventListener('keydown', onKey);
  window.addEventListener('pointerdown', onBoardPress, { capture: true });
  window.addEventListener('resize', onResize);
  hud.setDock(bar);

  return {
    /** Starts the demo. */
    start() {
      watchControls();
      onResize();
      startDemo();
    },
    /** An action's playback has ended. Returns true when the part is over (passed or lost). */
    settled(events) {
      if (mode === 'watch' || mode === 'ended') {
        const w = settleWaiter;
        settleWaiter = null;
        if (w) w();
        return true;
      }
      if (mode !== 'try') return true;
      // The how lines follow the input just used.
      showTryHow();
      const state = hooks.state();
      if (goalMet(part, state, events, hooks.start())) {
        mode = 'done';
        hooks.inputEnabled(false);
        onPassed({ turns: state.turn });
        return true;
      }
      if (goalMissed(part, state, events, hooks.start())) {
        // Lost, won without the goal, or hurt on an unhurt part: the floor
        // screen says so and offers Try again (retry).
        hooks.inputEnabled(false);
        return true;
      }
      return false;
    },
    /** A Hint press while trying: watch the demo again. */
    hint() {
      if (mode === 'try') watchAgain();
    },
    /** Watch the demo again (the pause menu, a missed try's panel). */
    watch() {
      watchAgain();
    },
    /** Reset the try (R, Restart from the pause menu, Try again). */
    retry() {
      resetTry();
    },
    /** Whether the board takes the player's input (trying only). */
    get trying() {
      return mode === 'try';
    },
    get mode() {
      return mode;
    },
    pause() {
      if (mode === 'watch' && !paused) setPaused(true);
    },
    interrupt,
    stats,
    destroy() {
      destroyed = true;
      gen += 1;
      release();
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('pointerdown', onBoardPress, { capture: true });
      window.removeEventListener('resize', onResize);
      hud.setDock(null);
    },
  };
}
