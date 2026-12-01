// Puzzle of the Day streak and past days (2.5, P1). Pure; no DOM. Kept
// apart from core/potd.js so the meta (core/meta.js) can read it without
// loading the par table. Design: docs/08-roadmap.md "2.x content (D1)",
// decisions in OPEN-QUESTIONS "Puzzle of the Day streak".

import { isDailyDate, dayNumber, dateOfDay } from './daily.js';

// The streak (P1, 2.5): consecutive UTC days with the day's puzzle
// cleared on that day (a past day played later earns stars, not streak).
// Kept small in the meta, not as a list of days:
//
//   meta.potd = { last, run, best, days }
//     last  the latest day counted ('YYYY-MM-DD'), or null
//     run   the streak ending on `last`
//     best  the longest streak so far
//     days  days counted in all

/** An empty streak record. */
export function emptyPotdStreak() {
  return { last: null, run: 0, best: 0, days: 0 };
}

const whole = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** meta.potd read back: broken fields start fresh. */
export function parsePotdStreak(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return emptyPotdStreak();
  const last = isDailyDate(data.last) ? data.last : null;
  const run = last ? Math.max(1, whole(data.run)) : 0;
  return { last, run, best: Math.max(run, whole(data.best)), days: Math.max(run, whole(data.days)) };
}

/**
 * The meta after the Puzzle of the Day for `date` is cleared on that day:
 * { meta, counted } (counted false when the day was already counted, or
 * is older than the latest one counted).
 */
export function recordPotdDay(meta, date) {
  const s = parsePotdStreak(meta.potd);
  if (!isDailyDate(date) || (s.last && dayNumber(date) <= dayNumber(s.last))) return { meta, counted: false };
  const run = s.last && dayNumber(date) === dayNumber(s.last) + 1 ? s.run + 1 : 1;
  const potd = { last: date, run, best: Math.max(s.best, run), days: s.days + 1 };
  return { meta: { ...meta, potd }, counted: true };
}

/**
 * The streak as of `today` ('YYYY-MM-DD'): { current, best, days, today
 * (whether today is already counted) }. A streak stays alive through
 * today while yesterday was counted.
 */
export function potdStreak(meta, today) {
  const s = parsePotdStreak(meta && meta.potd);
  const gap = s.last ? dayNumber(today) - dayNumber(s.last) : Infinity;
  return { current: gap === 0 || gap === 1 ? s.run : 0, best: s.best, days: s.days, today: gap === 0 };
}

/** The `count` days before `today`, newest first ('YYYY-MM-DD'). */
export function pastDays(today, count = POTD_PAST_DAYS) {
  const n = dayNumber(today);
  return Array.from({ length: count }, (_, i) => dateOfDay(n - 1 - i));
}

/** How many past days the Puzzles screen lists (besides today). */
export const POTD_PAST_DAYS = 7;
