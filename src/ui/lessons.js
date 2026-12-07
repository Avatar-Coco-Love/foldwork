// The Tutorial screen (D4; title row "Tutorial", route 'lessons'): the eleven
// lessons in order, each open from the start, done ones ticked (✓ and
// words). A lesson plays on the floor screen with `{ lesson: id, part: 1 }`
// (ui/lessonPlayer.js). A lesson in the plan but not built says "Coming
// soon". Back (or Esc) returns to the title. Also here: Show me's return
// paths (lessonBack) and the first-launch offer's rule (shouldOffer).

import { el } from './dom.js';
import { LESSON_PLAN, lessonById } from '../core/lessons.js';
import { loadLessons } from './lessonStore.js';

/**
 * Play lesson `id` from its first part; `from` is lesson.end's (title,
 * offer, hint, howto). `back` (a Show me link's) is where the lesson's
 * panels offer to return: see lessonBack.
 */
export function playLesson(ctx, id, from = 'title', back = null) {
  ctx.router.go('floor', { lesson: id, part: 1, from, ...(back ? { back } : {}) });
}

/**
 * Where a Show me link returns (D4 "How it fits with what's there"):
 *   { to: 'run' }                       the saved run (ctx.continueRun)
 *   { to: 'floor', params, kind }       a puzzle, shared level or test play,
 *                                       started again from the same route
 *                                       params; kind 'puzzle' | 'level' | 'test'
 *   { to: 'howto' }                     How to Play (from the title)
 *   { to: 'book', page }                the Fold Book's page (D6, FB1)
 * Returns { label, go(ctx) }, or null for no return path.
 */
export function lessonBack(back) {
  if (!back || typeof back !== 'object') return null;
  if (back.to === 'run') return { label: 'Back to the run', go: (ctx) => ctx.continueRun() || ctx.router.go('title') };
  if (back.to === 'howto') return { label: 'Back to How to Play', go: (ctx) => ctx.router.go('howto') };
  if (back.to === 'book') return { label: 'Back to the Fold Book', go: (ctx) => ctx.router.go('book', { page: back.page || null }) };
  if (back.to === 'floor' && back.params) {
    const label = { puzzle: 'Back to the puzzle', level: 'Back to the level', test: 'Back to test play' }[back.kind] || 'Back';
    return { label, go: (ctx) => ctx.router.go('floor', back.params) };
  }
  return null;
}

/**
 * Whether the title shows the first-launch offer (D4, TU3): only to a new
 * player. Pure: `meta` (core/meta.js), `save` (the saved run or null),
 * `store` (lessonStore: { done, offered }), `entry` ({ link: opened from a
 * challenge or shared level link, hintsSeen: tutorial hints seen }). Any
 * sign of play (a run ended or saved, scraps earned, a puzzle won, a hint
 * seen, a lesson passed) or an answer already given says no.
 */
export function shouldOffer(meta, save, store, entry = {}) {
  if (!store || store.offered || (store.done && store.done.size)) return false;
  if (save || entry.link || entry.hintsSeen) return false;
  const m = meta || {};
  if (m.runs > 0 || m.earned > 0) return false;
  if (m.stats && m.stats.runs > 0) return false;
  if (m.puzzles && Object.keys(m.puzzles).length) return false;
  return true;
}

/** The title row's note: "3 of 11 lessons done", "All lessons done", or nothing before any. */
export function tutorialNote(store = loadLessons()) {
  const n = LESSON_PLAN.filter((l) => store.done.has(l.id)).length;
  if (!n) return null;
  return n === LESSON_PLAN.length ? 'All lessons done' : `${n} of ${LESSON_PLAN.length} lessons done`;
}

export const lessonsScreen = {
  mount(root, ctx, params = {}) {
    ctx.renderer.setScene(null);
    const back = () => ctx.router.go('title');
    const store = loadLessons();
    const row = (plan, i) => {
      const built = !!lessonById(plan.id);
      const done = store.done.has(plan.id);
      const note = !built ? 'Coming soon' : done ? '✓ Done' : 'Not done yet';
      return el('li', { class: 'level-item' },
        el('button', {
          class: 'btn setting-row level-row lesson-row',
          type: 'button',
          'data-lesson-id': plan.id,
          disabled: !built,
          'aria-label': `Lesson ${i + 1}: ${plan.title}. ${note.replace(/^✓ /, '')}`,
          onclick: built ? () => playLesson(ctx, plan.id) : null,
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: `${i + 1} · ${plan.title}` }),
          el('span', { class: 'setting-note', text: note }))));
    };
    const panel = el('div', { class: 'menu settings lessons' },
      el('h2', { class: 'outcome-title', text: 'Tutorial' }),
      el('p', { class: 'subtitle', text: tutorialNote(store) || 'Short lessons, any order.' }),
      el('p', { class: 'settings-about', text: 'Each lesson shows one idea being done, then it\'s your turn. Pause or step through the demo any time.' }),
      el('div', { class: 'settings-groups' },
        el('ul', { class: 'level-list' }, LESSON_PLAN.map(row))),
      el('div', { class: 'menu-buttons' },
        el('button', { class: 'btn btn-primary', type: 'button', onclick: back }, 'Back')));
    root.append(panel);
    // Focus the lesson just played (back from it), else the first not done, else Back.
    const next = LESSON_PLAN.find((l) => lessonById(l.id) && !store.done.has(l.id));
    const focusId = params.from || (next && next.id);
    const target = (focusId && panel.querySelector(`[data-lesson-id="${focusId}"]:not([disabled])`)) || panel.querySelector('.btn-primary');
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
