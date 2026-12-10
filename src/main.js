// Bootstrap: wires renderer, viewport tracking, palette and screen router.
//
// Dev URL params (handy for testing viewports):
//   ?screen=floor   jump straight to a screen
//   ?size=7         board size for the floor screen (5–8)
//   ?seed=abc       run seed (default: random)
//   ?palette=night-ink   palette for this session (else the saved setting)
//   ?demo=1         seeded demo board with walls, voids and stacks
//   ?speed=slow     animation speed for this session (slow|normal|fast)
//   ?motion=on      reduced motion for this session (system|on|off)
//   ?charges=1      fold charges for the floor (default 3)
//   ?mites=0        Scrap Mites on the floor (default: the map's, or 2 scattered)
//   ?map=sandbox    hand-made dev floor (core/maps.js DEV_MAPS) instead of
//                   the floor's seeded template; ?size= or ?demo=1 gives an
//                   open dev board
//   ?floor=2        start the floor screen on this floor (with ?screen=floor)
//   ?screen=offer&cleared=4   the relic offer after clearing that floor
//   ?screen=summary&won=1     a won run's summary (Keep folding, endless)
//   ?screen=loop&loop=3       an endless loop screen (?screen=floor&loop=3
//                   plays that loop's ?floor=)
//   ?mode=long      every new non-daily run is a Long Fold run (core/acts.js;
//                   since 3.0.0 also the title's Long Fold row). Not a dev
//                   run: they save
//   ?screen=lesson&lesson=fold&part=1   a Tutorial lesson (core/lessons.js
//                   ids; part from 1) on the floor screen; ?screen=lessons
//                   is the lesson list
//   ?screen=act&act=2         the screen between acts 1 and 2, its relic
//                   offer waiting (?screen=floor&act=2 plays that act's
//                   ?floor=)
//   ?relics=extra-crease,spring-crease   start runs with these relics
//                   (core/relics.js ids, or 'all')
//   ?spirit=frog    spirit for runs started without the select screen
//   ?verb=tuck      fold verb for those runs (D5: tuck, flip, pleat)
//                   (?screen=floor, ?screen=offer); default none
//   ?unlocks=all    own every unlock this session (shop, spirits, relic
//                   pool, palettes); nothing is bought or saved
//   ?challenge=123  a friend's challenge link (not a dev param): the title
//                   offers a run on that seed (ui/share.js)
//   ?level=FL-...   a shared level's link (not a dev param, L3): it opens
//                   on the floor screen, or says why it can't (ui/levelLink.js)
//   ?telemetry=console   log telemetry events (also: off, or a localhost
//                   collector URL, see tools/telemetry-collector.js)
//   ?audit=1        expose the board layout as window.foldworkLayout() for
//                   tools/layout-audit.js, and frame timings as
//                   window.foldworkFrames() for tools/perf-audit.js
//   ?fps=1          frame meter in the corner (fps, slowest frame, draw
//                   time): for checking performance on a real device
//   ?sw=1 / ?nosw=1 offline service worker on localhost (off there by
//                   default) / off anywhere, removing it (ui/serviceWorker.js)

