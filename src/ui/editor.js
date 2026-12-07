// Level editor screen (2.0, L2; docs/08-roadmap.md "The editor screen").
// Phone portrait first: the board on top (the game's own renderer), the
// tool palette and a bar below. Landscape: the same controls in the side
// panel. A thin layer over core/editor.js (tools, painting, undo) and
// ui/levelStore.js (saved levels).
//
// Input: tap, click or drag on the board paints (Pointer Events); keys:
// arrows move a cell cursor, Space / Enter paint under it, the map
// letters pick tools, Z / Y undo and redo, T test-plays, P proves, Esc
// goes back.
// The level being edited (with its undo history) lives in `ctx.editor`
// for the session, so Test play comes back to it as it was; every edit is
// saved to its slot in the saved levels as it is made.
//
// Prove & share (L3): the solver runs in a worker (ui/proveSearch.js)
// with a progress bar and Cancel; a proof is stored on the level (its
// line and logic) and saved with it, and the sheet then offers the link
// and the code. A saved proof is checked again when a level opens: an
// older one whose line still wins is re-stamped, one that no longer wins
// is proven again (core/prove.js levelStatus).

import { el, svgIcon } from './dom.js';
import { createLevelStore, LEVELS_MAX } from './levelStore.js';
import { createProver } from './proveSearch.js';
import {
  shareGame, levelUrl, copyText, codeField,
} from './share.js';
import {
  PROVE_CAPS, levelStatus, reproveOutcome, parText, codeProblemText,
} from '../core/prove.js';
import {
  EDITOR_TOOLS, toolDef, toolForKey, linkName, createEditor, commit, paintCell, setLink, undo, redo, canUndo, canRedo,
  resizeLevel, setCharges, setSpirit, setVerb, setTitle, previewBoard, LEVEL_SPIRITS, setMaterial, toggleScore,
} from '../core/editor.js';
import {
  emptyLevel, lintLevel, encodeLevel, decodeLevel, checkLine, LEVEL_MIN, LEVEL_MAX, MAX_CHARGES, TITLE_MAX,
  LEVEL_MATERIALS, materialOf, levelScores, LEVEL_VERBS,
} from '../core/level.js';
import { materialDef, allScores } from '../core/materials.js';
import { spiritDef } from '../core/spirits.js';
import { verbInfo } from '../core/verbs.js';
import { drawCreature } from '../render/creatures.js';
import { cellAtPoint, cellOrigin, HUD_METRICS } from '../render/layout.js';

let store = null;
const levels = () => (store ||= createLevelStore());

