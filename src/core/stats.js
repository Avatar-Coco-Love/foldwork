// Stats & History (docs/04 screen 9, Phase 7e): what the player has done
// over all their runs. Pure; no DOM. The record lives in the meta
// (core/meta.js) as `meta.stats`; the daily history is `meta.daily`
// (core/daily.js), read here for the list and the streaks.
//
//   Stats = {
//     runs,       runs ended (won, lost or given up)
//     won, lost,
//     abandoned,  given up (a new run started over it)
//     cleared,    floors cleared, over all runs
//     foldKills,  enemies killed by the player's folds
//     crane,      Great Crane wins (endless Cranes included; a Long
//                 Fold run's act 1-2 bosses)
//     mantis,     Grand Mantis wins (B1: a Long Fold run's act 3 boss;
//                 older stats read 0)
//     long,       { runs, won, best }: Long Fold runs ended (core/acts.js;
//                 3.0.0), won, and the furthest act reached (0 for none;
//                 ACT_COUNT is act 3; a win is counted in won). Older
//                 stats read zeros
//     endless,    { runs, deepest }: endless runs ended (a loss or End
//                 here; 1.1) and the deepest one's EndlessRecord, or null
//     best,       null, or the run that cleared the most floors (the first
//                 to reach that many): RunRecord
//     spirits,    { [spirit id, or 'none']: { runs, won, best, deepest?,
//                 grade? } }; best is the most floors that spirit cleared
//                 in one run, deepest its deepest endless point { loop,
//                 floor }, grade the highest grade it won (D7; absent: 0)
//     recent,     [RunRecord], newest first, at most RECENT_RUNS
//   }
//   RunRecord = {
//     at,         when it ended (ms since epoch)
//     spirit,     spirit id or null
//     outcome,    'won' | 'lost' | 'abandoned' | 'endless' (an endless run's
//                 end: then floor is the deepest floor reached, loop its
//                 loop, cleared the floors since the win, twists the
//                 twists held)
//     floor,      the floor it ended on
//     cleared,    floors cleared
//     lastFloor,  floors in the run
//     scraps,     paper scraps it banked
//     daily,      the daily's date, or null
//     practice,   a practice daily
//     act,        a Long Fold run's act when it ended (3.0.0; absent for
//                 a Short Run: then floor is within that act)
//     grade,      a graded run's grade (D7, core/grades.js; absent: 0)
//   }
//
// User's choices (7e): totals, best run, per spirit and recent runs; the
// daily history is a list of days with the current and best streaks.
// Stats were first kept in 7e, so an older meta's earlier runs (meta.runs)
// aren't in them; statsView says how many.

import { potdStreak } from './potdStreak.js';
import { BOSS_FLOOR } from './run.js';
import {
  isLongRun, bossesBeaten, runFloors, actOf, actDef, ACT_COUNT,
} from './acts.js';
import { spiritDef, SPIRIT_DEFS } from './spirits.js';
import { dailyDate, dailyLabel, dailyResultText, dayNumber } from './daily.js';
import { layoutsFound } from './layouts.js';
import { endlessReach, cranesAgain, loopLabel } from './endless.js';
import { endlessTwists } from './twists.js';
import { clampGrade, gradeOf } from './grades.js';

/** The Long Fold act whose boss is the Grand Mantis (B1: act 3, card). */
const MANTIS_ACT = 3;

/** How many runs the recent list keeps. */
export const RECENT_RUNS = 20;

export const RUN_OUTCOMES = Object.freeze(['won', 'lost', 'abandoned']);

/** Outcomes a RunRecord may have: a run's, or an endless run's end. */
export const RECORD_OUTCOMES = Object.freeze([...RUN_OUTCOMES, 'endless']);

/** The spirits table key for a run with no spirit. */
const NO_SPIRIT = 'none';

/** A new player's stats. */
export function createStats() {
  return {
    runs: 0, won: 0, lost: 0, abandoned: 0, cleared: 0, foldKills: 0, crane: 0, mantis: 0, long: { runs: 0, won: 0, best: 0 }, endless: { runs: 0, deepest: null },
    best: null, spirits: {}, recent: [],
  };
}

