// Screen definitions. Each is registered with the router in main.js.
// The floor screen lives in ui/floorScreen.js.

import { bookCount } from '../core/book.js';
import { el, svgIcon } from './dom.js';
import { SETTINGS_GROUPS, rowChoices, cycleOption, optionName, defaultsFor } from './settings.js';
import { APP_VERSION, PROJECTS_URL } from '../config.js';
import { newSince } from '../core/changelog.js';
import {
  atGate, beginLoop, canEndHere, canKeepFolding, endHere, loopTwists, FIRST_LOOP,
} from '../core/endless.js';
import { twistsOf, twistDef, TWIST_SCRAPS } from '../core/twists.js';
import {
  atActGate, beginAct, actDef, actPlan, isLongRun, ACT_COUNT, ACT_FLOORS, ACT_HEAL, ACT_LENGTH,
} from '../core/acts.js';
import { materialDef } from '../core/materials.js';
import { CREATURE_DEFS } from '../core/creatures.js';
import { SCRAP_RATES, runScraps } from '../core/scraps.js';
import { takeOffer, runTag, REST_HEAL, CLEAN_HEAL } from '../core/run.js';
import { saveSummary } from '../core/save.js';
import { shareGame, shareUrl, challengeUrl, copyText, codeField } from './share.js';
import {
  clampGrade, gradeOf, gradeOpen, canGrade,
} from '../core/grades.js';
import { gradePicker, gradeLines, gradeKeyStep } from './gradePicker.js';
import { encodeSaveCode, decodeSaveCode, isCodeSeed } from '../core/saveCode.js';
import { relicDef, RARITY_NAMES, GROUP_NAMES } from '../core/relics.js';
import { affordable, unlockCost } from '../core/unlocks.js';
import { runSummary } from '../core/summary.js';
import { dailyTitle, dailyName, isPractice } from '../core/daily.js';
import { parseStats, actReachedText, longFoldOpen } from '../core/stats.js';
import { SPIRIT_DEFS, spiritDef } from '../core/spirits.js';
import { VERBS, VERB_IDS, isVerbId } from '../core/verbs.js';
import { HINTS } from '../core/hints.js';
import { saveSeenHints, loadSeenHints } from './hintStore.js';
import { puzzlesNote, potdNote, playPotd, todaysPuzzle } from './puzzles.js';
import { tutorialNote, playLesson, shouldOffer } from './lessons.js';
import { lessonFor } from '../core/lessons.js';
import { loadLessons, saveLessons } from './lessonStore.js';

/**
 * Title menu rows (OPEN-QUESTIONS "Menu redesign"): { id, label, show(c),
 * note(c), go(ctx, c) }, where c is { save, scraps, ready, daily,
 * long, confirmNewRun(start?) } (ready: shop items the player can buy now;
 * long: Long Fold is open, core/stats.js longFoldOpen;
 * daily: core/daily.js dailyTitle; fresh: core/changelog.js entries the
 * player hasn't seen, newest first). The first row shown is the primary
 * button. Later phases add rows here (Stats & History).
 */
export const TITLE_ROWS = [
  {
    id: 'continue',
    label: 'Continue Run',
    show: (c) => !!c.save,
    note: (c) => saveText(c.save),
    go: (ctx) => ctx.continueRun(),
  },
  // With a saved run, New Run asks before it replaces it. It is a Short
  // Run; once Long Fold is open the note says so, to tell them apart.
  {
    id: 'new-run',
    label: 'New Run',
    note: (c) => (c.long ? 'Short Run: 9 floors and the Great Crane' : null),
    go: (ctx, c) => (c.save ? c.confirmNewRun() : startNewRun(ctx)),
  },
  // Long Fold (3.0.0, core/acts.js): three acts, open after the first
  // Great Crane win (OPEN-QUESTIONS "Long Fold (3.0.0)").
  {
    id: 'long-fold',
    label: 'Long Fold',
    show: (c) => c.long,
    note: (c) => {
      const { long } = c.stats;
      if (long.won) return `Three acts: paper, foil, card · won ${long.won === 1 ? 'once' : `${long.won} times`}`;
      if (long.runs) return `Three acts: paper, foil, card · best: ${actReachedText(long.best).toLowerCase()}`;
      return 'Three acts: paper, foil, card. 21 floors, two bosses';
    },
    go: (ctx, c) => {
      const start = () => startNewRun(ctx, { long: true });
      if (c.save) c.confirmNewRun(start);
      else start();
    },
  },
  // Today's daily seed (Phase 7d): continues it when the saved run is
  // today's scored daily; otherwise a new daily run (scored or practice),
  // asking first over a saved run.
  {
    id: 'daily',
    label: 'Daily Seed',
    note: (c) => c.daily.note,
    go: (ctx, c) => {
      if (c.daily.resume) {
        ctx.continueRun();
        return;
      }
      const start = () => ctx.router.go('spirit', { daily: c.daily.date });
      if (c.save) c.confirmNewRun(start);
      else start();
    },
  },
  // Puzzle of the Day (2.0, L5): beside the daily run; the note is its
  // date, spirit and stars so far.
  { id: 'potd', label: 'Puzzle of the Day', show: () => !!todaysPuzzle(), note: (c) => potdNote(c.meta), go: (ctx) => playPotd(ctx) },
  // The Tutorial (D4, ui/lessons.js): short lessons that show each idea
  // being done, then let you try it. The note counts the lessons done.
  { id: 'tutorial', label: 'Tutorial', note: () => tutorialNote(), go: (ctx) => ctx.router.go('lessons') },
  {
    id: 'unlocks',
    label: 'Unlocks',
    note: (c) => `${scrapsText(c.scraps)}${c.ready ? ` · ${c.ready} ready to unlock` : ''}`,
    go: (ctx) => ctx.router.go('unlocks', { from: 'title' }),
  },
  // Stats & History (Phase 7e): the note is the runs and wins so far.
  {
    id: 'stats',
    label: 'Stats & History',
    note: (c) => (c.stats.runs ? `${c.stats.runs} ${c.stats.runs === 1 ? 'run' : 'runs'} · ${c.stats.won} won` : null),
    go: (ctx) => ctx.router.go('stats'),
  },
  // What's new (8f): only while there is an update the player hasn't seen.
  {
    id: 'whats-new',
    label: 'What\'s New',
    show: (c) => c.fresh.length > 0,
    note: (c) => `Version ${c.fresh[0].version}: ${c.fresh[0].title}`,
    go: (ctx) => ctx.router.go('whatsnew'),
  },
  // Puzzles (2.0, L4): the hand-made campaign, with stars (ui/puzzles.js).
  { id: 'puzzles', label: 'Puzzles', note: (c) => puzzlesNote(c.meta), go: (ctx) => ctx.router.go('puzzles') },
  // Level editor (2.0, L2): make a puzzle on the game's own board.
  { id: 'editor', label: 'Level editor', go: (ctx) => ctx.router.go('editor') },
  { id: 'howto', label: 'How to Play', go: (ctx) => ctx.router.go('howto') },
  // The Fold Book (D6, FB1, ui/book.js): everything met, a page each.
  { id: 'book', label: 'Fold Book', note: (c) => bookNote(c.meta), go: (ctx) => ctx.router.go('book') },
  { id: 'settings', label: 'Settings', go: (ctx) => ctx.router.go('settings', { from: 'title' }) },
];

