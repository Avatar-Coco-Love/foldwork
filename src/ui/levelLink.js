// Shared level links (2.0, L3): ?level=CODE. main.js reads the code at
// start (ui/share.js readLevelLink: strict) and calls openLevelLink. A
// level whose proof replays (core/prove.js levelStatus 'ready') plays at
// once on the floor screen, as a test play marked `shared` (its end
// offers Open in editor and the title). Anything else comes here first:
//   - a code that doesn't read says so, and never half-loads
//   - a level proven by an older LOGIC_VERSION whose line no longer wins,
//     or one never proven, is proven in the worker (editor caps), with
//     progress and Cancel: winnable plays with the new par, else it says
//     why ("Made for an older version of Foldwork") and offers Open in
//     editor and the title
// Puzzle mode (L4) takes over playing these levels; this screen stays the
// way in.

import { el } from './dom.js';
import { createProver } from './proveSearch.js';
import { editLevel } from './editor.js';
import { PROVE_CAPS, PROVE_WORDS, reproveOutcome } from '../core/prove.js';

/** Play the level `link` (readLevelLink's, ok or not) holds, or show why not. */
export function openLevelLink(ctx, link) {
  if (link.ok && link.status.status === 'ready') ctx.router.go('floor', { floor: 1, level: link.status.level, shared: true });
  else ctx.router.go('level', { link });
}

export const levelLinkScreen = {
  mount(root, ctx, params) {
    // No link (a dev ?screen=level): say the code doesn't read.
    const link = params.link || { ok: false, text: PROVE_WORDS.code };
    ctx.renderer.setScene(null);
    const prover = createProver();
    let timer = 0;
    const panel = el('div', { class: 'menu settings level-link', role: 'region', 'aria-labelledby': 'level-link-title' });
    root.append(panel);

    const toTitle = () => {
      ctx.clearLevelLink();
      ctx.router.go('title');
    };
    const toEditor = (level) => {
      ctx.clearLevelLink();
      editLevel(ctx, level);
    };

    function show(text, body, buttons) {
      panel.replaceChildren(...[
        el('h2', { class: 'outcome-title', id: 'level-link-title', text: 'Shared level' }),
        link.ok && link.level.title ? el('p', { class: 'subtitle level-link-name', text: link.level.title }) : null,
        text,
        body,
        el('div', { class: 'menu-buttons' }, buttons),
      ].filter(Boolean));
      panel.querySelector('.btn-primary')?.focus({ preventScroll: true });
    }

    /** It can't be played: say why; the level (if it read) can still be opened in the editor. */
    function failed(words, level = null) {
      show(el('p', { class: 'code-error', role: 'alert', text: words }), null, [
        level ? el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => toEditor(level) }, 'Open in editor') : null,
        el('button', { class: 'btn btn-primary', type: 'button', onclick: toTitle }, 'Title'),
      ]);
    }

    function prove() {
      const { level } = link;
      const { reason } = link.status;
      const started = Date.now();
      let explored = 0;
      const bar = el('progress', { class: 'prove-progress', max: PROVE_CAPS.maxStates, 'aria-label': 'Positions checked' });
      const count = el('p', { class: 'setting-note prove-count', text: 'Proving…' });
      const tick = () => {
        const secs = Math.floor((Date.now() - started) / 1000);
        count.textContent = explored
          ? `Proving… ${explored.toLocaleString('en')} of ${PROVE_CAPS.maxStates.toLocaleString('en')} positions checked · ${secs}s`
          : `Proving… ${secs}s`;
      };
      timer = setInterval(tick, 1000);
      const cancel = () => {
        prover.cancel();
        failed('Cancelled: the level wasn\'t checked, so it can\'t be played here.', { ...level, line: null });
      };
      show(el('p', {
        class: 'subtitle',
        text: reason === 'older'
          ? 'This level was made for an older Foldwork. Checking it still has a way to win…'
          : 'This level hasn\'t been proven yet. Looking for a way to win…',
      }), el('div', { class: 'prove' }, bar, count), [
        el('button', { class: 'btn btn-primary', type: 'button', onclick: cancel }, 'Cancel'),
      ]);
      prover.prove(level, {
        onProgress: (p) => {
          explored = p.explored;
          bar.value = p.explored;
          tick();
        },
      }).then((result) => {
        clearInterval(timer);
        if (!result) return; // cancelled, or the screen has gone
        const out = reproveOutcome(reason, result);
        if (out.status === 'ready') ctx.router.go('floor', { floor: 1, level: out.level, shared: true });
        else failed(out.text, { ...level, line: null });
      });
    }

    if (!link.ok) failed(link.text);
    else if (link.status.status === 'prove') prove();
    else failed(PROVE_WORDS.code); // not expected: openLevelLink plays ready levels

    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      toTitle();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      clearInterval(timer);
      prover.destroy();
      window.removeEventListener('keydown', onKey);
    };
  },
};