const count = (n) => (Number.isInteger(n) && n >= 0 ? n : 0);

/** A RunRecord read back, or null when it isn't one. */
function parseRecord(r) {
  if (!r || typeof r !== 'object' || !RECORD_OUTCOMES.includes(r.outcome)) return null;
  const out = {
    ...r,
    ...(r.outcome === 'endless' ? { loop: Math.max(2, count(r.loop)), twists: count(r.twists) } : {}),
    at: Number.isFinite(r.at) ? r.at : 0,
    spirit: typeof r.spirit === 'string' ? r.spirit : null,
    floor: count(r.floor),
    cleared: count(r.cleared),
    lastFloor: count(r.lastFloor),
    scraps: count(r.scraps),
    daily: typeof r.daily === 'string' ? r.daily : null,
    practice: !!r.practice,
    ...(count(r.act) ? { act: Math.min(ACT_COUNT, r.act) } : {}),
    grade: clampGrade(r.grade),
  };
  if (!out.grade) delete out.grade;
  return out;
}

/** meta.stats.long read back (Long Fold, 3.0.0): zeros when missing. */
function parseLong(l) {
  if (!l || typeof l !== 'object') return { runs: 0, won: 0, best: 0 };
  return { runs: count(l.runs), won: count(l.won), best: Math.min(ACT_COUNT, count(l.best)) };
}

/** A { loop, floor } endless point read back, or null. */
function parseReach(r) {
  if (!r || typeof r !== 'object' || !(count(r.loop) >= 2) || !(count(r.floor) >= 1)) return null;
  return { loop: r.loop, floor: r.floor };
}

function parseEndless(e) {
  if (!e || typeof e !== 'object') return { runs: 0, deepest: null };
  const deepest = parseRecord(e.deepest);
  return { runs: count(e.runs), deepest: deepest && deepest.outcome === 'endless' ? deepest : null };
}

/** Whether endless point `a` ({ loop, floor }) is deeper than `b` (or b is null). */
export function deeper(a, b) {
  return !b || a.loop > b.loop || (a.loop === b.loop && a.floor > b.floor);
}

/** meta.stats read back: missing or broken fields start at zero; others kept. */
export function parseStats(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return createStats();
  const spirits = {};
  if (data.spirits && typeof data.spirits === 'object' && !Array.isArray(data.spirits)) {
    for (const [id, s] of Object.entries(data.spirits)) {
      if (s && typeof s === 'object') {
        spirits[id] = {
          ...s, runs: count(s.runs), won: count(s.won), best: count(s.best), deepest: parseReach(s.deepest), grade: clampGrade(s.grade),
        };
        if (!spirits[id].deepest) delete spirits[id].deepest;
        if (!spirits[id].grade) delete spirits[id].grade;
      }
    }
  }
  return {
    ...data,
    runs: count(data.runs),
    won: count(data.won),
    lost: count(data.lost),
    abandoned: count(data.abandoned),
    cleared: count(data.cleared),
    foldKills: count(data.foldKills),
    crane: count(data.crane),
    mantis: count(data.mantis),
    long: parseLong(data.long),
    endless: parseEndless(data.endless),
    best: parseRecord(data.best),
    spirits,
    recent: Array.isArray(data.recent) ? data.recent.map(parseRecord).filter(Boolean).slice(0, RECENT_RUNS) : [],
  };
}

/** The RunRecord for `run` ending as `outcome` at `at`, having banked `scraps`. */
export function runRecord(run, outcome, scraps = 0, at = 0) {
  return {
    at,
    spirit: run.spirit ?? null,
    outcome,
    floor: run.floor,
    cleared: run.cleared,
    lastFloor: runFloors(run), // a Long Fold run's floors in all acts (core/acts.js)
    scraps: count(scraps),
    daily: run.daily || null,
    practice: !!run.practice,
    ...(isLongRun(run) ? { act: actOf(run) } : {}),
    ...(gradeOf(run) ? { grade: gradeOf(run) } : {}),
  };
}

/**
 * Whether Long Fold is open on the title screen (3.0.0): after the first
 * Great Crane win. Stats count Crane wins since PR 48 and won runs since
 * 7e (every won run beat the Crane), so players from before either keep
 * it open too (OPEN-QUESTIONS "Long Fold (3.0.0)").
 */