/** The Fold Book row's note: "9 of 23 met" (nothing before any). */
function bookNote(meta) {
  const { met, total } = bookCount(meta);
  return met ? `${met} of ${total} met` : null;
}

// Corner icons (24x24 line art). Back: an arrow out of a door frame.
// Share: a box with an arrow leaving it.
const ICON_BACK = ['M10 5H5v14h5', 'M20 12H9', 'M13 8l-4 4 4 4'];
const ICON_SHARE = ['M8 10H6v10h12V10h-2', 'M12 15V3', 'M8 7l4-4 4 4'];

export const titleScreen = {
  mount(root, ctx) {
    ctx.renderer.setScene(null);
    const save = ctx.savedRun();
    const c = {
      save,
      meta: ctx.meta,
      scraps: ctx.meta.scraps,
      ready: affordable(ctx.meta, ctx.unlockOpts).length,
      daily: dailyTitle(ctx.meta, save, Date.now()),
      stats: parseStats(ctx.meta.stats),
      long: ctx.unlockOpts.all || longFoldOpen(ctx.meta),
      fresh: newSince(ctx.seenVersion),
      confirmNewRun: (start = () => startNewRun(ctx)) => confirmNewRun(start),
    };
    const rows = TITLE_ROWS.filter((r) => !r.show || r.show(c));
    // A challenge link (playtest P6) puts its card first, as the primary button.
    const challenge = ctx.challenge ? challengeCard() : null;
    // A new player's first visit (D4, TU3): the tutorial offer, once.
    const lessonStore = loadLessons();
    const offer = !challenge && shouldOffer(ctx.meta, save, lessonStore, { link: !!ctx.entryLink, hintsSeen: loadSeenHints().size })
      ? offerCard() : null;
    const card = challenge || offer;
    const buttons = el('div', { class: 'menu-buttons' },
      card,
      rows.flatMap((r, i) => {
        const note = r.note && r.note(c);
        return [
          el('button', {
            class: `btn ${i === 0 && !card ? 'btn-primary' : 'btn-secondary'}`,
            type: 'button',
            'data-row': r.id,
            'aria-label': note ? `${r.label}. ${note}` : null,
            onclick: () => r.go(ctx, c),
          }, r.label),
          note ? el('p', { class: 'save-summary', text: note }) : null,
        ];
      }),
    );
    const menu = el('div', { class: 'menu title-menu' },
      el('div', { class: 'title-corners' },
        el('a', {
          class: 'btn icon-btn', href: PROJECTS_URL, 'aria-label': 'Back to Projects', title: 'Back to Projects',
        }, svgIcon(ICON_BACK)),
        shareGameButton(ctx),
      ),
      el('h1', { class: 'title', text: 'Foldwork' }),
      el('p', { class: 'subtitle', text: 'Fold the paper dungeon.' }),
      buttons,
    );
    root.append(menu);

    /** Ask before a new run (`start`) replaces the saved one. */
    function confirmNewRun(start) {
      const keep = el('button', { class: 'btn btn-primary', type: 'button' }, 'Keep my run');
      const panel = el('div', { class: 'menu-buttons', role: 'alertdialog', 'aria-labelledby': 'confirm-new-run' },
        el('p', { class: 'save-summary', id: 'confirm-new-run', text: `Start a new run? Your run on floor ${save.run.floor} will be lost.` }),
        el('button', { class: 'btn btn-secondary', type: 'button', onclick: start }, 'Start new run'),
        keep);
      keep.addEventListener('click', () => {
        panel.replaceWith(buttons);
        buttons.querySelector('.btn')?.focus({ preventScroll: true });
      });
      buttons.replaceWith(panel);
      keep.focus({ preventScroll: true });
    }

    /**
     * The first-launch offer: Start opens lesson 1; Not now drops the card.
     * Either answer is saved (`offered`), so it never shows again; the
     * Tutorial row stays.
     */
    function offerCard() {
      const answer = (taken) => {
        saveLessons({ done: lessonStore.done, offered: true });
        ctx.telemetry.track('lesson.offer', { taken });
      };
      const card = el('section', { class: 'challenge-card offer-card', 'aria-labelledby': 'offer-title' },
        el('h2', { class: 'challenge-title', id: 'offer-title', text: 'New to Foldwork?' }),
        el('p', { class: 'save-summary', text: 'A short tutorial shows you how to fold.' }),
        el('button', {
          class: 'btn btn-primary', type: 'button', 'data-row': 'offer',
          onclick: () => {
            answer(true);
            playLesson(ctx, 'walk', 'offer');
          },
        }, 'Start the tutorial'),
        el('button', {
          class: 'btn btn-secondary', type: 'button',
          onclick: () => {
            answer(false);
            card.remove();
            buttons.querySelector('.btn')?.classList.replace('btn-secondary', 'btn-primary');
            buttons.querySelector('.btn')?.focus({ preventScroll: true });
          },
        }, 'Not now'));
      return card;
    }

    /**
     * A friend's challenge: their seed, so the same floors and relic
     * offers; the spirit is the player's pick. Not now drops it.
     */
    function challengeCard() {
      const seed = ctx.challenge;
      // A graded challenge (D7) starts at its grade, open or not.
      const accept = () => ctx.router.go('spirit', { challenge: seed, ...(ctx.challengeGrade ? { grade: ctx.challengeGrade } : {}) });
      const card = el('section', { class: 'challenge-card', 'aria-labelledby': 'challenge-title' },
        el('h2', { class: 'challenge-title', id: 'challenge-title', text: 'You\'ve been challenged' }),
        el('p', { class: 'save-summary', text: 'A friend sent you their run: the same floors and relic offers. Pick any spirit.' }),
        el('button', {
          class: 'btn btn-primary', type: 'button', 'data-row': 'challenge', onclick: () => (save ? confirmNewRun(accept) : accept()),
        }, 'Accept challenge'),
        el('button', {
          class: 'btn btn-secondary', type: 'button',
          onclick: () => {
            ctx.clearChallenge();
            card.remove();
            buttons.querySelector('.btn')?.classList.replace('btn-secondary', 'btn-primary');
            buttons.querySelector('.btn')?.focus({ preventScroll: true });
          },
        }, 'Not now'));
      return card;
    }
  },
};

/** "1 paper scrap", "40 paper scraps". */
export function scrapsText(n) {
  return `${n} paper scrap${n === 1 ? '' : 's'}`;
}

/** One line about a saved run, for the title screen. */
function saveText(save) {
  const sum = saveSummary(save);
  const parts = [sum.gate ? `Loop ${sum.loop}: about to begin`
    : sum.actGate ? `Act ${sum.act}: about to begin`
      : `${sum.loop > 1 ? `Loop ${sum.loop} · ` : ''}${sum.act ? `Act ${sum.act} · ` : ''}Floor ${sum.floor} of ${sum.lastFloor}`];
  if (sum.daily) parts.unshift(`${dailyName(sum.daily)}${sum.practice ? ' (practice)' : ''}`);
  if (sum.spirit) parts.push(spiritDef(sum.spirit).name);
  parts.push(`${sum.hp}/${sum.maxHp} HP`);
  if (sum.relics) parts.push(`${sum.relics} relic${sum.relics === 1 ? '' : 's'}`);
  if (sum.offer) parts.push('relic choice waiting');
  return parts.join(' · ');
}