import { createRenderer } from './render/renderer.js';
import { HUD_METRICS, sideWidth } from './render/layout.js';
import { getPalette, cssVarName, DEFAULT_PALETTE_ID } from './render/palette.js';
import { createRouter } from './ui/router.js';
import { createBackButton } from './ui/backButton.js';
import {
  titleScreen, howToScreen, offerScreen, spiritScreen,
  summaryScreen, settingsScreen, saveCodeScreen, loopScreen, actScreen,
} from './ui/screens.js';
import { floorScreen } from './ui/floorScreen.js';
import { lessonsScreen } from './ui/lessons.js';
import { unlocksScreen } from './ui/unlocks.js';
import { statsScreen } from './ui/stats.js';
import { whatsNewScreen, loadSeenVersion, saveSeenVersion } from './ui/whatsNew.js';
import { feedbackScreen } from './ui/feedback.js';
import { privacyScreen } from './ui/privacy.js';
import { editorScreen } from './ui/editor.js';
import { levelLinkScreen, openLevelLink } from './ui/levelLink.js';
import { startingSeen, LATEST_VERSION } from './core/changelog.js';
import {
  challengeSeed, CHALLENGE_PARAM, challengeGrade, GRADE_PARAM, readLevelLink, LEVEL_PARAM,
} from './ui/share.js';
import {
  raiseGrade, gradeOpen, gradeOf, pickGrade,
} from './core/grades.js';
import { setupTelemetry, telemetryActive } from './telemetry/browser.js';
import { feedbackData } from './telemetry/feedback.js';
import { TELEMETRY } from './config.js';
import {
  createRun, runTag, rollOffer, RELIC_POOL_ALL, BOSS_FLOOR,
} from './core/run.js';
import { RELIC_DEFS, isRelic } from './core/relics.js';
import { isSpirit } from './core/spirits.js';
import { isVerbId } from './core/verbs.js';
import {
  loadSettings, saveSettings, normalizeSettings, resolveMotion, textScale,
} from './ui/settings.js';
import { createSave } from './core/save.js';
import { createSaveStore } from './ui/saveStore.js';
import { createMetaStore } from './ui/metaStore.js';
import { bankScraps, createMeta } from './core/meta.js';
import {
  recordRun, recordEndless, metaSummary, longFoldOpen,
} from './core/stats.js';
import { seeLayout } from './core/layouts.js';
import { meetBook, tallyBook } from './core/book.js';
import { bookScreen } from './ui/book.js';
import { recordPuzzle, puzzleRecord, puzzleKey, starCount } from './core/puzzles.js';
import { recordPotdDay, potdStreak } from './core/potdStreak.js';
import { puzzlesScreen } from './ui/puzzles.js';
import {
  owns, ownedIds, unlockCost, buyUnlock, relicPool, newlyAffordable,
} from './core/unlocks.js';
import { runScraps } from './core/scraps.js';
import {
  atGate, canKeepFolding, enterEndless, loopOf, endlessReach, FIRST_LOOP,
} from './core/endless.js';
import { twistsOf, TWIST_DEFS } from './core/twists.js';
import {
  atActGate, actDef, actOf, bossesBeaten, clearedBefore, isLongRun, runMode, ACT_LENGTH,
} from './core/acts.js';
import { claimDaily, finishDaily } from './core/daily.js';
import { createAudio } from './audio/sfx.js';
import { createMusic } from './audio/music.js';
import { mixLevels } from './audio/sounds.js';
import { installAppManifest } from './ui/appManifest.js';
import { createFrameStats } from './render/frameStats.js';
import { createFpsMeter } from './ui/fpsMeter.js';
import { setupServiceWorker } from './ui/serviceWorker.js';

const params = Object.fromEntries(new URLSearchParams(location.search));

/** Take query param `name` out of the address bar (a link that has been used). */
function dropParam(name) {
  try {
    const url = new URL(location.href);
    url.searchParams.delete(name);
    history.replaceState(history.state, '', url.href);
  } catch {
    // The address keeps the link; nothing offers it again this session.
  }
}
const canvas = document.getElementById('board');
const uiRoot = document.getElementById('ui');
const rootStyle = document.documentElement.style;

// HUD sizes come from one place (layout.js) so the canvas board and the DOM
// HUD never disagree about how much space the HUD takes.
rootStyle.setProperty('--hud-top', HUD_METRICS.top + 'px');
rootStyle.setProperty('--hud-bottom', HUD_METRICS.bottom + 'px');
rootStyle.setProperty('--hud-side', HUD_METRICS.side + 'px');

// Home-screen install: manifest and icons drawn in code (ui/appManifest.js).
installAppManifest();

const renderer = createRenderer(canvas);
if (params.audit) window.foldworkLayout = () => renderer.layout;
if (params.audit || params.fps) {
  const frameStats = createFrameStats();
  renderer.setStats(frameStats);
  window.foldworkFrames = frameStats;
  if (params.fps) createFpsMeter(frameStats);
}
const audio = createAudio();
const music = createMusic(audio);
const reducedMotionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');

// Saved settings, with dev URL overrides applied for this session only.
const saved = loadSettings();
const settingsOverride = normalizeSettings({
  ...saved,
  palette: params.palette || saved.palette,
  animSpeed: params.speed || saved.animSpeed,
  reducedMotion: params.motion || saved.reducedMotion,
});

const tele = setupTelemetry({ enabled: settingsOverride.telemetry === 'on', override: params.telemetry || '' });
const newSeed = () => params.seed || String(Math.floor(Math.random() * 2 ** 32));
const devRelics = params.relics === 'all'
  ? Object.keys(RELIC_DEFS)
  : String(params.relics || '').split(',').filter(isRelic);
const devSpirit = isSpirit(params.spirit) ? params.spirit : null;
// ?verb=tuck: the fold verb for runs started without the spirit screen (D5).
const devVerb = isVerbId(params.verb) ? params.verb : null;
// Dev params that change how runs start or play. Such runs are never
// saved, so testing with them can't overwrite the player's run.
const DEV_RUN_PARAMS = ['screen', 'floor', 'seed', 'relics', 'spirit', 'verb', 'charges', 'mites', 'map', 'size', 'demo', 'unlocks', 'act', 'lesson'];
// ?mode=long: every new run a Long Fold run (core/acts.js), with or
// without the title row (3.0.0) being open.
const longMode = params.mode === 'long';
const devRun = DEV_RUN_PARAMS.some((k) => k in params);
// core/unlocks.js options: dev ?unlocks=all owns everything.
const unlockOpts = { all: params.unlocks === 'all' };
const saves = createSaveStore();
const metaStore = createMetaStore();
const newRunId = () => `r_${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}`;