export function longFoldOpen(meta) {
  const s = parseStats(meta && meta.stats);
  return s.crane > 0 || s.won > 0 || s.long.runs > 0;
}

/** "Act 2 of 3: Foil" (Long Fold's best act; stats, title). */
export function actReachedText(act) {
  const def = actDef(act);
  return def ? `Act ${act} of ${ACT_COUNT}: ${def.name}` : 'None yet';
}

/**
 * The meta after a run ends (`outcome`: 'won', 'lost' or 'abandoned'),
 * having banked `scraps`, at `at` (ms since epoch).
 */
export function recordRun(meta, run, outcome, scraps = 0, at = 0) {
  if (!run || !RUN_OUTCOMES.includes(outcome)) return meta;
  const s = parseStats(meta.stats);
  const rec = runRecord(run, outcome, scraps, at);
  const key = rec.spirit || NO_SPIRIT;
  const sp = s.spirits[key] || { runs: 0, won: 0, best: 0 };
  const won = outcome === 'won';
  // D7: a spirit's highest grade won (core/grades.js raiseGrade keeps the ladder).
  const grade = won && rec.grade && rec.grade > (sp.grade || 0) ? { grade: rec.grade } : {};
  const stats = {
    ...s,
    runs: s.runs + 1,
    won: s.won + (won ? 1 : 0),
    lost: s.lost + (outcome === 'lost' ? 1 : 0),
    abandoned: s.abandoned + (outcome === 'abandoned' ? 1 : 0),
    cleared: s.cleared + rec.cleared,
    foldKills: s.foldKills + count(run.foldKills),
    // Long Fold (core/acts.js): acts 1-2 end with the Crane, act 3 with
    // the Grand Mantis (B1).
    crane: s.crane + (isLongRun(run) ? Math.min(bossesBeaten(run), MANTIS_ACT - 1) : won && run.lastFloor === BOSS_FLOOR ? 1 : 0),
    mantis: s.mantis + (isLongRun(run) && bossesBeaten(run) >= MANTIS_ACT ? 1 : 0),
    long: isLongRun(run)
      ? { runs: s.long.runs + 1, won: s.long.won + (won ? 1 : 0), best: Math.max(s.long.best, actOf(run)) }
      : s.long,
    best: !s.best || rec.cleared > s.best.cleared ? rec : s.best,
    spirits: {
      ...s.spirits,
      [key]: {
        ...sp, runs: sp.runs + 1, won: sp.won + (won ? 1 : 0), best: Math.max(sp.best, rec.cleared), ...grade,
      },
    },
    recent: [rec, ...s.recent].slice(0, RECENT_RUNS),
  };
  return { ...meta, stats };
}

/**
 * The meta after an endless run ends (a loss or End here; core/endless.js)
 * having banked `scraps`. It is neither a run nor a win or loss (the win
 * was recorded when the Crane fell): it adds the floors, fold kills and
 * Cranes since the win to the totals, counts an endless run, keeps the
 * deepest point overall and per spirit, and lists it in recent runs.
 */
export function recordEndless(meta, run, scraps = 0, at = 0) {
  if (!run || !run.endless) return meta;
  const s = parseStats(meta.stats);
  const reach = endlessReach(run);
  const { won } = run.endless;
  const rec = {
    ...runRecord(run, 'endless', scraps, at),
    floor: reach.floor,
    loop: reach.loop,
    cleared: Math.max(0, run.cleared - won.cleared),
    twists: endlessTwists(run).length, // taken on loop screens, not a grade's (D7)
  };
  const key = rec.spirit || NO_SPIRIT;
  const sp = s.spirits[key] || { runs: 0, won: 0, best: 0 };
  const stats = {
    ...s,
    cleared: s.cleared + rec.cleared,
    foldKills: s.foldKills + Math.max(0, count(run.foldKills) - won.foldKills),
    crane: s.crane + cranesAgain(run),
    endless: { runs: s.endless.runs + 1, deepest: deeper(rec, s.endless.deepest) ? rec : s.endless.deepest },
    spirits: { ...s.spirits, [key]: { ...sp, deepest: deeper(reach, sp.deepest) ? reach : sp.deepest } },
    recent: [rec, ...s.recent].slice(0, RECENT_RUNS),
  };
  return { ...meta, stats };
}