// Tool icons (24x24 line art); creatures are drawn with their game art.
const TOOL_ICONS = {
  floor: ['M4 4h16v16H4z'],
  wall: ['M3 5h18v14H3z', 'M3 12h18', 'M9 5v7', 'M15 12v7'],
  void: ['M12 4a8 8 0 1 0 0 16a8 8 0 1 0 0-16', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6'],
  ink: ['M12 3C9 8 6 11 6 15a6 6 0 0 0 12 0c0-4-3-7-6-12z', 'M9.5 15.5a2.5 2.5 0 0 0 2.5 2.5'],
  tack: ['M12 5a7 7 0 1 0 0 14a7 7 0 1 0 0-14', 'M12 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', 'M10 12h4'],
  exit: ['M4 20h4v-4h4v-4h4V8h4'],
  lock: ['M6 11h12v9H6z', 'M8.5 11V8a3.5 3.5 0 0 1 7 0v3'],
  key: ['M7 9a3 3 0 1 0 0 6a3 3 0 1 0 0-6', 'M10 12h10', 'M17 12v3', 'M20 12v2'],
  plate: ['M3 17h18', 'M6 13h12v4H6z'],
  gate: ['M5 4v16', 'M10 4v16', 'M14 4v16', 'M19 4v16', 'M3 9h18'],
  thicker: ['M4 16l8 4 8-4', 'M4 12l8 4 8-4', 'M12 3v7', 'M8.5 6.5h7'],
  thinner: ['M4 15l8 4 8-4', 'M8.5 8h7'],
  eraser: ['M4 15l8-8 6 6-5 5H8z', 'M8 11l6 6', 'M13 20h7'],
};
const ICON_UNDO = ['M9 5L4 10l5 5', 'M4 10h10a5 5 0 0 1 0 10h-3']; // Redo mirrors it (CSS)

/** Where the editor starts: this session's level, else the latest saved one, else a new one. */
function session(ctx) {
  if (!ctx.editor) {
    const latest = levels().list()[0];
    ctx.editor = newSession(latest ? latest.level : emptyLevel(), latest ? latest.id : null);
  }
  return ctx.editor;
}

function newSession(level, id, tool = 'wall') {
  return {
    ed: createEditor(level), id, tool, cursor: { col: 0, row: 0 }, full: false, notice: null,
  };
}

/**
 * Open `level` in the editor as a new saved level (a shared level's Open
 * in editor). With 50 saved it opens unsaved, and says so.
 */
export function editLevel(ctx, level) {
  const saved = levels().save(null, level);
  ctx.editor = newSession(level, saved.ok ? saved.id : null);
  ctx.editor.notice = saved.ok ? 'Saved as a new level.' : `${LEVELS_MAX} levels are saved: delete one (Menu) to keep this one.`;
  ctx.editor.full = !saved.ok;
  ctx.router.go('editor');
}

export const editorScreen = {
  mount(root, ctx) {
    const s = session(ctx);
    const canvas = ctx.renderer.canvas;
    let sheet = null; // the open sheet (Size, Charges, Spirit, Menu), or null
    let cursorShown = false;
    let drag = null; // { pointerId, stroke, last }
    let strokes = 0;
    let noteTimer = 0;

    // --- DOM ---------------------------------------------------------------
    const titleField = el('input', {
      class: 'editor-title', type: 'text', maxlength: TITLE_MAX, placeholder: 'Untitled level', 'aria-label': 'Level title',
      autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'done',
    });
    titleField.addEventListener('input', () => {
      const pos = titleField.selectionStart;
      update(commit(s.ed, setTitle(s.ed.level, titleField.value), 'title'));
      if (titleField.value !== s.ed.level.title) {
        titleField.value = s.ed.level.title;
        titleField.setSelectionRange(pos, pos);
      }
    });
    const undoBtn = el('button', {
      class: 'btn icon-btn', type: 'button', 'aria-label': 'Undo', title: 'Undo (Z)', 'aria-keyshortcuts': 'Z', onclick: () => update(undo(s.ed)),
    }, svgIcon(ICON_UNDO));
    const redoBtn = el('button', {
      class: 'btn icon-btn editor-redo', type: 'button', 'aria-label': 'Redo', title: 'Redo (Y)', 'aria-keyshortcuts': 'Y', onclick: () => update(redo(s.ed)),
    }, svgIcon(ICON_UNDO));
    const top = el('div', { class: 'editor-top' }, titleField, undoBtn, redoBtn);

    const status = el('p', { class: 'editor-status', role: 'status', 'aria-live': 'polite' });
    const toolButtons = EDITOR_TOOLS.map((t) => {
      const label = el('span', { class: 'tool-label', text: shownLabel(t.label) });
      const btn = el('button', {
        class: 'btn tool-btn', type: 'button', 'data-tool': t.id, 'aria-keyshortcuts': t.key, title: `${t.label} (${t.key})`,
        onclick: () => pickTool(t.id),
      }, toolArt(t, ctx.renderer.palette), label, el('span', { class: 'tool-key', 'aria-hidden': 'true', text: t.key }));
      return { tool: t, btn, label };
    });
    const tools = el('div', { class: 'editor-tools', role: 'group', 'aria-label': 'Tools' }, toolButtons.map((b) => b.btn));

    const barButton = (id, label, onclick, cls = '') => {
      const value = el('span', { class: 'bar-value' });
      const btn = el('button', { class: `btn bar-btn ${cls}`, type: 'button', 'data-bar': id, onclick },
        el('span', { class: 'bar-label', text: label }), value);
      return { btn, value, label };
    };
    const sizeBtn = barButton('size', 'Board', () => openSize());
    const chargesBtn = barButton('charges', 'Charges', () => openCharges());
    const spiritBtn = barButton('spirit', 'Spirit', () => openSpirit());
    const testBtn = el('button', {
      class: 'btn btn-primary bar-btn', type: 'button', 'data-bar': 'test', 'aria-keyshortcuts': 'T', onclick: () => testPlay(),
    }, 'Test play');
    // Not `disabled` while the level doesn't lint: a tap says why, in words.
    const proveBtn = el('button', {
      class: 'btn bar-btn', type: 'button', 'data-bar': 'prove', 'aria-label': 'Prove & share', 'aria-keyshortcuts': 'P', onclick: () => proveShare(),
    }, el('span', { class: 'bar-label', text: 'Prove' }), el('span', { class: 'bar-value', text: 'Share' })); // two short lines, as its neighbours
    const menuBtn = el('button', { class: 'btn bar-btn', type: 'button', 'data-bar': 'menu', onclick: () => openMenu() }, 'Menu');
    const bar = el('div', { class: 'editor-bar' }, sizeBtn.btn, chargesBtn.btn, spiritBtn.btn, testBtn, proveBtn, menuBtn);
    const prover = createProver();

    const panel = el('div', { class: 'editor-panel' }, status, tools, bar);
    const view = el('div', { class: 'editor' }, top, el('div', { class: 'editor-board', 'aria-hidden': 'true' }), panel);
    const cursor = el('div', { class: 'editor-cursor', 'aria-hidden': 'true', hidden: true });
    root.append(view, cursor);

    // Portrait: the board fits between the top bar and the panel
    // (layout.js reserve; landscape ignores it, the panel is the side).
    const reserve = () => {
      ctx.renderer.setReserve({
        top: Math.max(0, Math.ceil(top.getBoundingClientRect().height) - HUD_METRICS.top),
        bottom: Math.max(0, Math.ceil(panel.getBoundingClientRect().height) - HUD_METRICS.bottom + 4),
      });
      placeCursor();
    };
    const sizer = typeof ResizeObserver === 'function' ? new ResizeObserver(reserve) : null;
    sizer?.observe(panel);
    sizer?.observe(top);
    const onResize = () => requestAnimationFrame(reserve);
    window.addEventListener('resize', onResize);

    // --- State to screen ---------------------------------------------------
    function update(ed) {
      if (ed === s.ed) return;
      const changed = ed.level !== s.ed.level;
      s.ed = ed;
      if (changed) persist();
      render();
    }

    /** Save the level to its slot (a new slot on its first edit). */
    function persist() {
      const result = levels().save(s.id, s.ed.level);
      if (result.ok) s.id = result.id;
      else if (!s.full) {
        s.full = true;
        note(`${LEVELS_MAX} levels are saved: delete one (Menu) to keep this one.`);
      }
    }

    function render() {
      const { level } = s.ed;
      ctx.renderer.setScene({ board: previewBoard(level), scores: levelScores(level) });
      if (document.activeElement !== titleField) titleField.value = level.title || '';
      undoBtn.disabled = !canUndo(s.ed);
      redoBtn.disabled = !canRedo(s.ed);
      for (const { tool, btn, label } of toolButtons) {
        const on = tool.id === s.tool;
        btn.setAttribute('aria-pressed', String(on));
        const link = tool.kind === 'linked' ? ` ${linkName(tool.id, s.ed.links[tool.id])}` : '';
        label.textContent = shownLabel(tool.label) + link;
        btn.setAttribute('aria-label', `${tool.label}${link}`);
      }
      const material = materialOf(level);
      sizeBtn.value.textContent = `${material === 'paper' ? '' : `${materialDef(material).name} `}${level.w}×${level.h}`;
      chargesBtn.value.textContent = String(level.charges);
      // The Spirit sheet also holds the level's fold verb (D6, VL1).
      const spiritName = level.spirit ? spiritDef(level.spirit).name : 'None';
      spiritBtn.value.textContent = level.verb ? `${spiritName}, ${verbInfo(level.verb).name}` : spiritName;
      for (const b of [sizeBtn, chargesBtn, spiritBtn]) b.btn.setAttribute('aria-label', `${b.label}: ${b.value.textContent}`);
      const problems = lintLevel(level);
      proveBtn.setAttribute('aria-disabled', String(problems.length > 0));
      proveBtn.title = problems.length ? `Can't prove yet: ${problems[0].text}` : 'Prove & share (P)';
      if (!noteTimer) showLint();
      placeCursor();
    }

    function lintText() {
      const problems = lintLevel(s.ed.level);
      if (!problems.length) {
        const { line } = s.ed.level;
        return { text: line ? `Proven (par: ${parText(levelPar(s.ed.level))}). Ready to share.` : 'Ready to test play.', ok: true };
      }
      const more = problems.length > 1 ? ` (${problems.length - 1} more to fix)` : '';
      return { text: `${problems[0].text}${more}`, ok: false, all: problems.map((p) => p.text).join(' ') };
    }

    function showLint() {
      const { text, ok, all } = lintText();
      status.textContent = text;
      status.title = all || '';
      status.dataset.state = ok ? 'ok' : 'problem';
    }

    /** A short message in the status line, then the lint again. */
    function note(text) {
      clearTimeout(noteTimer);
      status.textContent = text;
      status.title = '';
      status.dataset.state = 'note';
      noteTimer = setTimeout(() => {
        noteTimer = 0;
        showLint();
      }, 3500);
    }

    function placeCursor() {
      const L = ctx.renderer.layout;
      const { w, h } = s.ed.level;
      s.cursor.col = Math.min(s.cursor.col, w - 1);
      s.cursor.row = Math.min(s.cursor.row, h - 1);
      cursor.hidden = !cursorShown || !L;
      if (cursor.hidden) return;
      const at = cellOrigin(L, s.cursor.col, s.cursor.row);
      Object.assign(cursor.style, {
        left: `${at.x}px`, top: `${at.y}px`, width: `${L.cellSize}px`, height: `${L.cellSize}px`,
      });
    }

    // --- Actions -----------------------------------------------------------
    function pickTool(id, link = null) {
      const tool = toolDef(id);
      if (!tool) return;
      s.tool = id;
      if (link != null) s.ed = setLink(s.ed, id, link);
      render();
    }

    function paintAt(cell, { stroke = null, first = true } = {}) {
      const { w } = s.ed.level;
      update(paintCell(s.ed, cell.row * w + cell.col, s.tool, { stroke, first }));
    }

    function testPlay() {
      const problems = lintLevel(s.ed.level);
      if (problems.length) {
        note(`Can't test play yet: ${problems[0].text}`);
        return;
      }
      ctx.router.go('floor', { floor: 1, level: s.ed.level });
    }

    /** Put `level` in place of the open one, with no undo step (a proof, or a re-stamped one), and save it. */
    function replaceLevel(level) {
      s.ed = { ...s.ed, level };
      persist();
      render();
    }

    /**
     * A level just opened: check its saved proof. An older one whose line
     * still wins is re-stamped; one that no longer wins is dropped and,
     * if the level was proven under an older LOGIC_VERSION, proven again.
     */
    function checkProof() {
      const { level } = s.ed;
      if (!level.line) return;
      const st = levelStatus(level);
      if (st.status === 'ready') {
        if (st.level !== level) replaceLevel(st.level);
        return;
      }
      replaceLevel({ ...level, line: null });
      if (st.reason === 'older') startProof('older');
    }

    function proveShare() {
      const problems = lintLevel(s.ed.level);
      if (problems.length) {
        note(`Can't prove yet: ${problems[0].text}`);
        return;
      }
      const st = s.ed.level.line ? levelStatus(s.ed.level) : null;
      if (st && st.status === 'ready') showProven(st.level, st.par);
      else startProof();
    }

    /**
     * Run the proof in the worker, with progress and Cancel (closing the
     * sheet any way cancels it). `reason`: core/prove.js reproveOutcome's.
     */
    function startProof(reason = 'unproven') {
      const level = s.ed.level;
      const started = Date.now();
      const bar = el('progress', { class: 'prove-progress', max: PROVE_CAPS.maxStates, 'aria-label': 'Positions checked' });
      const count = el('p', { class: 'setting-note prove-count', text: 'Proving…' });
      let explored = 0;
      const tick = () => {
        const secs = Math.floor((Date.now() - started) / 1000);
        count.textContent = explored
          ? `Proving… ${explored.toLocaleString('en')} of ${PROVE_CAPS.maxStates.toLocaleString('en')} positions checked · ${secs}s`
          : `Proving… ${secs}s`;
      };
      const timer = setInterval(tick, 1000);
      const body = el('div', { class: 'settings-groups prove' },
        el('p', { class: 'setting-note', text: reason === 'older'
          ? 'This level was proven by an older Foldwork, and its winning line no longer works. The solver is looking for a new one.'
          : 'The solver is looking for a way to win, with this level\'s own HP and rules. Only a proven level can be shared.' }),
        bar, count);
      const node = openSheet('Proving…', body, { done: 'Cancel', doneClass: 'btn-secondary' });
      prover.prove(level, {
        onProgress: (p) => {
          explored = p.explored;
          bar.value = p.explored;
          tick();
        },
      }).then((result) => {
        clearInterval(timer);
        if (sheet !== node) return; // cancelled, or the screen has gone
        if (!result) {
          closeSheet();
          return;
        }
        const out = reproveOutcome(reason, result);
        if (out.status === 'ready') {
          if (s.ed.level === level) replaceLevel(out.level);
          showProven(out.level, out.par);
        } else showFailed(result.status === 'error' ? codeProblemText('error') : out.text);
      });
      // A cancelled proof resolves to null after the sheet closes.
      node.addEventListener('sheetclose', () => clearInterval(timer));
    }

    function showProven(level, par) {
      const code = encodeLevel(level);
      const url = levelUrl(code);
      const status = el('p', { class: 'code-status', role: 'status' });
      const SAID = { shared: 'Shared.', copied: 'Link copied.', manual: 'Select the code above and copy it.' };
      openSheet('Proven ✓', el('div', { class: 'settings-groups code-block' },
        el('p', { class: 'subtitle prove-par', text: `Par: ${parText(par)}. Anyone with the link plays it as you made it.` }),
        codeField(code, 'Level code'),
        el('div', { class: 'menu-buttons' },
          el('button', {
            class: 'btn btn-primary sheet-focus', type: 'button', 'data-prove': 'share',
            onclick: async () => {
              const result = await shareGame(url, navigator, `Foldwork level${level.title ? `: ${level.title}` : ''}`);
              status.textContent = SAID[result] || '';
            },
          }, 'Share link'),
          el('button', {
            class: 'btn btn-secondary', type: 'button', 'data-prove': 'copy',
            onclick: async () => {
              status.textContent = await copyText(code) ? 'Code copied.' : 'Select the code above and copy it.';
            },
          }, 'Copy code')),
        status), { doneClass: 'btn-secondary' });
    }

    function showFailed(text) {
      openSheet('Not proven', el('div', { class: 'settings-groups' },
        el('p', { class: 'code-error', role: 'alert', text }),
        el('p', { class: 'setting-note', text: 'You can still save it and test-play it; only a proven level gets a code to share.' })));
    }

    // --- Pointer: tap or drag paints ---------------------------------------
    function cellAt(e) {
      const L = ctx.renderer.layout;
      if (!L) return null;
      const rect = canvas.getBoundingClientRect();
      return cellAtPoint(L, e.clientX - rect.left, e.clientY - rect.top);
    }

    function onDown(e) {
      if (sheet || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
      const cell = cellAt(e);
      if (!cell) return;
      e.preventDefault();
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        // Not capturable (synthetic event): moves still arrive while over the canvas.
      }
      cursorShown = false;
      s.cursor = { ...cell };
      drag = { pointerId: e.pointerId, stroke: `drag-${++strokes}`, last: cell };
      paintAt(cell, { stroke: drag.stroke, first: true });
    }

    function onMove(e) {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const cell = cellAt(e);
      if (!cell || (cell.col === drag.last.col && cell.row === drag.last.row)) return;
      // Every cell on the way, so a fast drag leaves no gaps.
      const from = drag.last;
      const steps = Math.max(Math.abs(cell.col - from.col), Math.abs(cell.row - from.row));
      for (let i = 1; i <= steps; i++) {
        const c = { col: Math.round(from.col + ((cell.col - from.col) * i) / steps), row: Math.round(from.row + ((cell.row - from.row) * i) / steps) };
        paintAt(c, { stroke: drag.stroke, first: false });
      }
      drag.last = cell;
      s.cursor = { ...cell };
    }

    function onUp(e) {
      if (drag && e.pointerId === drag.pointerId) drag = null;
    }

    canvas.addEventListener('pointerdown', onDown);
    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerup', onUp);
    canvas.addEventListener('pointercancel', onUp);

    // --- Keyboard ------------------------------------------------------------
    const ARROWS = {
      ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0],
    };
    function onKey(e) {
      if (e.defaultPrevented) return;
      const typing = e.target === titleField;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (sheet) closeSheet();
        else if (typing) titleField.blur();
        else ctx.router.go('title');
        return;
      }
      if (sheet) return;
      if (typing) {
        if (e.key === 'Enter') titleField.blur();
        return;
      }
      const lower = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      if (e.ctrlKey || e.metaKey) {
        if (lower === 'z' || lower === 'y') {
          e.preventDefault();
          update(lower === 'y' || e.shiftKey ? redo(s.ed) : undo(s.ed));
        }
        return;
      }
      if (e.altKey) return;
      if (ARROWS[e.key]) {
        e.preventDefault();
        const [dc, dr] = ARROWS[e.key];
        const { w, h } = s.ed.level;
        if (cursorShown) {
          s.cursor = { col: Math.min(w - 1, Math.max(0, s.cursor.col + dc)), row: Math.min(h - 1, Math.max(0, s.cursor.row + dr)) };
        }
        cursorShown = true;
        placeCursor();
        return;
      }
      if (e.key === ' ' || e.key === 'Enter') {
        // A focused button takes its own Space / Enter.
        if (e.target instanceof Element && e.target.closest('button, a, input')) return;
        e.preventDefault();
        if (e.repeat) return;
        cursorShown = true;
        paintAt(s.cursor);
        return;
      }
      if (lower === 'z' || lower === 'y') {
        e.preventDefault();
        update(lower === 'z' ? undo(s.ed) : redo(s.ed));
        return;
      }
      if (lower === 't') {
        e.preventDefault();
        testPlay();
        return;
      }
      if (lower === 'p') {
        e.preventDefault();
        proveShare();
        return;
      }
      const pick = toolForKey(e.key);
      if (pick) {
        e.preventDefault();
        pickTool(pick.tool, pick.link ?? null);
        note(`Tool: ${toolButtons.find((b) => b.tool.id === pick.tool).btn.getAttribute('aria-label')}`);
      }
    }
    window.addEventListener('keydown', onKey);

    // --- Sheets: Size, Charges, Spirit, Menu ---------------------------------
    /** A sheet over the editor; its last button (`done`: 'Done') closes it. Returns the sheet. */
    function openSheet(title, body, { back = closeSheet, done = 'Done', doneClass = 'btn-primary' } = {}) {
      closeSheet(false);
      const node = el('div', {
        class: 'menu settings hud-sheet editor-sheet', role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'editor-sheet-title',
      },
      el('h2', { class: 'outcome-title', id: 'editor-sheet-title', text: title }),
      body,
      el('div', { class: 'menu-buttons' }, el('button', { class: `btn ${doneClass} sheet-done`, type: 'button', onclick: () => back() }, done)));
      sheet = node;
      root.append(node);
      (node.querySelector('.sheet-focus') || node.querySelector('.sheet-done')).focus({ preventScroll: true });
      return node;
    }

    /** Close the open sheet (a proof running under it is cancelled). */
    function closeSheet(refocus = true) {
      prover.cancel();
      if (!sheet) return;
      const node = sheet;
      sheet = null;
      node.remove();
      node.dispatchEvent(new Event('sheetclose'));
      if (refocus) menuBtn.focus({ preventScroll: true });
    }

    /** A row with − value + (Size, Charges); `get`/`set` read and change the level. */
    function stepper(label, get, set, min, max) {
      const value = el('span', { class: 'stepper-value', 'aria-live': 'polite' });
      const minus = el('button', { class: 'btn stepper-btn sheet-focus', type: 'button', 'aria-label': `Fewer: ${label}` }, '−');
      const plus = el('button', { class: 'btn stepper-btn', type: 'button', 'aria-label': `More: ${label}` }, '+');
      const sync = () => {
        const n = get();
        value.textContent = String(n);
        minus.disabled = n <= min;
        plus.disabled = n >= max;
      };
      const change = (d) => {
        update(commit(s.ed, set(get() + d)));
        sync();
      };
      minus.addEventListener('click', () => change(-1));
      plus.addEventListener('click', () => change(1));
      sync();
      return el('div', { class: 'stepper' }, el('span', { class: 'stepper-label', text: label }), minus, value, plus);
    }

    // Board: size, material (X1) and, for card, its scored lines.
    function openSize() {
      const lv = () => s.ed.level;
      const materials = LEVEL_MATERIALS.map((id) => {
        const def = materialDef(id);
        const on = materialOf(lv()) === id;
        return el('button', {
          class: 'btn setting-row', type: 'button', 'aria-pressed': String(on), 'data-material': id,
          onclick: () => {
            update(commit(s.ed, setMaterial(lv(), id)));
            openSize();
          },
        },
        el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: def.name }),
          el('span', { class: 'setting-note', text: def.short })),
        on ? el('span', { class: 'setting-value', text: 'Chosen' }) : null);
      });
      openSheet('Board', el('div', { class: 'settings-groups' },
        stepper('Width', () => lv().w, (n) => resizeLevel(lv(), n, lv().h), LEVEL_MIN, LEVEL_MAX),
        stepper('Height', () => lv().h, (n) => resizeLevel(lv(), lv().w, n), LEVEL_MIN, LEVEL_MAX),
        el('p', { class: 'setting-note', text: 'Shrinking keeps the top-left cells. The player always stays on the board.' }),
        el('section', { class: 'settings-group', 'aria-labelledby': 'board-material' },
          el('h3', { class: 'settings-heading', id: 'board-material', text: 'Material' }), materials),
        materialDef(materialOf(lv())).scored ? scoreSection() : null));
    }

    /** Card's scored lines: a toggle per line, grouped by direction. */
    function scoreSection() {
      const { w, h } = s.ed.level;
      const groups = [
        ['v', 'Up and down (|), from the left'],
        ['h', 'Across (—), from the top'],
        ['d', 'Diagonal (\\), from the bottom-left'],
        ['a', 'Diagonal (/), from the top-left'],
      ];
      const names = { v: 'up-and-down', h: 'across', d: 'diagonal \\', a: 'diagonal /' };
      const keys = allScores(w, h);
      return el('section', { class: 'settings-group', 'aria-labelledby': 'board-scores' },
        el('h3', { class: 'settings-heading', id: 'board-scores', text: 'Scored lines' }),
        el('p', { class: 'setting-note', text: 'Card folds only along these lines (dashed on the board).' }),
        groups.map(([axis, label]) => el('div', { class: 'score-row', role: 'group', 'aria-label': label },
          el('span', { class: 'setting-note', text: label }),
          el('div', { class: 'score-grid' }, keys.filter((k) => k[0] === axis).map((key) => {
            const n = key.slice(1);
            const btn = el('button', {
              class: 'btn score-btn', type: 'button', 'data-score': key, 'aria-label': `Score ${names[axis]} line ${n}`,
            }, n);
            const sync = () => btn.setAttribute('aria-pressed', String(levelScores(s.ed.level).includes(key)));
            btn.addEventListener('click', () => {
              update(commit(s.ed, toggleScore(s.ed.level, key)));
              sync();
            });
            sync();
            return btn;
          })))));
    }

    function openCharges() {
      openSheet('Fold charges', el('div', { class: 'settings-groups' },
        stepper('Charges', () => s.ed.level.charges, (n) => setCharges(s.ed.level, n), 0, MAX_CHARGES),
        el('p', { class: 'setting-note', text: 'Each fold costs one. A spirit may add to them (the Fox brings one more).' })));
    }

    function openSpirit() {
      const rows = LEVEL_SPIRITS.map((id) => {
        const def = id ? spiritDef(id) : null;
        const on = s.ed.level.spirit === id;
        return el('button', {
          class: `btn setting-row${on ? ' sheet-focus' : ''}`, type: 'button', 'aria-pressed': String(on), 'data-spirit': id || 'none',
          onclick: () => {
            update(commit(s.ed, setSpirit(s.ed.level, id)));
            closeSheet();
          },
        },
        el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: def ? `${def.glyph} ${def.name}` : 'None' }),
          el('span', { class: 'setting-note', text: def ? def.perk : 'The player as in a run with no spirit.' })),
        on ? el('span', { class: 'setting-value', text: 'Chosen' }) : null);
      });
      // The level's fold verb (D6, VL1): any verb, owned or not (a sandbox).
      const verbRows = [null, ...LEVEL_VERBS].map((id) => {
        const v = id ? verbInfo(id) : null;
        const on = (s.ed.level.verb ?? null) === id;
        return el('button', {
          class: `btn setting-row${on ? ' sheet-focus' : ''}`, type: 'button', 'aria-pressed': String(on), 'data-verb': id || 'none',
          onclick: () => {
            update(commit(s.ed, setVerb(s.ed.level, id)));
            closeSheet();
          },
        },
        el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: v ? `${v.glyph} ${v.name}` : 'No fold verb' }),
          el('span', { class: 'setting-note', text: v ? v.perk : 'Plain folds only.' })),
        on ? el('span', { class: 'setting-value', text: 'Chosen' }) : null);
      });
      openSheet('Spirit', el('div', { class: 'settings-groups' },
        el('p', { class: 'setting-note', text: 'The spirit\'s HP and rules apply when the level is played.' }), rows,
        el('h3', { class: 'settings-heading', text: 'Fold verb' }),
        el('p', { class: 'setting-note', text: 'Lend the player one fold verb, once on this level.' }), verbRows));
    }

    function openMenu() {
      const list = levels().list();
      const rows = list.map((entry) => {
        const open = el('button', {
          class: 'btn setting-row level-row', type: 'button', onclick: () => openLevel(entry),
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: `${entry.title || 'Untitled level'}${entry.id === s.id ? ' (open)' : ''}` }),
          el('span', { class: 'setting-note', text: `${entry.size} · ${entry.proven ? 'Proven ✓' : entry.playable ? 'Not proven yet' : 'Unfinished'}` })));
        const del = el('button', { class: 'btn level-delete', type: 'button', 'aria-label': `Delete ${entry.title || 'untitled level'}` }, 'Delete');
        del.addEventListener('click', () => {
          if (!del.dataset.armed) {
            del.dataset.armed = '1';
            del.textContent = 'Sure?';
            return;
          }
          levels().remove(entry.id);
          if (entry.id === s.id) startLevel(emptyLevel(), null);
          openMenu();
        });
        return el('li', { class: 'level-item' }, open, del);
      });
      openSheet('Levels', el('div', { class: 'settings-groups' },
        el('div', { class: 'menu-buttons editor-menu-actions' },
          el('button', { class: 'btn btn-secondary sheet-focus', type: 'button', onclick: () => { startLevel(emptyLevel(), null); closeSheet(); } }, 'New level'),
          el('button', { class: 'btn btn-secondary', type: 'button', 'data-menu': 'open-code', onclick: () => openCode() }, 'Open a code'),
          el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => ctx.router.go('title') }, 'Title screen')),
        el('section', { class: 'settings-group', 'aria-labelledby': 'saved-levels' },
          el('h3', { class: 'settings-heading', id: 'saved-levels', text: `Saved levels (${list.length} of ${LEVELS_MAX})` }),
          rows.length
            ? el('ul', { class: 'level-list' }, rows)
            : el('p', { class: 'setting-note', text: 'Nothing saved yet. Levels save as you edit them.' }))));
    }

    function openLevel(entry) {
      closeSheet();
      startLevel(entry.level, entry.id);
    }

    function startLevel(level, id) {
      Object.assign(s, newSession(level, id, s.tool));
      render();
      checkProof();
    }

    /** Menu > Open a code: paste a level code (FL-...) to open it as a new saved level. */
    function openCode() {
      const field = el('input', {
        class: 'code-field sheet-focus', type: 'text', placeholder: 'FL-XXXX-XXXX', 'aria-label': 'Level code',
        autocapitalize: 'characters', autocomplete: 'off', spellcheck: 'false', enterkeyhint: 'go',
      });
      const error = el('p', { class: 'code-error', role: 'alert' });
      const open = () => {
        const read = decodeLevel(field.value);
        if (!read.ok) {
          error.textContent = codeProblemText(read.reason);
          field.focus();
          return;
        }
        const saved = levels().save(null, read.level);
        closeSheet();
        startLevel(read.level, saved.ok ? saved.id : null);
        s.full = !saved.ok;
        note(saved.ok ? 'Opened as a new level.' : `${LEVELS_MAX} levels are saved: delete one (Menu) to keep this one.`);
      };
      field.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
          e.preventDefault();
          open();
        }
      });
      field.addEventListener('input', () => {
        error.textContent = '';
      });
      openSheet('Open a code', el('div', { class: 'settings-groups code-block' },
        el('p', { class: 'setting-note', text: 'Paste a level code someone shared (it starts FL-).' }),
        field, error,
        el('div', { class: 'menu-buttons' }, el('button', { class: 'btn btn-primary', type: 'button', onclick: open }, 'Open'))),
      { back: openMenu, done: 'Back', doneClass: 'btn-secondary' });
    }

    reserve();
    render();
    if (s.notice) {
      note(s.notice);
      s.notice = null;
    }
    checkProof();
    return () => {
      prover.destroy();
      clearTimeout(noteTimer);
      sizer?.disconnect();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('keydown', onKey);
      canvas.removeEventListener('pointerdown', onDown);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerup', onUp);
      canvas.removeEventListener('pointercancel', onUp);
      ctx.renderer.setReserve(null);
      ctx.renderer.setScene(null);
    };
  },
};

// Long names break at a syllable (a soft hyphen) in narrow buttons.
const SOFT = { Creaseling: 'Crease\u00ADling', Lockjaw: 'Lock\u00ADjaw', Thicker: 'Thick\u00ADer', Thinner: 'Thin\u00ADner' };
const shownLabel = (label) => SOFT[label] || label;

/** A tool's picture: its game art for creatures, line art for the rest. */
function toolArt(tool, palette) {
  if (tool.kind !== 'creature') return svgIcon(TOOL_ICONS[tool.id] || TOOL_ICONS.floor, 'icon tool-icon');
  const size = 28;
  const node = document.createElement('canvas');
  node.className = 'tool-icon';
  node.setAttribute('aria-hidden', 'true');
  node.width = node.height = size * 2;
  const g = node.getContext('2d');
  if (g) {
    g.scale(2, 2);
    drawCreature(g, palette, { kind: tool.creature, hp: 1, maxHp: 1 }, 0, 0, size, { shadow: false });
  }
  return node;
}

/** The par of a level whose line wins (core/level.js checkLine). */
function levelPar(level) {
  return checkLine(level).par;
}
