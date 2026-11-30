// The Puzzles screen (2.0, L4; title row "Puzzles"): the campaign's
// chapters, each level with its stars (marks and words), locked levels
// saying what opens them. A level plays on the floor screen with
// `{ level, puzzle: id }` (Puzzle mode: no relics, run HP or scraps; the
// win panel shows the stars). Back (or Esc) returns to the title.
// Stars and order: core/puzzles.js.

import { el } from './dom.js';
import {
  campaignLevels, campaignProgress, isOpen, puzzleRecord, starCount, starMarks, CHAPTER_NAMES,
} from '../core/puzzles.js';
import { CAMPAIGN } from '../core/puzzleCampaign.js';

let campaign = null;
/** The campaign's levels, read once (decoded and checked). */
export function campaignList() {
  return (campaign ||= campaignLevels(CAMPAIGN));
}

/** The campaign entry with `id`, or null. */
export function campaignEntry(id) {
  return campaignList().find((lv) => lv.id === id) || null;
}

/** The campaign entry after `id` (null after the last). */
export function nextCampaignEntry(id) {
  const list = campaignList();
  const i = list.findIndex((lv) => lv.id === id);
  return i >= 0 ? list[i + 1] || null : null;
}

/** Play campaign entry `lv`. */
export function playPuzzle(ctx, lv) {
  ctx.router.go('floor', { floor: 1, level: lv.level, puzzle: lv.id });
}

/** The title row's note: "5 of 36 stars" once any are earned. */
export function puzzlesNote(meta) {
  const p = campaignProgress(meta, campaignList());
  return p.stars ? `${p.stars} of ${p.max} stars · ${p.cleared} of ${p.total} cleared` : `${p.total} puzzles`;
}

export const puzzlesScreen = {
  mount(root, ctx, params = {}) {
    ctx.renderer.setScene(null);
    const back = () => ctx.router.go('title');
    const list = campaignList();
    const progress = campaignProgress(ctx.meta, list);
    const chapters = [...new Set(list.map((lv) => lv.chapter))];

    const row = (lv) => {
      const i = list.indexOf(lv);
      const open = isOpen(ctx.meta, list, i);
      const rec = puzzleRecord(ctx.meta, lv.key);
      const n = starCount(rec.stars);
      const name = lv.level.title || 'Untitled';
      const note = !open ? `🔒 Clear ${list[i - 1].number} to open`
        : n ? `${starMarks(n)} ${n} of 3 stars` : 'Not cleared yet';
      return el('li', { class: 'level-item' },
        el('button', {
          class: 'btn setting-row level-row puzzle-row',
          type: 'button',
          'data-puzzle': lv.id,
          disabled: !open,
          'aria-label': `${lv.number} ${name}. ${note.replace(/^🔒 /, 'Locked: ').replace(/^[★☆]+ /, '')}`,
          onclick: open ? () => playPuzzle(ctx, lv) : null,
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: `${lv.number} · ${name}` }),
          el('span', { class: 'setting-note', text: note }))));
    };

    const panel = el('div', { class: 'menu settings puzzles' },
      el('h2', { class: 'outcome-title', text: 'Puzzles' }),
      el('p', { class: 'subtitle', text: `${progress.stars} of ${progress.max} stars · ${progress.cleared} of ${progress.total} cleared` }),
      el('p', { class: 'settings-about', text: 'Hand-made floors, outside the run: no relics, no scraps. ★ Clear it, ★ use no more folds than par, ★ take no more turns than par.' }),
      el('div', { class: 'settings-groups' }, chapters.map((ch) => el('section', {
        class: 'settings-group', 'aria-labelledby': `puzzles-ch${ch}`,
      },
      el('h3', { class: 'settings-heading', id: `puzzles-ch${ch}`, text: `Chapter ${ch}: ${CHAPTER_NAMES[ch] || ''}` }),
      el('ul', { class: 'level-list' }, list.filter((lv) => lv.chapter === ch).map(row))))),
      el('div', { class: 'menu-buttons' },
        el('button', { class: 'btn btn-primary', type: 'button', onclick: back }, 'Back')));
    root.append(panel);
    // Focus the level just played (back from it), else the next to play, else Back.
    const focusId = params.from || (progress.next && progress.next.id);
    const target = (focusId && panel.querySelector(`[data-puzzle="${focusId}"]:not([disabled])`)) || panel.querySelector('.btn-primary');
    target?.focus({ preventScroll: false });
    const onKey = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented) return;
      e.preventDefault();
      back();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  },
};