/**
 * Daily streaks from meta.daily: { current, best, days }. A day counts
 * when its scored run was played (any result). The current streak runs
 * back from today, or from yesterday while today isn't played yet.
 */
export function dailyStreaks(daily, now = Date.now()) {
  const days = Object.keys(daily || {}).map(dayNumber).sort((a, b) => a - b);
  let best = 0;
  let run = 0;
  for (let i = 0; i < days.length; i++) {
    run = i > 0 && days[i] === days[i - 1] + 1 ? run + 1 : 1;
    best = Math.max(best, run);
  }
  const have = new Set(days);
  let day = dayNumber(dailyDate(now));
  if (!have.has(day)) day -= 1;
  let current = 0;
  while (have.has(day)) {
    current += 1;
    day -= 1;
  }
  return { current, best, days: days.length };
}

/** "Fox" (with its glyph), or "No spirit". */
function spiritName(id) {
  if (!id || !SPIRIT_DEFS[id]) return id ? id : 'No spirit';
  const def = spiritDef(id);
  return `${def.glyph} ${def.name}`;
}

const percent = (n, d) => (d ? `${Math.round((n / d) * 100)}%` : '–');
const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** "Oct 14" for a run's end time (UTC, like the daily). */
function dateText(at) {
  return at ? dailyLabel(dailyDate(at)) : '';
}

/**
 * What the Stats & History screen shows: { empty, note, sections: [{ id,
 * title, rows: [{ label, value }] } | { id, title, items: [{ title, text }],
 * empty }] }. Every value is words, so nothing relies on color.
 */