const ctx = {
  seed: newSeed(),
  /** The seed a friend's challenge link offers (title screen), or null. */
  challenge: challengeSeed(params),
  /** The grade (D7) the challenge link asks for (0: none). */
  challengeGrade: challengeSeed(params) ? challengeGrade(params) : 0,
  /**
   * The level a shared link (?level=CODE) opens (ui/share.js
   * readLevelLink: read, or why not), or null.
   */
  levelLink: readLevelLink(params),
  /**
   * Whether this visit came from a challenge or shared level link: the
   * title's first-launch tutorial offer (D4) stays away all session.
   */
  entryLink: !!(challengeSeed(params) || readLevelLink(params)),
  /** The run in progress (core/run.js), or null. Screens replace it as it advances. */
  run: null,
  /** The run that just ended, won or lost (run summary screen), or null. */
  lastRun: null,
  /** ctx.lastRun's telemetry run id (Keep folding goes on under it). */
  lastRunId: null,
  /**
   * Paper scraps for ctx.lastRun: { earned (core/scraps.js), total (the
   * bank after it), banked (false for dev runs, which never bank) }.
   */
  lastScraps: null,
  /**
   * The level editor's open level, its undo history and slot (ui/editor.js),
   * kept for the session so a test play comes back to it; null until opened.
   */
  editor: null,
  /** Meta-progression (core/meta.js): paper scraps and unlocks. */
  meta: metaStore.load(),
  /** core/unlocks.js options for this session (dev ?unlocks=all). */
  unlockOpts,
  /** Whether the player has `kind`/`id` (core/unlocks.js). */
  owns(kind, id) {
    return owns(ctx.meta, kind, id, unlockOpts);
  },
  /**
   * Buy `kind`/`id` with paper scraps (unlocks shop) and save the meta.
   * Returns core/unlocks.js buyUnlock's result. Dev ?unlocks=all buys
   * nothing.
   */
  buy(kind, id) {
    if (unlockOpts.all) return { ok: false, reason: 'owned', meta: ctx.meta };
    const result = buyUnlock(ctx.meta, kind, id);
    if (result.ok) {
      ctx.meta = result.meta;
      metaStore.write(ctx.meta);
      ctx.telemetry.track('unlock.buy', {
        kind, id, cost: unlockCost(kind, id), scraps: ctx.meta.scraps, owned: ownedIds(ctx.meta, kind).length,
      });
    }
    return result;
  },
  /**
   * Settings > Data > Reset progress (title screen only; user's choice,
   * 7e): paper scraps, unlocks, stats, the daily history and the saved
   * run go; settings, tutorial hints and the install id stay. An unowned
   * palette setting shows the default (shownPalette). Dev runs reset
   * nothing.
   */
  resetProgress() {
    if (devRun || unlockOpts.all) return false;
    ctx.telemetry.track('progress.reset', { before: metaSummary(ctx.meta), saved: !!ctx.savedRun() });
    saves.clear();
    ctx.run = null;
    ctx.runId = null;
    ctx.lastRun = null;
    ctx.lastScraps = null;
    ctx.meta = createMeta();
    metaStore.write(ctx.meta);
    applySettings();
    return true;
  },
  /**
   * A floor layout (template id) comes up (9g): true the first time, so
   * the floor shows its "New layout" tag. Saved in the meta; dev runs
   * save nothing.
   */
  /**
   * A floor's book ids (core/book.js floorBookIds) were met (D6, FB1):
   * the ids met for the first time, saved in the meta (dev runs save
   * nothing). Every kind of floor counts: runs, puzzles, lessons, levels.
   */
  meetBook(ids) {
    const { meta, fresh } = meetBook(ctx.meta, ids);
    if (fresh.length && !devRun) {
      ctx.meta = meta;
      metaStore.write(ctx.meta);
    }
    return devRun ? [] : fresh;
  },
  /** A run floor's fold kills by kind (FB2) join the Fold Book's tallies (dev runs save nothing). */
  tallyBook(by) {
    const meta = tallyBook(ctx.meta, by);
    if (meta !== ctx.meta && !devRun) {
      ctx.meta = meta;
      metaStore.write(ctx.meta);
    }
  },
  seeLayout(id) {
    const { meta, fresh } = seeLayout(ctx.meta, id);
    if (fresh && !devRun) {
      ctx.meta = meta;
      metaStore.write(ctx.meta);
    }
    return fresh;
  },
  /**
   * A Puzzle mode win (L4) at `level` (`play`: { folds, turns }; `par`:
   * the proof's, or null): the stars go in the meta (dev runs save
   * nothing). Returns { stars (this win's mask), total (best star count) }.
   */
  recordPuzzle(level, play, par) {
    const result = recordPuzzle(ctx.meta, level, play, par);
    if (!devRun) {
      ctx.meta = result.meta;
      metaStore.write(ctx.meta);
    }
    return { stars: result.stars, total: starCount(puzzleRecord(result.meta, puzzleKey(level)).stars) };
  },
  /**
   * The Puzzle of the Day for `date` cleared on its own day (P1): counts
   * toward the streak (dev runs save nothing). Returns { counted, streak
   * (core/potdStreak.js potdStreak as of `date`) }.
   */
  recordPotdDay(date) {
    const result = recordPotdDay(ctx.meta, date);
    if (!devRun && result.counted) {
      ctx.meta = result.meta;
      metaStore.write(ctx.meta);
    }
    return { counted: result.counted, streak: potdStreak(result.meta, date) };
  },
  /**
   * The fold verb picked on the spirit screen (D5), remembered in the meta
   * for the next run (null: none). Dev runs save nothing.
   */
  setVerb(verb) {
    if (devRun || ctx.meta.verb === (verb || null)) return;
    ctx.meta = { ...ctx.meta, verb: verb || null };
    metaStore.write(ctx.meta);
  },
  /** Remember the grade picked on the spirit screen (D7b, core/grades.js pickGrade). */
  setGrade(grade) {
    if (devRun || (ctx.meta.grade && ctx.meta.grade.last === grade)) return;
    ctx.meta = pickGrade(ctx.meta, grade);
    metaStore.write(ctx.meta);
  },
  /** The relics a run on the player's own unlocks may offer. */
  relicPool() {
    return relicPool(ctx.meta, unlockOpts);
  },
  /** Telemetry id of the run in progress (kept in its save). */
  runId: null,
  telemetry: tele.telemetry,
  /** How the latest input was made: 'key', 'mouse', 'touch', 'pen'. */
  inputSource: tele.inputSource,
  /** Whether the "Share play data" toggle is offered (config TELEMETRY.collect). */
  telemetryOffered: TELEMETRY.collect,
  /**
   * Send Feedback (9j): queue a `feedback` event ({ kind, text, from,
   * context }, telemetry/feedback.js) and send it now if online. Sent with
   * "Share play data" off too. Returns null when there was nothing to
   * send, else { queued, online } (queued false: telemetry is off for
   * this dev session).
   */
  sendFeedback(input) {
    const data = feedbackData({ ...input, device: tele.feedbackDevice() });
    if (!data) return null;
    const queued = !!ctx.telemetry.track('feedback', data);
    if (queued) ctx.telemetry.flush();
    return { queued, online: tele.online() };
  },
  /**
   * Start a new run as `spirit` (spirit select; dev runs use ?spirit=): a
   * fresh seed (unless ?seed= pins one, or `seed` is a challenge's, or
   * the last run's for `retry`) and run id. Its relic pool is the
   * player's unlocks, or every relic for `openPool` (challenge runs, and
   * a retry of one), so everyone on that seed draws from the same pool.
   * `daily` (a date) starts that day's daily run instead (core/daily.js):
   * the scored run if the day hasn't been played, else practice.
   * `long` (the title's Long Fold row, 3.0.0) starts a Long Fold run
   * (core/acts.js) instead; under ?mode=long every non-daily run is one.
   * `grade` (D7, core/grades.js) starts a Short Run at that grade.
   */
  startRun({
    floor = 1, spirit = devSpirit, seed = null, retry = false, openPool = false, daily = null, long = false,
    verb = devVerb, grade = 0,
  } = {}) {
    ctx.seed = daily || seed || newSeed();
    const pool = openPool ? RELIC_POOL_ALL : ctx.relicPool();
    ctx.run = createRun({
      seed: ctx.seed, relics: devRelics, floor, spirit, pool, daily, long: long || longMode, verb, grade,
    });
    ctx.claimDaily();
    ctx.runId = newRunId();
    ctx.telemetry.setRun(ctx.runId);
    ctx.telemetry.track('run.start', {
      ...runTag(ctx.run),
      daily: ctx.run.daily || null,
      practice: !!ctx.run.practice,
      challenge: !!seed && !retry && !daily,
      retry,
      lastFloor: ctx.run.lastFloor,
      // dv 2 (3.0.0): 'short' or 'long' (Long Fold; lastFloor is then an act's).
      mode: runMode(ctx.run),
      // dv 3 (3.5.0): the run's fold verb (D5), or null.
      verb: ctx.run.verb || null,
      // dv 4 (3.13.0): the run's grade (D7, core/grades.js; 0: ungraded).
      grade: gradeOf(ctx.run),
    }, { dv: 4 });
    ctx.saveRun();
  },
  /** Drop the challenge (taken, or Not now), and its link from the address bar. */
  clearChallenge() {
    ctx.challenge = null;
    ctx.challengeGrade = 0;
    dropParam(CHALLENGE_PARAM);
    dropParam(GRADE_PARAM);
  },
  /** Done with a shared level's link (left for the title or the editor): drop it from the address bar. */
  clearLevelLink() {
    ctx.levelLink = null;
    dropParam(LEVEL_PARAM);
  },
  /**
   * Play a run loaded from a save code (Settings > Data, title screen; the
   * panel already asked before replacing a saved run): any run in
   * progress ends as abandoned, and the loaded one carries on as a new
   * run id, at the start of its floor or on its relic offer. A scored
   * daily run stays scored only where its day hasn't been played yet.
   */
  loadRun(run) {
    ctx.abandonRun();
    ctx.run = run;
    ctx.claimDaily();
    run = ctx.run;
    ctx.seed = run.seed;
    ctx.runId = newRunId();
    ctx.telemetry.setRun(ctx.runId);
    ctx.telemetry.track('run.load', {
      ok: true, ...runTag(run), cleared: run.cleared, lastFloor: run.lastFloor, offer: !!run.offer,
    });
    ctx.saveRun();
    if (run.offer) ctx.router.go('offer', { floor: run.floor });
    else if (atActGate(run)) ctx.router.go('act');
    else ctx.router.go('floor', { floor: run.floor });
  },
  /**
   * A daily run just started or loaded (ctx.run) becomes the day's scored
   * run, recorded in the meta, or practice when the day was played
   * (core/daily.js claimDaily). Dev runs never record a day.
   */
  claimDaily() {
    const claim = claimDaily(ctx.meta, ctx.run);
    ctx.run = claim.run;
    if (!devRun && claim.meta !== ctx.meta) {
      ctx.meta = claim.meta;
      metaStore.write(ctx.meta);
    }
  },
  /**
   * Save the run in progress (core/save.js), with the floor being played:
   * { floor, templateId, variant, actions } or null between floors. A run
   * that is over clears the save. Dev runs are never saved.
   */
  saveRun(floor = null) {
    if (devRun) return;
    if (!ctx.run || ctx.run.status !== 'playing') {
      saves.clear();
      return;
    }
    saves.write(createSave({ run: ctx.run, runId: ctx.runId, floor, at: Date.now() }));
  },
  /** The saved run to continue (title screen), or null. */
  savedRun() {
    return devRun ? null : saves.load();
  },
  /**
   * Continue the saved run: on its relic offer if one is waiting, else on
   * its floor, replaying the floor's saved actions (floor screen).
   */
  continueRun() {
    const save = ctx.savedRun();
    if (!save) return false;
    ctx.run = save.run;
    ctx.seed = save.run.seed;
    ctx.runId = save.runId || newRunId();
    ctx.telemetry.setRun(ctx.runId);
    ctx.telemetry.track('run.resume', {
      ...runTag(ctx.run), cleared: ctx.run.cleared, lastFloor: ctx.run.lastFloor, offer: !!ctx.run.offer, savedMs: Date.now() - save.at,
    });
    if (atGate(ctx.run)) ctx.router.go('loop');
    else if (atActGate(ctx.run) && !ctx.run.offer) ctx.router.go('act');
    else if (ctx.run.offer) ctx.router.go('offer', { floor: ctx.run.floor });
    else ctx.router.go('floor', { floor: ctx.run.floor, resume: save });
    return true;
  },
  /**
   * Give up the run in progress, or the saved one, to start a new run:
   * reported as abandoned, save cleared.
   */
  /**
   * Keep folding (run summary, core/endless.js): the run just won goes on
   * as loop 2, under the same telemetry run id, saved on its loop screen.
   */
  keepFolding() {
    const run = ctx.lastRun;
    if (!canKeepFolding(run) || ctx.run) return false;
    ctx.run = enterEndless(run);
    ctx.seed = run.seed;
    ctx.runId = ctx.lastRunId || newRunId();
    ctx.lastRun = null;
    ctx.telemetry.setRun(ctx.runId);
    ctx.telemetry.track('run.endless', { ...runTag(ctx.run), loop: loopOf(ctx.run) });
    ctx.saveRun();
    ctx.router.go('loop');
    return true;
  },
  abandonRun() {
    const save = !ctx.run && ctx.savedRun();
    if (save) {
      ctx.run = save.run;
      ctx.runId = save.runId;
      ctx.telemetry.setRun(save.runId);
    }
    ctx.endRun('abandoned');
  },
  /**
   * Record the run's end (won, lost, or abandoned when the player starts a
   * new run over it), clear it and its save. A won or lost run banks its
   * paper scraps (an abandoned one earns none, nor does a daily practice
   * run); a scored daily run records its day's result. Safe to call more
   * than once.
   */
  endRun(outcome) {
    if (!devRun) saves.clear();
    const run = ctx.run;
    if (!run) return;
    ctx.lastRunId = ctx.runId;
    ctx.run = null;
    ctx.runId = null;
    let scraps = 0;
    // An endless run (core/endless.js) was banked as a win already: its end
    // (a loss or End here) banks the scraps earned since, as 'endless', and
    // counts as neither a win nor a loss (core/stats.js recordEndless).
    // Abandoning it earns and records nothing.
    if (run.endless && outcome !== 'abandoned') outcome = 'endless';
    if (run.endless) {
      if (outcome === 'endless') {
        const earned = runScraps(run);
        scraps = earned.total;
        let unlocks = [];
        if (!devRun) {
          const before = ctx.meta;
          ctx.meta = recordEndless(bankScraps(ctx.meta, scraps), run, scraps, Date.now());
          metaStore.write(ctx.meta);
          unlocks = newlyAffordable(before, ctx.meta);
        }
        ctx.lastRun = run;
        ctx.lastScraps = {
          earned, total: ctx.meta.scraps, banked: !devRun, affordable: unlocks, practice: false,
        };
      }
    } else if (outcome !== 'abandoned') {
      const earned = run.practice ? { lines: [], total: 0 } : runScraps(run);
      scraps = earned.total;
      let unlocks = [];
      let opened = false;
      let gradeOpened = 0;
      if (!devRun) {
        const before = ctx.meta;
        ctx.meta = recordRun(finishDaily(bankScraps(ctx.meta, scraps), run, outcome, scraps), run, outcome, scraps, Date.now());
        // A won Short Run opens the next grade (D7, core/grades.js).
        ctx.meta = raiseGrade(ctx.meta, run, BOSS_FLOOR);
        metaStore.write(ctx.meta);
        unlocks = newlyAffordable(before, ctx.meta);
        // The first Crane win opens Long Fold (3.0.0): the summary says so.
        opened = !longFoldOpen(before) && longFoldOpen(ctx.meta);
        // A newly open grade (D7b): the win screen says "Grade N is open".
        // `before` is the meta before this run, so the first Crane win's
        // grade 1 (the backfill in parseGrades) counts too.
        if (gradeOpen(ctx.meta) > gradeOpen(before)) gradeOpened = gradeOpen(ctx.meta);
      }
      ctx.lastRun = run;
      ctx.lastScraps = {
        earned, total: ctx.meta.scraps, banked: !devRun, affordable: unlocks, practice: !!run.practice, longFold: opened, gradeOpened,
      };
    } else if (!devRun) {
      ctx.meta = recordRun(finishDaily(ctx.meta, run, outcome), run, outcome, 0, Date.now());
      metaStore.write(ctx.meta);
    }
    ctx.telemetry.track('run.end', {
      ...runTag(run),
      outcome,
      cause: run.cause,
      cleared: run.cleared,
      lastFloor: run.lastFloor,
      foldKills: run.foldKills || 0,
      scraps,
      daily: run.daily || null,
      practice: !!run.practice,
      // dv 2 (1.1): endless runs carry how deep they went (core/endless.js).
      endless: run.endless ? { ...endlessReach(run), twists: twistsOf(run).slice() } : null,
      // dv 3 (3.0.0): the mode, and for Long Fold the act it ended in and
      // the bosses beaten (floor and lastFloor count within the act).
      mode: runMode(run),
      act: isLongRun(run) ? { act: actOf(run), bosses: bossesBeaten(run) } : null,
      // dv 4 (3.13.0): the run's grade (D7; 0: ungraded).
      grade: gradeOf(run),
    }, { dv: 4 });
    ctx.telemetry.flush();
    ctx.telemetry.setRun(null);
  },
  renderer,
  /** Sound effects (audio/sfx.js): play(id), playAll(ids). */
  audio,
  /** The ambient loop (audio/music.js): setMood(mood, seed), duck(on). */
  music,
  router: null,
  settings: settingsOverride,
  updateSettings(patch) {
    const before = ctx.settings;
    ctx.settings = normalizeSettings({ ...ctx.settings, ...patch });
    saveSettings(ctx.settings);
    applySettings();
    // Opting out drops anything unsent and records nothing more.
    if (before.telemetry !== ctx.settings.telemetry) {
      ctx.telemetry.setEnabled(telemetryActive(ctx.settings.telemetry === 'on', params.telemetry || ''));
    }
    ctx.telemetry.track('settings.change', { patch, settings: ctx.settings });
  },
  /** Effective { speed, reducedMotion } for render/fx.js. */
  motion() {
    return resolveMotion(ctx.settings, reducedMotionQuery.matches);
  },
  setPalette(id) {
    const palette = getPalette(id);
    renderer.setPalette(palette.id);
    for (const [token, value] of Object.entries(palette)) {
      if (typeof value === 'string') rootStyle.setProperty(cssVarName(token), value);
    }
    rootStyle.colorScheme = palette.scheme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', palette.background);
  },
};