/**
 * Share Foldwork (title corner icon): the system share sheet, else the
 * link is copied ("Link copied" by the icon). When neither works, the
 * link shows in a box by the icon to copy by hand.
 */
function shareGameButton(ctx) {
  const btn = el('button', {
    class: 'btn icon-btn', type: 'button', 'aria-label': 'Share Foldwork', title: 'Share Foldwork',
  }, svgIcon(ICON_SHARE));
  const toast = el('span', { class: 'share-toast', role: 'status', hidden: true });
  const wrap = el('span', { class: 'share-wrap' }, btn, toast);
  let reset = 0;
  btn.addEventListener('click', async () => {
    const url = shareUrl();
    const result = await shareGame(url);
    ctx.telemetry.track('share', { result, what: 'game' });
    if (result === 'copied') {
      toast.replaceChildren('Link copied');
      toast.hidden = false;
      clearTimeout(reset);
      reset = setTimeout(() => {
        toast.hidden = true;
      }, 2000);
    } else if (result === 'manual' && !wrap.querySelector('.share-link')) {
      const field = el('input', {
        class: 'share-link', type: 'text', readonly: true, value: url, 'aria-label': 'Link to Foldwork',
      });
      field.addEventListener('focus', () => field.select());
      clearTimeout(reset);
      toast.replaceChildren(field);
      toast.hidden = false;
      field.focus();
    }
  });
  return wrap;
}

/**
 * How to Play's "Ways to play" (3.0.0): the run modes and where they
 * open, after the hint cards. { title, text } like HINTS.
 */
export const HOWTO_MODES = Object.freeze([
  { title: 'Short Run', text: 'New Run: 9 floors that get harder, then the Great Crane. Pick a relic (or rest) after each floor. About 15 minutes.' },
  { title: 'Daily Seed', text: 'Everyone gets the same floors and relic offers today, with every spirit and relic open. Your first daily run of the day is the one that counts.' },
  { title: 'Keep folding', text: 'After you beat the Great Crane in a Short Run, the run can go on as endless loops of harder floors, each loop adding a twist.' },
  // D7b: one line under Keep folding (docs/08-roadmap.md "Grades (D7)").
  { title: 'Grades', text: 'After a Crane win, start Short Runs at a grade: each grade adds a burden and pays more scraps.' },
  { title: 'Long Fold', text: `Opens after your first Great Crane win. Three acts of ${ACT_FLOORS} floors and a boss: paper, then foil (folds can't be lifted back), then card (only the scored lines fold), ending at the Grand Mantis. Between acts: +${ACT_HEAL} HP and a relic. About 40 minutes, saved as you go.` },
  { title: 'Puzzles', text: 'Hand-made boards with stars for fewer folds and turns, a Puzzle of the Day, and a Level editor to make and share your own.' },
]);

/**
 * How to Play (docs/04): every tutorial hint, re-viewable any time. A
 * screen from the title, a sheet over the board from the pause menu.
 * `showMe(lessonId)` (D4, TU3) puts a Show me button by each hint a
 * lesson shows being done (core/lessons.js lessonFor); without it, none.
 */
export function howToPanel(onBack, { showMe = null } = {}) {
  const item = (h) => el('li', {}, el('strong', { text: h.title }), h.text);
  const hint = ([id, h]) => {
    const teach = showMe ? lessonFor(id) : null;
    if (!teach) return item(h);
    return el('li', { class: 'howto-teach' },
      el('span', {}, el('strong', { text: h.title }), h.text),
      el('button', {
        class: 'btn howto-show', type: 'button', 'aria-label': `Show me ${h.title}: the ${teach.title} lesson`, onclick: () => showMe(teach.id),
      }, 'Show me'));
  };
  return el('div', { class: 'menu howto' },
    el('h2', { class: 'outcome-title', text: 'How to Play' }),
    el('p', { class: 'subtitle', text: 'Reach the stairs on each floor. Folds cost charges; moves are free. To see it done, try the Tutorial, or Show me by a tip.' }),
    el('ul', { class: 'howto-list' }, Object.entries(HINTS).map(hint)),
    el('h3', { class: 'settings-heading', text: 'Ways to play' }),
    el('ul', { class: 'howto-list', 'aria-label': 'Ways to play' }, HOWTO_MODES.map(item)),
    el('div', { class: 'menu-buttons' },
      el('button', { class: 'btn btn-primary', type: 'button', onclick: onBack }, 'Back'),
    ),
  );
}

export const howToScreen = {
  mount(root, ctx) {
    ctx.renderer.setScene(null);
    root.append(howToPanel(() => ctx.router.go('title'), { showMe: (id) => playLesson(ctx, id, 'howto', { to: 'howto' }) }));
    root.querySelector('.btn-primary')?.focus({ preventScroll: true });
    return escapeTo(() => ctx.router.go('title'));
  },
};

/** Esc runs `back` (screens with a Back button). Returns the cleanup. */
function escapeTo(back) {
  const onKey = (e) => {
    if (e.key !== 'Escape' || e.defaultPrevented) return;
    e.preventDefault();
    back();
  };
  window.addEventListener('keydown', onKey);
  return () => window.removeEventListener('keydown', onKey);
}

/** About (Settings): who made it. */
const CREDITS = 'Made by Cody Joshua Clements, built with Claude. Every picture is drawn in code, so there are no image files.';

/**
 * Settings (OPEN-QUESTIONS "Menu redesign"), built from SETTINGS_GROUPS
 * (ui/settings.js). Choices apply at once. A screen from the title, a
 * sheet over the board from the pause menu; Back returns there.
 */