export function statsView(meta, now = Date.now()) {
  const s = parseStats(meta.stats);
  const older = Math.max(0, count(meta.runs) - (s.won + s.lost));
  const streaks = dailyStreaks(meta.daily, now);
  const layouts = layoutsFound(meta);
  const sections = [];

  sections.push({
    id: 'totals',
    title: 'Totals',
    rows: [
      { label: 'Runs', value: String(s.runs) },
      { label: 'Won', value: `${s.won} (${percent(s.won, s.runs)})` },
      { label: 'Torn', value: String(s.lost) },
      { label: 'Given up', value: String(s.abandoned) },
      { label: 'Floors cleared', value: String(s.cleared) },
      { label: 'Layouts found', value: `${layouts.found} / ${layouts.total}` },
      { label: 'Fold kills', value: String(s.foldKills) },
      { label: 'Great Crane beaten', value: String(s.crane) },
      ...(s.mantis ? [{ label: 'Grand Mantis beaten', value: String(s.mantis) }] : []),
      ...(s.endless.runs ? [{ label: 'Endless runs', value: String(s.endless.runs) }] : []),
      { label: 'Paper scraps earned', value: String(count(meta.earned)) },
    ],
  });

  sections.push({
    id: 'best',
    title: 'Best run',
    rows: s.best
      ? [
        { label: 'Floors cleared', value: `${s.best.cleared} / ${s.best.lastFloor}` },
        { label: 'Result', value: dailyResultText(s.best) },
        { label: 'Spirit', value: spiritName(s.best.spirit) },
        ...(s.best.at ? [{ label: 'Date', value: dateText(s.best.at) }] : []),
      ]
      : [],
    empty: 'No runs yet.',
  });

  // Long Fold (3.0.0): the furthest act reached.
  sections.push({
    id: 'long',
    title: 'Long Fold',
    rows: s.long.runs
      ? [
        { label: 'Runs', value: String(s.long.runs) },
        { label: 'Won', value: String(s.long.won) },
        { label: 'Best act reached', value: s.long.won ? `All ${ACT_COUNT} acts (won)` : actReachedText(s.long.best) },
      ]
      : [],
    empty: longFoldOpen(meta) ? 'No Long Fold runs yet.' : 'Beat the Great Crane to open Long Fold.',
  });

  const deep = s.endless.deepest;
  sections.push({
    id: 'endless',
    title: 'Endless',
    rows: deep
      ? [
        { label: 'Deepest', value: loopLabel(deep.loop, deep.floor) },
        { label: 'Spirit', value: spiritName(deep.spirit) },
        { label: 'Twists held', value: String(deep.twists) },
        ...(deep.at ? [{ label: 'Date', value: dateText(deep.at) }] : []),
      ]
      : [],
    empty: 'Beat the Great Crane, then Keep folding.',
  });

  const spiritIds = [...Object.keys(SPIRIT_DEFS), NO_SPIRIT, ...Object.keys(s.spirits)]
    .filter((id, i, all) => all.indexOf(id) === i && s.spirits[id] && s.spirits[id].runs);
  sections.push({
    id: 'spirits',
    title: 'By spirit',
    rows: spiritIds.map((id) => {
      const sp = s.spirits[id];
      return {
        label: spiritName(id === NO_SPIRIT ? null : id),
        value: `${plural(sp.runs, 'run')} · ${sp.won} won · best ${sp.best} ${sp.best === 1 ? 'floor' : 'floors'}${
          sp.deepest ? ` · endless ${loopLabel(sp.deepest.loop, sp.deepest.floor).toLowerCase()}` : ''}`,
      };
    }),
    empty: 'No runs yet.',
  });

  sections.push({
    id: 'recent',
    title: 'Recent runs',
    items: s.recent.map((r) => ({
      title: `${r.daily ? `Daily · ${dailyLabel(r.daily)}${r.practice ? ' (practice)' : ''}` : dateText(r.at)}${r.act ? ' · Long Fold' : ''} · ${spiritName(r.spirit)}`,
      text: r.outcome === 'endless'
        ? `${dailyResultText(r)} · ${plural(r.cleared, 'floor')} since the win · ${plural(r.scraps, 'scrap')}`
        : `${dailyResultText(r)} · ${r.cleared} / ${r.lastFloor} floors · ${r.practice ? 'no scraps' : plural(r.scraps, 'scrap')}`,
    })),
    empty: 'No runs yet.',
  });

  const days = Object.keys(meta.daily || {}).sort().reverse();
  sections.push({
    id: 'daily',
    title: 'Daily history',
    rows: days.length
      ? [
        { label: 'Days played', value: String(streaks.days) },
        { label: 'Current streak', value: plural(streaks.current, 'day') },
        { label: 'Best streak', value: plural(streaks.best, 'day') },
      ]
      : [],
    items: days.map((date) => {
      const rec = meta.daily[date];
      const done = rec.outcome !== 'playing';
      return {
        title: `${dailyLabel(date)} ${date.slice(0, 4)} · ${spiritName(rec.spirit)}`,
        text: `${dailyResultText(rec)} · ${rec.cleared} / ${rec.lastFloor} floors${done ? ` · ${plural(rec.scraps, 'scrap')}` : ''}`,
      };
    }),
    empty: 'No daily seeds played yet.',
  });

  // Puzzle of the Day streak (P1): only once a day has counted.
  const potd = potdStreak(meta, dailyDate(now));
  if (potd.days) {
    sections.push({
      id: 'potd',
      title: 'Puzzle of the Day',
      rows: [
        { label: 'Days cleared on the day', value: String(potd.days) },
        { label: 'Current streak', value: plural(potd.current, 'day') },
        { label: 'Best streak', value: plural(potd.best, 'day') },
      ],
    });
  }

  return {
    empty: !s.runs && !days.length,
    note: older ? `${plural(older, 'earlier run')} from before stats were kept ${older === 1 ? 'isn\'t' : 'aren\'t'} counted here.` : null,
    sections,
  };
}

/** A short summary of the meta for telemetry (session.start, progress.reset). */
export function metaSummary(meta, now = Date.now()) {
  const s = parseStats(meta.stats);
  const streaks = dailyStreaks(meta.daily, now);
  return {
    scraps: count(meta.scraps),
    earned: count(meta.earned),
    runs: s.runs,
    won: s.won,
    unlocks: Object.fromEntries(Object.entries(meta.unlocks || {}).map(([k, ids]) => [k, Array.isArray(ids) ? ids.length : 0])),
    dailyDays: streaks.days,
    dailyStreak: streaks.current,
  };
}