// What's new (8f): the version the player has seen the page up to. Saved
// at once, so a new player never sees this release as an update.
ctx.seenVersion = startingSeen(loadSeenVersion(), ctx.meta.runs > 0 || !!saves.load());
saveSeenVersion(ctx.seenVersion);
/** The page was opened: everything up to this version is seen. */
ctx.markWhatsNewSeen = () => {
  ctx.seenVersion = LATEST_VERSION;
  saveSeenVersion(LATEST_VERSION);
};

const backButton = createBackButton();
let screensShown = 0;
ctx.router = createRouter(uiRoot, ctx, {
  onGo: (name, p) => {
    screensShown += 1;
    backButton.screenChanged(name);
    ctx.telemetry.track('screen.view', { name, floor: p.floor ?? null });
  },
});

// CSS honors the in-game reduced-motion setting too, not just the OS query.
function applyMotionClass() {
  document.documentElement.classList.toggle('reduce-motion', ctx.motion().reducedMotion);
}
reducedMotionQuery.addEventListener?.('change', applyMotionClass);

/**
 * The palette to show: the setting's, or the default when the player
 * doesn't own it (progress reset, a save from elsewhere). Dev ?palette=
 * shows any.
 */
function shownPalette() {
  const id = ctx.settings.palette;
  return params.palette || ctx.owns('palette', id) ? id : DEFAULT_PALETTE_ID;
}

