// The Puzzles screen (2.0, L4; title row "Puzzles"): the campaign's
// chapters, each level with its stars (marks and words), locked levels
// saying what opens them. A level plays on the floor screen with
// `{ level, puzzle: id }` (Puzzle mode: no relics, run HP or scraps; the
// win panel shows the stars). Back (or Esc) returns to the title.
// Stars and order: core/puzzles.js. The Puzzle of the Day (L5) is on top,
// with its streak and the last 7 days (P1: core/potdStreak.js).

import { el } from './dom.js';
import {
  campaignLevels, campaignProgress, isOpen, puzzleRecord, puzzleKey, starCount, starMarks, CHAPTER_NAMES,
} from '../core/puzzles.js';
import { puzzleOfTheDay } from '../core/potd.js';
import { potdStreak, pastDays } from '../core/potdStreak.js';
import { dailyDate, dailyLabel } from '../core/daily.js';
import { spiritDef } from '../core/spirits.js';
import { parText } from '../core/prove.js';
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

/**
 * What the floor screen needs for puzzle `id` ('potd' with its `date`, or
 * a campaign id): { id, name (the HUD's), par, level }, or null.
 */
export function puzzleEntry(id, date) {
  if (id === POTD_ID) {
    const p = todaysPuzzle(date);
    return p && { id, name: `Daily puzzle · ${dailyLabel(date)}`, par: p.par, level: p.level, from: potdRowId(date) };
  }
  const lv = campaignEntry(id);
  return lv && { ...lv, name: `${lv.number} · ${lv.level.title || 'Untitled'}` };
}

/** The campaign entry after `id` (null after the last, or for the Puzzle of the Day). */
export function nextCampaignEntry(id) {
  const list = campaignList();
  const i = list.findIndex((lv) => lv.id === id);
  return i >= 0 ? list[i + 1] || null : null;
}

export const POTD_ID = 'potd';
const potdCache = new Map();
/**
 * The Puzzle of the Day for `date` (core/potd.js; today by default), kept
 * while the Puzzles screen's days are (a few dates at most).
 */
export function todaysPuzzle(date = dailyDate()) {
  if (!potdCache.has(date)) {
    if (potdCache.size > 16) potdCache.clear();
    potdCache.set(date, puzzleOfTheDay(date));
  }
  return potdCache.get(date);
}

/** The Puzzles screen's row id for the puzzle of `date` (today's is 'potd'). */
export function potdRowId(date, today = dailyDate()) {
  return date === today ? POTD_ID : `${POTD_ID}-${date}`;
}

/** "3 days": a streak's length in words. */
export function streakText(n) {
  return `${n} ${n === 1 ? 'day' : 'days'}`;
}

/** Play the Puzzle of the Day for `date` (today by default). */
export function playPotd(ctx, date = dailyDate()) {
  const p = todaysPuzzle(date);
  if (p) ctx.router.go('floor', { floor: 1, level: p.level, puzzle: POTD_ID, date });
}

/** The Puzzle of the Day's note: its spirit, today's stars and the streak in words. */
export function potdNote(meta, date = dailyDate()) {
  const p = todaysPuzzle(date);
  if (!p) return null;
  const n = starCount(puzzleRecord(meta, puzzleKey(p.level)).stars);
  const streak = potdStreak(meta, date).current;
  return `${dailyLabel(date)} · ${spiritDef(p.spirit).name} · ${n ? `${starMarks(n)} ${n} of 3 stars` : 'not cleared yet'}${streak ? ` · Streak: ${streakText(streak)}` : ''}`;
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

    // The Puzzle of the Day (L5): a template floor with a spirit, new each
    // day; its streak, and the last 7 days to play for stars (P1).
    const todayDate = dailyDate();
    const today = todaysPuzzle(todayDate);
    const streak = potdStreak(ctx.meta, todayDate);
    const past = pastDays(todayDate).map((date) => todaysPuzzle(date)).filter(Boolean);
    const dayRow = (p) => {
      const n = starCount(puzzleRecord(ctx.meta, puzzleKey(p.level)).stars);
      const sp = spiritDef(p.spirit);
      const stars = n ? `${starMarks(n)} ${n} of 3 stars` : 'Not cleared yet';
      const label = p.date === todayDate ? `Puzzle of the Day · ${dailyLabel(p.date)}` : dailyLabel(p.date);
      return el('li', { class: 'level-item' },
        el('button', {
          class: 'btn setting-row level-row puzzle-row',
          type: 'button',
          'data-puzzle': potdRowId(p.date, todayDate),
          'aria-label': `Puzzle of the Day, ${dailyLabel(p.date)}. ${sp.name}. ${n ? `${n} of 3 stars` : 'Not cleared yet'}. Par: ${parText(p.par)}`,
          onclick: () => playPotd(ctx, p.date),
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: label }),
          el('span', { class: 'setting-note', text: `${sp.name} · ${stars} · Par: ${parText(p.par)}` }))));
    };
    const streakLine = streak.current || streak.best
      ? `Streak: ${streakText(streak.current)}${streak.today || !streak.current ? '' : ' (clear today\'s to keep it)'} · Best: ${streakText(streak.best)}`
      : 'Clear the day\'s puzzle on its day to start a streak.';

    const panel = el('div', { class: 'menu settings puzzles' },
      el('h2', { class: 'outcome-title', text: 'Puzzles' }),
      el('p', { class: 'subtitle', text: `${progress.stars} of ${progress.max} stars · ${progress.cleared} of ${progress.total} cleared` }),
      el('p', { class: 'settings-about', text: 'Hand-made floors, outside the run: no relics, no scraps. ★ Clear it, ★ use no more folds than par, ★ take no more turns than par.' }),
      el('div', { class: 'settings-groups' }, today ? el('section', { class: 'settings-group', 'aria-labelledby': 'puzzles-today' },
        el('h3', { class: 'settings-heading', id: 'puzzles-today', text: 'Today' }),
        el('p', { class: 'settings-about potd-streak', text: streakLine }),
        el('ul', { class: 'level-list' }, dayRow(today))) : null,
      chapters.map((ch) => el('section', {
        class: 'settings-group', 'aria-labelledby': `puzzles-ch${ch}`,
      },
      el('h3', { class: 'settings-heading', id: `puzzles-ch${ch}`, text: `Chapter ${ch}: ${CHAPTER_NAMES[ch] || ''}` }),
      el('ul', { class: 'level-list' }, list.filter((lv) => lv.chapter === ch).map(row)))),
      past.length ? el('section', { class: 'settings-group', 'aria-labelledby': 'puzzles-past' },
        el('h3', { class: 'settings-heading', id: 'puzzles-past', text: 'Puzzle of the Day: last 7 days' }),
        el('p', { class: 'settings-about', text: 'Play for stars; only the day itself counts toward the streak.' }),
        el('ul', { class: 'level-list' }, past.map(dayRow))) : null),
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