export function settingsPanel(ctx, onBack, {
  saveCode, whatsNew, feedback, privacy, resetProgress = null, said = '',
}) {
  const syncs = []; // each choice row's value refresh
  const status = el('p', { class: 'code-status', role: 'status', text: said });
  const restore = (groupId, text) => {
    ctx.updateSettings(defaultsFor(groupId));
    for (const sync of syncs) sync();
    status.textContent = text;
  };
  const actions = {
    saveCode: () => saveCode(),
    privacy: () => privacy(),
    // Only from the title's Settings; in a run the row isn't shown.
    ...(resetProgress ? { resetProgress: () => resetProgress() } : {}),
    // Restore defaults (8g): the rows show their new values; all of them
    // asks with a second tap first.
    restoreAudio(btn) {
      restore('audio', 'Audio settings restored.');
      btn.querySelector('.setting-label').textContent = 'Audio defaults restored';
    },
    restoreAll(btn) {
      if (btn.dataset.armed) {
        restore(null, 'Default settings restored.');
        delete btn.dataset.armed;
        btn.querySelector('.setting-label').textContent = 'Default settings restored';
        return;
      }
      btn.dataset.armed = '1';
      btn.querySelector('.setting-label').textContent = 'Tap again to restore every setting';
    },
    resetHints(btn) {
      saveSeenHints(new Set());
      btn.querySelector('.setting-label').textContent = 'Tutorial hints will show again';
      btn.disabled = true;
    },
  };
  const row = (r) => {
    const label = el('span', { class: 'setting-label', text: r.label });
    const noteText = typeof r.note === 'function' ? r.note(ctx) : r.note;
    const note = noteText ? el('span', { class: 'setting-note', text: noteText }) : null;
    if (r.action) {
      const btn = el('button', { class: 'btn setting-row', type: 'button', 'data-setting': r.id }, el('span', { class: 'setting-text' }, label, note));
      btn.addEventListener('click', () => actions[r.action](btn));
      return btn;
    }
    const list = rowChoices(r, ctx);
    const value = el('span', { class: 'setting-value' });
    const btn = el('button', { class: 'btn setting-row', type: 'button', 'data-setting': r.id },
      el('span', { class: 'setting-text' }, label, note), value);
    const syncValue = () => {
      const name = optionName(list, ctx.settings[r.key]);
      value.textContent = name;
      btn.setAttribute('aria-label', `${r.label}: ${name}`);
    };
    btn.addEventListener('click', () => {
      ctx.updateSettings({ [r.key]: cycleOption(list, ctx.settings[r.key]) });
      syncValue();
    });
    syncValue();
    syncs.push(syncValue);
    return btn;
  };
  const group = (id, title, children) => el('section', { class: 'settings-group', 'aria-labelledby': `settings-${id}` },
    el('h3', { class: 'settings-heading', id: `settings-${id}`, text: title }),
    children);
  const groups = SETTINGS_GROUPS.map((g) => {
    const rows = g.rows.filter((r) => (!r.show || r.show(ctx)) && (!r.action || actions[r.action]));
    return rows.length ? group(g.id, g.title, rows.map(row)) : null;
  });
  return el('div', { class: 'menu settings' },
    el('h2', { class: 'outcome-title', text: 'Settings' }),
    status,
    el('div', { class: 'settings-groups' },
      groups,
      group('about', 'About', [
        // Send Feedback / Report a Bug (9j): always offered, play data or not.
        el('button', {
          class: 'btn setting-row', type: 'button', 'data-setting': 'feedback', onclick: feedback,
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: 'Send feedback' }),
          el('span', { class: 'setting-note', text: 'Report a bug or share an idea.' }))),
        // Tap the version for What's new (8f).
        el('button', {
          class: 'btn setting-row', type: 'button', 'data-setting': 'whats-new', onclick: whatsNew,
        }, el('span', { class: 'setting-text' },
          el('span', { class: 'setting-label', text: `Foldwork version ${APP_VERSION}` }),
          el('span', { class: 'setting-note', text: 'What\'s new: every update so far.' }))),
        el('p', { class: 'settings-about', text: CREDITS }),
      ]),
    ),
    el('div', { class: 'menu-buttons' },
      el('button', { class: 'btn btn-primary', type: 'button', onclick: onBack }, 'Back')),
  );
}

export const settingsScreen = {
  mount(root, ctx, params) {
    ctx.renderer.setScene(null);
    const back = () => ctx.router.go(params.from || 'title');
    const saveCode = () => ctx.router.go('savecode', { from: params.from });
    let onEscape = back;
    const panel = settingsPanel(ctx, back, {
      saveCode,
      whatsNew: () => ctx.router.go('whatsnew', { from: 'settings', settingsFrom: params.from }),
      feedback: () => ctx.router.go('feedback', { settingsFrom: params.from }),
      privacy: () => ctx.router.go('privacy', { from: 'settings', settingsFrom: params.from }),
      resetProgress: params.from === 'title' ? confirmReset : null,
      said: params.said || '',
    });
    root.append(panel);
    const focusRow = params.said ? '[data-setting="reset-progress"]' : '.setting-row';
    (root.querySelector(focusRow) || root.querySelector('.setting-row'))?.focus({ preventScroll: true });
    return escapeTo(() => onEscape());

    /** Reset progress asks first, saying what goes (it can't be undone). */
    function confirmReset() {
      const keep = el('button', { class: 'btn btn-primary', type: 'button' }, 'Keep my progress');
      const ask = el('div', { class: 'menu settings', role: 'alertdialog', 'aria-labelledby': 'confirm-reset' },
        el('h2', { class: 'outcome-title', text: 'Reset progress?' }),
        el('p', { class: 'subtitle', id: 'confirm-reset', text: resetText(ctx) }),
        el('div', { class: 'menu-buttons' },
          el('button', {
            class: 'btn btn-secondary', type: 'button',
            onclick: () => {
              const done = ctx.resetProgress();
              ctx.router.go('settings', { from: params.from, said: done ? 'Progress reset. A fresh start.' : 'Dev session: nothing was reset.' });
            },
          }, 'Erase progress'),
          keep));
      const close = () => {
        ask.replaceWith(panel);
        onEscape = back;
        panel.querySelector('[data-setting="reset-progress"]')?.focus({ preventScroll: true });
      };
      keep.addEventListener('click', close);
      panel.replaceWith(ask);
      onEscape = close;
      keep.focus({ preventScroll: true });
    }
  },
};

/** What Reset progress erases, for its confirm. */
function resetText(ctx) {
  const bought = Object.values(ctx.meta.unlocks || {}).reduce((n, ids) => n + (Array.isArray(ids) ? ids.length : 0), 0);
  const save = ctx.savedRun();
  const parts = [
    scrapsText(ctx.meta.scraps),
    `${bought} ${bought === 1 ? 'unlock' : 'unlocks'}`,
    'your stats',
    'your daily history',
    ...(save ? [`your run on floor ${save.run.floor}`] : []),
  ];
  const list = `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;
  return `This erases ${list}. Settings and tutorial hints stay. It can't be undone.`;
}

/** What a refused save code was, for the player (core/saveCode.js reasons). */
const CODE_ERRORS = {
  empty: 'Type or paste a save code first.',
  format: 'That isn\'t a save code. Codes look like FW-2ABC-DEFG-…',
  check: 'That code has a typo. Check each character and try again.',
  version: 'That code is from a newer version of Foldwork (or has a typo). Reload the page to update, then try again.',
  data: 'This version of Foldwork can\'t play that run.',
};

/**
 * Save code (Settings > Data, playtest P6): the saved run's code to copy,
 * and, from the title's Settings (`canLoad`), a box to load a code from
 * another device. In a run, Settings is a sheet over the board, so loading
 * waits for the title screen. Loading over a saved run asks first.
 */