/** Everything the settings change outside the game screens. */
function applySettings() {
  const s = ctx.settings;
  if (renderer.palette.id !== shownPalette()) ctx.setPalette(shownPalette());
  const left = s.hand === 'left';
  document.documentElement.toggleAttribute('data-left-handed', left);
  renderer.setLeftHanded(left);
  rootStyle.setProperty('--text-scale', String(textScale(s)));
  applyMotionClass();
  audio.setLevels(mixLevels(s));
}

// --- Audio -----------------------------------------------------------------

// Browsers allow sound only after a gesture: every press wakes the audio
// (the first one creates it and starts the ambient loop; later ones resume
// it after an interruption). The loop then plays on every screen (8b).
function wakeAudio() {
  audio.unlock();
  music.start();
}
for (const type of ['pointerdown', 'keydown', 'touchend']) {
  document.addEventListener(type, wakeAudio, { capture: true, passive: true });
}
// Buttons tap, unless they ask for another sound (data-sfx; 'none' when
// their action plays its own). It runs after the button's own handler, so
// a volume row taps at its new volume.
document.addEventListener('click', (e) => {
  const btn = e.target instanceof Element ? e.target.closest('button') : null;
  if (!btn || btn.disabled) return;
  const id = btn.dataset.sfx || 'tap';
  if (id !== 'none') audio.play(id);
});

