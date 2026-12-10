// The spirit screen's Grade row (D7b; spec: docs/08-roadmap.md "Grades
// (D7)" Screens). Short Runs only, once grade 1 is open
// (core/grades.js gradeOpen). A stepper: - and + buttons (44 px), Left
// and Right or - and + keys, the number read out by a live label; under
// it the grade's burdens as glyph + name (shape and text, never color).
// The pure parts (gradeLines, stepGrade, gradeKeyStep) are tested in
// tests/grades.test.js; gradePicker builds the DOM.

import { el } from './dom.js';
import { GRADE_TWISTS, clampGrade } from '../core/grades.js';
import { twistDef, TWIST_SCRAPS } from '../core/twists.js';
import { spiritDef } from '../core/spirits.js';

/** What grade 0 says. */
export const PLAIN_GRADE = 'Plain paper: no burdens';

/**
 * Grade `grade`'s burdens, one per rung, easiest first: { id, rung,
 * glyph, name, skips } where `skips` names the spirits the burden passes
 * by ("Foil: not for the Crab (its perk)"), or null.
 */
export function gradeLines(grade) {
  return GRADE_TWISTS.slice(0, clampGrade(grade)).map((id, i) => {
    const t = twistDef(id);
    const ex = (t.excludes || []).map((s) => `the ${spiritDef(s).name}`);
    return {
      id, rung: i + 1, glyph: t.glyph, name: t.name, skips: ex.length ? `${t.name}: not for ${ex.join(' or ')} (its perk)` : null,
    };
  });
}

/** The grade one step (`delta` ±1) from `grade`, kept within 0..open. */
export function stepGrade(grade, delta, open) {
  return Math.max(0, Math.min(clampGrade(open), clampGrade(grade) + delta));
}

/** The step a key asks for (Left or -: -1; Right or +: +1), or 0. */
export function gradeKeyStep(key) {
  if (key === 'ArrowLeft' || key === '-' || key === '_') return -1;
  if (key === 'ArrowRight' || key === '+' || key === '=') return 1;
  return 0;
}

/** The label a screen reader hears: "Grade 3: Brittle Paper, Lean Offers, Quiet Spirits." */
export function gradeLabel(grade) {
  const g = clampGrade(grade);
  if (!g) return `Grade 0. ${PLAIN_GRADE}.`;
  return `Grade ${g}: ${gradeLines(g).map((l) => l.name).join(', ')}.`;
}

/**
 * The Grade row: `grade` to start at, `open` the highest open. `onChange(g)`
 * runs on each step. Returns { node, step(delta), grade() } (the screen's
 * key handler calls step).
 */
export function gradePicker({ grade = 0, open = 0, onChange = () => {} }) {
  let g = stepGrade(grade, 0, open);
  const value = el('span', { class: 'grade-value', role: 'status', 'aria-live': 'polite' });
  const list = el('ul', { class: 'grade-burdens', 'aria-hidden': 'true' });
  const note = el('p', { class: 'grade-note' });
  const step = (delta) => {
    const next = stepGrade(g, delta, open);
    if (next === g) return;
    g = next;
    sync();
    onChange(g);
  };
  const down = el('button', {
    class: 'btn grade-step', type: 'button', 'aria-label': 'Lower grade', 'aria-keyshortcuts': 'ArrowLeft -', onclick: () => step(-1),
  }, '−');
  const up = el('button', {
    class: 'btn grade-step', type: 'button', 'aria-label': 'Raise grade', 'aria-keyshortcuts': 'ArrowRight +', onclick: () => step(1),
  }, '+');
  function sync() {
    value.textContent = `Grade ${g}`;
    value.setAttribute('aria-label', gradeLabel(g));
    down.disabled = g <= 0;
    up.disabled = g >= open;
    const lines = gradeLines(g);
    list.replaceChildren(...lines.map((l) => el('li', { class: 'grade-burden', 'data-twist': l.id },
      el('span', { class: 'grade-glyph', text: l.glyph }), ` ${l.name}`)));
    const skips = lines.map((l) => l.skips).filter(Boolean);
    note.textContent = g ? `Each burden: +${TWIST_SCRAPS} paper scraps a floor.${skips.length ? ` ${skips.join('. ')}.` : ''}` : `${PLAIN_GRADE}.`;
  }
  sync();
  const node = el('div', { class: 'grade-pick' },
    el('h3', { class: 'settings-heading', text: 'Grade' }),
    el('div', { class: 'grade-stepper', role: 'group', 'aria-label': `Grade, 0 to ${open}` }, down, value, up),
    list,
    note);
  return { node, step, grade: () => g };
}