export function saveCodePanel(ctx, { onBack, canLoad }) {
  const save = ctx.savedRun();
  const code = save && encodeSaveCode(save.run);
  const status = el('p', { class: 'code-status', role: 'status' });
  const yours = code
    ? [
      el('p', { class: 'subtitle', text: 'Enter this code on another device (Settings › Data › Save code) to carry on there. Moves on the current floor aren\'t in it: that floor starts over.' }),
      codeField(code, 'Your save code'),
      el('button', {
        class: 'btn btn-secondary', type: 'button',
        onclick: async () => {
          status.textContent = await copyText(code) ? 'Code copied.' : 'Select the code above and copy it.';
        },
      }, 'Copy code'),
      status,
    ]
    : [el('p', { class: 'subtitle', text: 'No run in progress. Start a run to get its code.' })];

  const input = el('input', {
    class: 'share-link code-field', type: 'text', id: 'load-code', autocomplete: 'off', autocapitalize: 'characters',
    spellcheck: 'false', enterkeyhint: 'go', placeholder: 'FW-…',
  });
  const error = el('p', { class: 'code-error', role: 'alert' });
  const loadBtn = el('button', { class: 'btn btn-primary', type: 'button', onclick: tryLoad }, 'Load run');
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      tryLoad();
    }
  });
  const loadArea = el('div', { class: 'menu-buttons code-block' },
    el('label', { class: 'settings-heading', for: 'load-code', text: 'Load a code' }),
    input, error, loadBtn);

  const panel = el('div', { class: 'menu settings save-code' },
    el('h2', { class: 'outcome-title', text: 'Save code' }),
    el('div', { class: 'menu-buttons code-block' }, yours),
    canLoad
      ? loadArea
      : el('p', { class: 'settings-about code-block', text: 'To load a code from another device, open Settings from the title screen.' }),
    el('div', { class: 'menu-buttons' },
      el('button', { class: 'btn btn-primary', type: 'button', onclick: onBack }, 'Back')),
  );
  return panel;

  function tryLoad() {
    // A code's run offers this device's own unlocks, unless it is a
    // challenge run (every relic).
    const result = decodeSaveCode(input.value, { pool: ctx.relicPool() });
    if (!result.ok) {
      error.textContent = CODE_ERRORS[result.reason] || CODE_ERRORS.format;
      ctx.telemetry.track('run.load', { ok: false, reason: result.reason });
      input.focus();
      return;
    }
    error.textContent = '';
    if (!save) {
      ctx.loadRun(result.run);
      return;
    }
    const keep = el('button', { class: 'btn btn-primary', type: 'button' }, 'Keep my run');
    const ask = el('div', { class: 'menu-buttons code-block', role: 'alertdialog', 'aria-labelledby': 'confirm-load' },
      el('p', { class: 'save-summary', id: 'confirm-load', text: `Load this run? Your run on floor ${save.run.floor} on this device will be replaced.` }),
      el('button', { class: 'btn btn-secondary', type: 'button', onclick: () => ctx.loadRun(result.run) }, 'Load run'),
      keep);
    keep.addEventListener('click', () => {
      ask.replaceWith(loadArea);
      input.focus();
    });
    loadArea.replaceWith(ask);
    keep.focus({ preventScroll: true });
  }
}

export const saveCodeScreen = {
  mount(root, ctx, params) {
    ctx.renderer.setScene(null);
    const back = () => ctx.router.go('settings', { from: params.from });
    root.append(saveCodePanel(ctx, { onBack: back, canLoad: true }));
    root.querySelector('.save-code button')?.focus({ preventScroll: true });
    return escapeTo(back);
  },
};

/**
 * Challenge a friend (pause menu, playtest P6): a link that starts a run
 * on this run's seed (same floors and relic offers; they pick a spirit).
 * Share link opens the share sheet, else copies it; the link also shows
 * in a box to copy by hand.
 */
export function challengePanel(ctx, seed, onBack, grade = 0) {
  const url = challengeUrl(seed, undefined, grade);
  const status = el('p', { class: 'code-status', role: 'status' });
  const SAID = { shared: 'Challenge sent.', copied: 'Link copied.', manual: 'Select the link above and copy it.' };
  return el('div', { class: 'menu settings challenge' },
    el('h2', { class: 'outcome-title', text: 'Challenge a friend' }),
    el('div', { class: 'menu-buttons code-block' },
      el('p', { class: 'subtitle', text: 'Send this link: your friend plays your run\'s floors and relic offers, with a spirit of their choice.' }),
      codeField(url, 'Challenge link'),
      el('button', {
        class: 'btn btn-primary', type: 'button',
        onclick: async () => {
          const result = await shareGame(url, navigator, 'Foldwork challenge');
          ctx.telemetry.track('share', { result, what: 'challenge' });
          status.textContent = SAID[result] || '';
        },
      }, 'Share link'),
      status,
      el('button', { class: 'btn btn-secondary', type: 'button', onclick: onBack }, 'Back'),
    ),
  );
}

/**
 * New Run: pick a spirit. The spirit select screen ends any run still in
 * progress (or saved) and starts the new one on its first floor, so Back
 * from it keeps the old run.
 */
function startNewRun(ctx, params = {}) {
  ctx.router.go('spirit', params);
}

/**
 * Spirit select (docs/04 screen 2): one card per spirit with its HP and
 * perk. Picking one starts the run as that spirit on floor 1. Number keys
 * pick too. A spirit not unlocked yet (core/unlocks.js) shows its cost;
 * picking it opens the unlocks shop, whose Back returns here.
 */