ctx.router
  .register('title', titleScreen)
  .register('floor', floorScreen)
  .register('savecode', saveCodeScreen)
  .register('offer', offerScreen)
  .register('spirit', spiritScreen)
  .register('howto', howToScreen)
  .register('settings', settingsScreen)
  .register('summary', summaryScreen)
  .register('loop', loopScreen)
  .register('act', actScreen)
  .register('unlocks', unlocksScreen)
  .register('stats', statsScreen)
  .register('whatsnew', whatsNewScreen)
  .register('feedback', feedbackScreen)
  .register('privacy', privacyScreen)
  .register('editor', editorScreen)
  .register('level', levelLinkScreen)
  .register('puzzles', puzzlesScreen)
  .register('lessons', lessonsScreen)
  .register('book', bookScreen);

// --- Viewport tracking -----------------------------------------------------

function readSafeInsets() {
  const cs = getComputedStyle(document.documentElement);
  const px = (name) => parseFloat(cs.getPropertyValue(name)) || 0;
  return {
    top: px('--safe-top'),
    right: px('--safe-right'),
    bottom: px('--safe-bottom'),
    left: px('--safe-left'),
  };
}

function onResize() {
  const vv = window.visualViewport;
  const w = Math.round(vv ? vv.width : window.innerWidth);
  const h = Math.round(vv ? vv.height : window.innerHeight);
  const insets = readSafeInsets();
  renderer.resize(w, h, insets);
  // The landscape panel widens into spare width (layout.js sideWidth).
  rootStyle.setProperty('--hud-side', sideWidth(w, h, insets) + 'px');
  pinScroll();
}

