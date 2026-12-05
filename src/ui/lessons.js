// The Tutorial screen (D4; title row "Tutorial", route 'lessons'): the ten
// lessons in order, each open from the start, done ones ticked (✓ and
// words). A lesson plays on the floor screen with `{ lesson: id, part: 1 }`
// (ui/lessonPlayer.js). Lessons not built yet say "Coming soon". Back (or
// Esc) returns to the title.

import { el } from './dom.js';
import { LESSON_PLAN, lessonById } from '../core/lessons.js';
import { loadLessons } from './lessonStore.js';

/** Play lesson `id` from its first part; `from` is lesson.end's (title, offer, hint, howto). */
export function playLesson(ctx, id, from = 'title') {
  ctx.router.go('floor', { lesson: id, part: 1, from });
}

/** The title row's note: "3 of 10 lessons done", "All lessons done", or nothing before any. */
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