export const spiritScreen = {
  mount(root, ctx, params) {
    ctx.renderer.setScene(null);
    const spirits = Object.values(SPIRIT_DEFS);
    // Back returns to the run summary when it sent us here.
    const fromSummary = (params.retry || params.from === 'summary') && ctx.lastRun;
    const back = () => ctx.router.go(fromSummary ? 'summary' : 'title');
    // Accepting a challenge (title screen) brings its seed; so does Retry
    // this seed (run summary). A daily run (title, or a retry of one)
    // brings its date, which is its seed.
    const daily = params.daily || null;
    const seed = params.challenge || params.retry || null;
    // Long Fold (title row, or New run / Retry on its summary; 3.0.0).
    const long = !!params.long && !daily && !params.challenge;
    // Challenge runs offer every relic, so everyone on the seed draws from
    // the same pool; a retry keeps the pool kind of the run it retries.
    const openPool = !!params.challenge
      || (!!params.retry && !!ctx.lastRun && !Array.isArray(ctx.lastRun.pool));
    // Daily runs offer every spirit too (and every relic: createRun).
    const locked = (id) => !daily && !ctx.owns('spirit', id);
    const practice = daily && isPractice(ctx.meta, daily);
    // The fold verb (D5): owned ones (every one on a daily run), last
    // pick first; the row shows only when there is one to pick.
    const verbs = VERB_IDS.filter((v) => daily || ctx.owns('verb', v));
    let verb = verbs.includes(ctx.meta.verb) ? ctx.meta.verb : null;
    if (params.verb !== undefined) verb = isVerbId(params.verb) && verbs.includes(params.verb) ? params.verb : null;
    // The grade (D7b, core/grades.js): Short Runs only, once grade 1 is
    // open. A challenge brings its own grade (no picker); a retry starts
    // the picker at the retried run's grade, and one above the open grade
    // (a retried challenge) stays fixed too.
    const open = gradeOpen(ctx.meta);
    const asked = params.grade !== undefined ? clampGrade(params.grade) : null;
    const fixedGrade = !canGrade({ daily, long }) ? 0
      : params.challenge || (asked !== null && asked > open) ? (asked || 0) : null;
    const picker = fixedGrade === null && open > 0
      ? gradePicker({ grade: asked ?? ctx.meta.grade?.last ?? 0, open })
      : null;
    const gradeNow = () => (picker ? picker.grade() : fixedGrade || 0);
    const choose = (id, index) => {
      if (locked(id)) {
        // The unlocks shop's Back returns here with the grade picked so far.
        ctx.router.go('unlocks', { from: 'spirit', back: { ...params, ...(picker ? { grade: picker.grade() } : {}) }, focus: `spirit:${id}` });
        return;
      }
      ctx.abandonRun(); // the title screen already asked
      ctx.setVerb(verb);
      if (picker) ctx.setGrade(picker.grade());
      ctx.startRun({
        spirit: id, seed, retry: !params.challenge && (!!params.retry || !!fromSummary), openPool, daily, long, verb, grade: gradeNow(),
      });
      if (seed) ctx.clearChallenge();
      ctx.telemetry.track('spirit.pick', { ...runTag(ctx.run), index, offered: spirits.map((d) => d.id), verb: verb || null });
      ctx.router.go('floor', { floor: ctx.run.floor });
    };
    const cards = spirits.map((def, i) => {
      const lock = locked(def.id) ? lockText('spirit', def.id) : null;
      return el('button', {
        class: `offer-card spirit-card${lock ? ' is-locked' : ''}`,
        type: 'button',
        'aria-label': `${i + 1}: ${def.name}. ${def.hp} HP. ${def.perk}${lock ? ` ${lock.label}` : ''}`,
        onclick: () => choose(def.id, i),
      },
      el('span', { class: 'offer-key', 'aria-hidden': 'true', text: String(i + 1) }),
      el('span', { class: 'offer-glyph', 'aria-hidden': 'true', text: def.glyph }),
      el('strong', { class: 'offer-name', text: def.name }),
      el('span', { class: 'offer-tags', text: lock ? `${def.hp} HP · ${lock.tag}` : `${def.hp} HP` }),
      el('span', { class: 'spirit-hearts', 'aria-hidden': 'true', text: '♥'.repeat(def.hp) }),
      el('span', { class: 'offer-text', text: def.perk }));
    });

    root.append(
      el('div', { class: 'menu offer' },
        el('h2', { class: 'outcome-title', text: 'Choose your spirit' }),
        el('p', { class: 'subtitle', text: 'It sets your HP and gives one perk for the whole run.' }),
        seedNote() ? el('p', { class: 'save-summary', text: seedNote() }) : null,
        verbRow(),
        picker ? picker.node : null,
        el('div', { class: 'offer-cards', role: 'group', 'aria-label': 'Spirits' }, cards),
        el('div', { class: 'menu-buttons' },
          el('button', { class: 'btn btn-secondary', type: 'button', onclick: back }, 'Back')),
      ),
    );
    cards[0]?.focus({ preventScroll: true });

    /**
     * The fold verb choice (D5): Plain, then each owned verb, as a group of
     * toggle buttons (aria-pressed and a check mark, never color alone).
     * Its perk line says what the pick does.
     */
    function verbRow() {
      if (!verbs.length) return null;
      const note = el('p', { class: 'verb-note', role: 'status' });
      const options = [null, ...verbs];
      const buttons = options.map((v) => el('button', {
        class: 'btn verb-option', type: 'button', 'data-verb': v || 'plain',
        onclick: () => {
          verb = v;
          sync();
        },
      }));
      const sync = () => {
        buttons.forEach((b, i) => {
          const v = options[i];
          const on = v === verb;
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
          b.classList.toggle('btn-primary', on);
          b.textContent = `${v ? `${VERBS[v].glyph} ${VERBS[v].name}` : 'Plain'}${on ? ' ✓' : ''}`;
        });
        note.textContent = verb ? VERBS[verb].perk : 'No fold verb: every fold is a plain fold.';
      };
      sync();
      return el('div', { class: 'verb-pick' },
        el('h3', { class: 'settings-heading', text: 'Fold verb' }),
        el('div', { class: 'verb-options', role: 'group', 'aria-label': 'Fold verb' }, buttons),
        note);
    }

    /** What the run about to start is, under the heading (or nothing for a new run). */
    function seedNote() {
      if (daily && practice) return `${dailyName(daily)}, practice: you've played today's scored run. Same floors and relic offers, no paper scraps.`;
      if (daily) return `${dailyName(daily)}: everyone gets these floors and relic offers today, with every spirit and relic open. Your first daily run of the day is the one that counts.`;
      const atGrade = fixedGrade ? ` At grade ${fixedGrade}: ${gradeLines(fixedGrade).map((l) => l.name).join(', ')}.` : '';
      if (params.challenge) return `Challenge run: your friend's floors and relic offers.${atGrade}`;
      if (seed) return `Same seed: the floors and relic offers of your last run${long ? ' (Long Fold)' : ''}.${atGrade}`;
      if (long) return `Long Fold: ${ACT_COUNT} acts of ${ACT_FLOORS} floors and a boss, on paper, then foil, then card. Between acts: +${ACT_HEAL} HP and a relic.`;
      return null;
    }

    const onKey = (e) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= spirits.length && !e.repeat) {
        e.preventDefault();
        choose(spirits[n - 1].id, n - 1);
      } else if (picker && gradeKeyStep(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        picker.step(gradeKeyStep(e.key));
      } else if (e.key === 'Escape') {
        back();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  },
};

/**
 * What a locked item's card says: { tag (short, on the card), label (for
 * screen readers) }. Locks always say so in words and with the lock mark,
 * never by dimming alone.
 */
function lockText(kind, id) {
  const cost = unlockCost(kind, id);
  if (cost == null) return { tag: '🔒 Locked', label: 'Locked.' };
  return { tag: `🔒 ${cost} scraps`, label: `Locked: unlock it for ${scrapsText(cost)} in Unlocks.` };
}


/**
 * Relic choice (docs/04 screen 4), between run floors: one card per relic
 * offered, plus a rest card on REST_FLOORS. Picking one takes it and starts
 * the next floor. Number keys pick too. Rarity and group are written out
 * (not shown by color alone).
 */
export const offerScreen = {
  mount(root, ctx, params) {
    ctx.renderer.setScene(null);
    const run = ctx.run;
    if (!run || !run.offer) {
      root.append(el('div', { class: 'menu' },
        el('p', { class: 'subtitle', text: 'No relic offer is waiting.' }),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: () => ctx.router.go('title') }, 'Menu')));
      return undefined;
    }
    const { offer } = run;
    ctx.telemetry.track('relic.offer', { ...runTag(run), cleared: offer.floor, offered: offer.relics.slice(), rest: offer.rest });

    const choose = (choice, index) => {
      const next = takeOffer(ctx.run, choice);
      if (next === ctx.run) return;
      ctx.telemetry.track('relic.pick', { ...runTag(next), cleared: offer.floor, pick: choice, index, offered: offer.relics.slice() });
      ctx.run = next;
      if (choice) ctx.audio.play('relic'); // a relic or rest card
      // Between acts (Long Fold, core/acts.js) the act screen comes next.
      if (atActGate(next)) {
        ctx.saveRun();
        ctx.router.go('act');
      } else ctx.router.go('floor', { ...params, floor: next.floor });
    };

    const choices = offer.relics.map((id) => {
      const def = relicDef(id);
      return {
        id,
        rarity: def.rarity,
        label: `${def.name}. ${RARITY_NAMES[def.rarity]} ${GROUP_NAMES[def.group]} relic. ${def.text}`,
        body: [
          el('span', { class: 'offer-glyph', 'aria-hidden': 'true', text: def.glyph }),
          el('strong', { class: 'offer-name', text: def.name }),
          el('span', { class: 'offer-tags', text: `${RARITY_NAMES[def.rarity]} · ${GROUP_NAMES[def.group]}` }),
          el('span', { class: 'offer-text', text: def.text }),
        ],
      };
    });
    if (offer.rest) {
      const full = run.hp >= run.maxHp;
      choices.push({
        id: 'rest',
        rarity: 'rest',
        label: `Rest. Heal ${REST_HEAL} HP.${full ? ' Your HP is full.' : ''}`,
        body: [
          el('span', { class: 'offer-glyph', 'aria-hidden': 'true', text: '☾' }),
          el('strong', { class: 'offer-name', text: 'Rest' }),
          el('span', { class: 'offer-tags', text: 'Instead of a relic' }),
          el('span', { class: 'offer-text', text: full ? `Heal ${REST_HEAL} HP (your HP is full).` : `Heal ${REST_HEAL} HP.` }),
        ],
      });
    }
    const cards = choices.map((c, i) => el('button', {
      // choose() plays the relic sound (keys pick too), not the tap.
      class: `offer-card rarity-${c.rarity}`, type: 'button', 'data-sfx': 'none', 'aria-label': `${i + 1}: ${c.label}`, onclick: () => choose(c.id, i),
    }, el('span', { class: 'offer-key', 'aria-hidden': 'true', text: String(i + 1) }), ...c.body));

    const empty = !choices.length;
    // Between acts (Long Fold): the act's boss is down, +ACT_HEAL HP.
    const between = atActGate(run);
    const onward = between ? `into act ${run.act.act}` : `to floor ${run.floor}`;
    root.append(
      el('div', { class: 'menu offer' },
        el('h2', { class: 'outcome-title', text: between ? `Act ${run.act.act - 1} cleared` : `Floor ${offer.floor} cleared` }),
        run.clean ? el('p', { class: 'subtitle', text: cleanText() }) : null,
        between ? el('p', { class: 'subtitle', text: `The boss is down. You catch your breath: +${ACT_HEAL} HP.` }) : null,
        el('p', { class: 'subtitle', text: empty
          ? `No relics left to offer. HP ${run.hp}/${run.maxHp}.`
          : `Choose ${choices.length > 1 ? 'one' : 'it'} to take ${onward}. HP ${run.hp}/${run.maxHp}.` }),
        el('div', { class: 'offer-cards', role: 'group', 'aria-label': 'Relic choices' }, cards),
        el('div', { class: 'menu-buttons' },
          empty ? el('button', { class: 'btn btn-primary', type: 'button', onclick: () => choose(null, -1) }, between ? 'Go on' : 'Next floor') : null,
          el('button', {
            class: 'btn btn-secondary',
            type: 'button',
            // The run stays saved on this offer; Continue Run returns here.
            onclick: () => ctx.router.go('title'),
          }, 'Menu'),
        ),
      ),
    );
    (cards[0] || root.querySelector('.btn-primary'))?.focus({ preventScroll: true });

    const onKey = (e) => {
      const n = Number(e.key);
      if (Number.isInteger(n) && n >= 1 && n <= choices.length && !e.repeat) {
        e.preventDefault();
        choose(choices[n - 1].id, n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  },
};

/**
 * The act screen (Long Fold, core/acts.js): between acts, once the
 * between-acts relic offer is taken. Begin the act or Menu (the run stays
 * saved here). Esc is Menu.
 */
export const actScreen = {
  mount(root, ctx) {
    ctx.renderer.setScene(null);
    const toMenu = () => ctx.router.go('title');
    const run = ctx.run;
    const button = (label, onclick, primary = false) =>
      el('button', { class: `btn ${primary ? 'btn-primary' : 'btn-secondary'}`, type: 'button', onclick }, label);
    if (!atActGate(run)) {
      root.append(el('div', { class: 'menu' },
        el('p', { class: 'subtitle', text: 'No act is waiting.' }),
        button('Menu', toMenu, true)));
      return escapeTo(toMenu);
    }
    const act = run.act.act;
    const def = actDef(act);
    const begin = () => {
      const next = beginAct(ctx.run);
      if (next === ctx.run) return;
      ctx.run = next;
      ctx.saveRun();
      ctx.router.go('floor', { floor: next.floor });
    };
    // A2: an act's floors are made of its material where templates of it
    // exist (core/acts.js actPlan `paper` lists the stand-ins): act 2 is
    // all foil (A3); act 3 is all card (A4), its boss the Grand Mantis
    // (B1), which the screen names (acts 1-2 end with the Crane, as ever).
    const { paper } = actPlan(run.seed, act);
    const stillPaper = !paper.length ? ''
      : paper.length === 1 && paper[0] === ACT_LENGTH ? ' The boss arena is still plain paper.'
        : ' A few floors are still plain paper.';
    const boss = def.boss !== 'crane' ? ` At the end: the ${CREATURE_DEFS[def.boss].name}.` : '';
    const material = def.material === 'paper' ? 'Plain paper, the rules you know.'
      : paper.length >= ACT_LENGTH ? `${def.name} rules come in a later update: for now this act folds like paper.`
        : `${materialDef(def.material).short}${stillPaper}${boss}`;
    root.append(el('div', { class: 'menu loop-gate' },
      el('h2', { class: 'outcome-title', text: `Act ${act} of ${ACT_COUNT}: ${def.name}` }),
      el('p', { class: 'subtitle', text: `${ACT_FLOORS} floors and a boss on floor ${ACT_LENGTH}. ${material}` }),
      el('p', { class: 'subtitle', text: `HP ${run.hp}/${run.maxHp} · Relics ${run.relics.length}` }),
      el('div', { class: 'menu-buttons' },
        run.offer ? button('Choose a relic', () => ctx.router.go('offer'), true) : button(`Begin act ${act}`, begin, true),
        button('Menu', toMenu))));
    root.querySelector('.btn-primary')?.focus({ preventScroll: true });
    return escapeTo(toMenu);
  },
};

/**
 * The loop screen (endless, core/endless.js): before each loop from 2 on.
 * Begin the loop, End here (from loop 3: the run ends as an endless
 * finish and banks the scraps since the win), or Menu (the run stays
 * saved here). While twists are left (core/twists.js), beginning means
 * taking one of the twists offered (cards; number keys pick too). Esc is
 * Menu.
 */
export const loopScreen = {
  mount(root, ctx) {
    ctx.renderer.setScene(null);
    const toMenu = () => ctx.router.go('title');
    const run = ctx.run;
    if (!atGate(run)) {
      root.append(el('div', { class: 'menu' },
        el('p', { class: 'subtitle', text: 'No loop is waiting.' }),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: toMenu }, 'Menu')));
      return escapeTo(toMenu);
    }
    const { loop } = run.endless;
    const earned = runScraps(run).total;
    const offered = loopTwists(run);
    let onEscape = toMenu;
    let picking = true; // number keys pick twists on the main panel only
    const button = (label, onclick, primary = false) =>
      el('button', { class: `btn ${primary ? 'btn-primary' : 'btn-secondary'}`, type: 'button', onclick }, label);
    const show = (panel, escape, main = false) => {
      root.replaceChildren(panel);
      onEscape = escape;
      picking = main;
      (panel.querySelector('.offer-card') || panel.querySelector('.btn-primary'))?.focus({ preventScroll: true });
    };

    const begin = (twist = null, index = -1) => {
      const next = beginLoop(ctx.run, twist);
      if (next === ctx.run) return;
      if (twist) {
        ctx.telemetry.track('twist.pick', {
          ...runTag(next), loop, pick: twist, index, offered: offered.slice(), twists: twistsOf(next).slice(),
        });
        ctx.audio.play('relic');
      }
      ctx.run = next;
      ctx.saveRun();
      ctx.router.go('floor', { floor: ctx.run.floor });
    };
    const finish = () => {
      ctx.run = endHere(ctx.run);
      ctx.endRun('endless');
      ctx.router.go('summary');
    };

    function mainPanel() {
      const intro = loop === FIRST_LOOP
        ? 'The Crane is down, but the paper keeps folding. Each loop is floors 1 to 9 again, drawn from deeper layouts. Your spirit, relics and HP carry on.'
        : `Loop ${loop} draws from deeper layouts still. Each Great Crane you beat again adds ${SCRAP_RATES.boss} paper scraps.`;
      const held = twistsOf(run).map(twistDef);
      const cards = offered.map((id, i) => {
        const t = twistDef(id);
        return el('button', {
          class: 'offer-card rarity-twist', type: 'button', 'data-sfx': 'none',
          'aria-label': `${i + 1}: ${t.name}. Twist. ${t.text} Begins loop ${loop}.`,
          onclick: () => begin(id, i),
        },
        el('span', { class: 'offer-key', 'aria-hidden': 'true', text: String(i + 1) }),
        el('span', { class: 'offer-glyph', 'aria-hidden': 'true', text: t.glyph }),
        el('strong', { class: 'offer-name', text: t.name }),
        el('span', { class: 'offer-tags', text: `Twist · +${TWIST_SCRAPS} scraps a floor` }),
        el('span', { class: 'offer-text', text: t.text }));
      });
      return el('div', { class: 'menu offer loop-gate' },
        el('h2', { class: 'outcome-title', text: `Loop ${loop}` }),
        el('p', { class: 'subtitle', text: intro }),
        el('p', { class: 'subtitle', text: `HP ${run.hp}/${run.maxHp} · Relics ${run.relics.length} · Scraps since the win: ${earned}` }),
        held.length ? el('p', { class: 'subtitle', text: `Twists held: ${held.map((t) => t.name).join(', ')}.` }) : null,
        cards.length ? el('p', { class: 'subtitle', text: 'Take a twist to begin. It lasts the rest of the run.' }) : null,
        cards.length ? el('div', { class: 'offer-cards', role: 'group', 'aria-label': 'Twist choices' }, cards) : null,
        el('div', { class: 'menu-buttons' },
          cards.length ? null : button(`Begin loop ${loop}`, () => begin(), true),
          canEndHere(run) ? button('End here', () => show(confirmPanel(), showMain)) : null,
          button('Menu', toMenu)));
    }
    function confirmPanel() {
      return el('div', { class: 'menu loop-gate', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'End here?' },
        el('h2', { class: 'outcome-title', text: 'End here?' }),
        el('p', { class: 'subtitle', text: `The endless run ends after loop ${loop - 1}. You keep the ${earned} paper scraps earned since the win.` }),
        el('div', { class: 'menu-buttons' },
          button('End here', finish, true),
          button('Back', showMain)));
    }
    const showMain = () => show(mainPanel(), toMenu, true);
    showMain();

    const onKey = (e) => {
      const n = Number(e.key);
      if (picking && Number.isInteger(n) && n >= 1 && n <= offered.length && !e.repeat) {
        e.preventDefault();
        begin(offered[n - 1], n - 1);
      }
    };
    window.addEventListener('keydown', onKey);
    const offEscape = escapeTo(() => onEscape());
    return () => {
      window.removeEventListener('keydown', onKey);
      offEscape();
    };
  },
};