let resizeQueued = false;
function queueResize() {
  if (resizeQueued) return;
  resizeQueued = true;
  requestAnimationFrame(() => {
    resizeQueued = false;
    onResize();
  });
}

window.addEventListener('resize', queueResize);
window.visualViewport?.addEventListener('resize', queueResize);

// The page never scrolls, but a phone browser can still shift it (a field
// focused for typing, the keyboard closing, a swipe that hides the address
// bar), which slid the HUD's top under the address bar (playtest round 2).
// Put it back, except while a text field has the keyboard up.
function pinScroll() {
  const a = document.activeElement;
  if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA') && !a.readOnly) return;
  if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
}
window.addEventListener('scroll', pinScroll, { passive: true });
window.visualViewport?.addEventListener('scroll', pinScroll);
document.addEventListener('focusout', () => setTimeout(pinScroll, 100));
window.matchMedia('(orientation: landscape)').addEventListener?.('change', queueResize);
// Block pinch zoom / double-tap zoom gestures that slip past the viewport meta.
document.addEventListener('gesturestart', (e) => e.preventDefault());
document.addEventListener('dblclick', (e) => e.preventDefault());

// --- Start -----------------------------------------------------------------

ctx.setPalette(shownPalette());
applySettings();
onResize();
ctx.telemetry.track('session.start', {
  device: tele.deviceInfo(),
  settings: ctx.settings,
  palette: renderer.palette.id,
  meta: metaSummary(ctx.meta),
  entry: {
    screen: params.screen || 'title',
    dev: Object.keys(params).filter((k) => k !== 'telemetry' && k !== CHALLENGE_PARAM && k !== LEVEL_PARAM),
    challenge: !!ctx.challenge,
  },
}, { dv: 2 }); // dv 2: device without ua and tzOffset
ctx.telemetry.flush(); // anything left from an offline session
if (params.screen === 'floor') ctx.startRun({ floor: Number(params.floor) || 1 });
// Dev: the relic offer after clearing floor ?cleared= (4 or 7 shows rest).
if (params.screen === 'offer') {
  const cleared = Number(params.cleared) || 1;
  ctx.startRun({ floor: cleared + 1 });
  ctx.run = { ...ctx.run, cleared, offer: rollOffer(ctx.run, cleared) };
}
// Dev: a won run's summary (Keep folding), or an endless loop screen
// (?screen=loop&loop=3; ?screen=floor&loop=3 plays that loop's floor).
if (params.screen === 'summary' && params.won === '1') {
  ctx.startRun({ floor: BOSS_FLOOR });
  ctx.run = { ...ctx.run, cleared: BOSS_FLOOR, status: 'won' };
  ctx.endRun('won');
}
if ((params.screen === 'loop' || params.screen === 'floor') && Number(params.loop) >= FIRST_LOOP) {
  if (!ctx.run) ctx.startRun({ floor: 1 });
  const loop = Math.floor(Number(params.loop));
  ctx.run = {
    ...ctx.run,
    cleared: BOSS_FLOOR * (loop - 1),
    endless: {
      loop,
      // ?twists=swarm,foil: held twists (known ids only).
      twists: String(params.twists || '').split(',').filter((id) => TWIST_DEFS[id]),
      ...(params.screen === 'loop' ? { gate: true } : {}),
      won: { cleared: BOSS_FLOOR, foldKills: 0 },
    },
  };
}
// Dev: a Long Fold act (?screen=act&act=2: the screen between acts, its
// relic offer waiting; ?screen=floor&act=2 plays that act's ?floor=).
if (params.screen === 'act' && longMode) ctx.startRun();
if ((params.screen === 'act' || params.screen === 'floor') && actDef(Math.floor(Number(params.act))) && ctx.run && ctx.run.act) {
  const act = Math.floor(Number(params.act));
  const gate = params.screen === 'act' && act > 1;
  const floor = gate ? 1 : Math.min(ACT_LENGTH, Math.max(1, Number(params.floor) || 1));
  ctx.run = {
    ...ctx.run, floor, cleared: clearedBefore(act, floor), act: { act, ...(gate ? { gate: true } : {}) },
  };
  if (gate) ctx.run = { ...ctx.run, offer: rollOffer(ctx.run, ACT_LENGTH) };
}
const startScreen = ctx.router.has(params.screen) ? params.screen : 'title';
// A shared level's link opens the level (or says why it can't) instead of
// the title; a dev ?screen= wins over it.
if (startScreen === 'title' && ctx.levelLink) openLevelLink(ctx, ctx.levelLink);
// Dev: a lesson (?screen=lesson&lesson=fold&part=2).
else if (params.screen === 'lesson') ctx.router.go('floor', { lesson: params.lesson || 'walk', part: Number(params.part) || 1 });
else ctx.router.go(startScreen, {
  floor: Number(params.floor) || 1,
  size: params.size,
  map: params.map,
  demo: params.demo === '1',
  charges: params.charges != null ? Number(params.charges) : undefined,
  mites: params.mites != null ? Number(params.mites) : undefined,
});

// Offline play: cache the app shell. A new release waiting from an earlier
// visit is taken (one reload) only while the first screen, the title, is
// still showing.
setupServiceWorker({ params, canReload: () => screensShown === 1 && ctx.router.current === 'title' });