/** The note for a floor cleared without damage (core/run.js CLEAN_HEAL). */
export function cleanText() {
  return `No damage taken: +${CLEAN_HEAL} HP.`;
}

/**
 * Run summary (docs/04 screen 5, Phase 6c): the run just won or lost
 * (ctx.lastRun) with New run, Retry this seed (same floors and relic
 * offers, a spirit of your choice), Challenge a friend and Menu. Esc is
 * Menu; in the challenge sheet it is Back.
 */
export const summaryScreen = {
  mount(root, ctx) {
    ctx.renderer.setScene(null);
    const run = ctx.lastRun;
    const toMenu = () => ctx.router.go('title');
    if (!run) {
      root.append(el('div', { class: 'menu' },
        el('p', { class: 'subtitle', text: 'No run to sum up.' }),
        el('button', { class: 'btn btn-primary', type: 'button', onclick: toMenu }, 'Menu')));
      return escapeTo(toMenu);
    }
    const summary = runSummary(run, ctx.lastScraps);
    const long = isLongRun(run);
    let onEscape = toMenu;

    const show = (panel, escape) => {
      root.replaceChildren(panel);
      onEscape = escape;
      (panel.querySelector('.btn-primary') || panel.querySelector('button'))?.focus({ preventScroll: true });
    };
    const showSummary = () => show(summaryPanel(), toMenu);
    const showChallenge = () => show(challengePanel(ctx, run.seed, showSummary, gradeOf(run)), showSummary);

    function summaryPanel() {
      const rows = summary.rows.map((r) => el('div', { class: 'summary-row' },
        el('dt', { text: r.label }),
        el('dd', {},
          r.items && r.items.length
            ? el('ul', { class: 'summary-list' }, r.items.map((name) => el('li', { text: name })))
            : r.value)));
      const button = (label, onclick, primary = false) =>
        el('button', { class: `btn ${primary ? 'btn-primary' : 'btn-secondary'}`, type: 'button', onclick }, label);
      return el('div', { class: `menu settings summary summary-${summary.outcome}` },
        el('h2', { class: 'outcome-title', text: summary.title }),
        el('p', { class: 'subtitle', text: summary.text }),
        el('dl', { class: 'summary-rows' }, rows),
        el('div', { class: 'menu-buttons' },
          // A won run may go on as endless (core/endless.js); not a daily.
          canKeepFolding(run) ? button('Keep folding', () => ctx.keepFolding(), true) : null,
          // A Long Fold run's New run and Retry stay Long Fold (3.0.0).
          button('New run', () => startNewRun(ctx, long ? { long } : {}), !canKeepFolding(run)),
          button('Retry this seed', () => ctx.router.go('spirit', run.daily ? { daily: run.daily, from: 'summary' } : { retry: run.seed, long, grade: gradeOf(run) })),
          // A daily is everyone's run already; only plain seeds make a
          // challenge link, and a challenge is a Short Run.
          isCodeSeed(run.seed) && !long ? button('Challenge a friend', showChallenge) : null,
          summary.rows.some((r) => r.id === 'unlocks') ? button('Unlocks', () => ctx.router.go('unlocks', { from: 'summary' })) : null,
          button('Menu', toMenu)),
      );
    }

    showSummary();
    return escapeTo(() => onEscape());
  },
};
