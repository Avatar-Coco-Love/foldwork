// The floor screen: a run floor, a dev floor, a level's test play, a
// shared level, a puzzle or a lesson. Registered with the router in main.js.

import { el } from './dom.js';
import { createHud } from './hud.js';
import { createFoldInput } from './input.js';
import { dirToward } from './moveInput.js';
import {
  buildFoldPreview, slidePreview, scoutPreview, bossForecast, buildHintMark, buildCreaseMarks,
} from '../render/preview.js';
import { createFxPlayer } from '../render/fx.js';
import { createPlayback, buildClips } from '../render/playback.js';
import {
  createFloorState, defaultStart, act, canUndo, canTakeBack, foldCheck, liveScores, playerOf, PLAYER_ID, DEFAULT_FOLD_CHARGES,
} from '../core/turn.js';
import { scatterEnemies } from '../core/enemies.js';
import { CREATURE_DEFS } from '../core/creatures.js';
import { whatsNewPanel } from './whatsNew.js';
import { feedbackPanel } from './feedback.js';
import { privacyPanel } from './privacy.js';
import { feedbackContext } from '../telemetry/feedback.js';
import { createBoard, findCreature } from '../core/board.js';
import { TILE } from '../core/tiles.js';
import { parseMap, DEV_MAPS } from '../core/maps.js';
import { templateFloors } from '../core/floors.js';
import { atGate, beginLoop, loopFloor, loopOf, loopTwists } from '../core/endless.js';
import { twistsOf, twistDef } from '../core/twists.js';
import { gradeOf, runGradeTwists, GRADE_TWISTS } from '../core/grades.js';
import {
  atActGate, beginAct, actFloor, actOf, actLabel, ACT_LENGTH,
} from '../core/acts.js';
import { applyCheckedTwists, CHECKED_TWISTS } from '../core/twistCheck.js';
import { SCRAP_RATES } from '../core/scraps.js';
import { floorSetupFor, finishFloor, addHints } from '../core/run.js';
import { encodeAction } from '../core/replay.js';
import { foldsInEffect, foldText, rewindTo } from '../core/foldHistory.js';
import { resumeFloor, savedHints } from '../core/save.js';
import { lineKeys, nextStep } from '../core/hintLine.js';
import { stateKey } from '../core/solver.js';
import { createHintSearch } from './hintSearch.js';
import { isCodeSeed } from '../core/saveCode.js';
import { relicDef } from '../core/relics.js';
import { runSummary } from '../core/summary.js';
import { isBoss } from '../core/boss.js';
import { moodFor } from '../audio/ambient.js';
import { spiritDef } from '../core/spirits.js';
import { verbInfo, isVerbId } from '../core/verbs.js';
import { floorBookIds, bookName } from '../core/book.js';
import { hintDef, hintsFor, boardHints, materialHints, VERB_HINTS } from '../core/hints.js';
import { loadSeenHints, saveSeenHints } from './hintStore.js';
import { createFloorRecorder } from '../telemetry/floorRecorder.js';
import { createRng, fork, nextInt, chance } from '../core/rng.js';
import { levelSetup, checkLine, materialOf } from '../core/level.js';
import { parText } from '../core/prove.js';
import { dailyDate } from '../core/daily.js';
import { editLevel } from './editor.js';
import { puzzleEntry, nextCampaignEntry, playPuzzle, POTD_ID, streakText } from './puzzles.js';
import { starLines, starCount, starMarks, puzzleRecord, puzzleKey } from '../core/puzzles.js';
import { settingsPanel, saveCodePanel, challengePanel, cleanText, howToPanel } from './screens.js';
import {
  lessonById, lessonSetup, lessonNumber, nextLesson, goalMissed, lessonFor,
} from '../core/lessons.js';
import { createLessonPlayer } from './lessonPlayer.js';
import { markLessonDone } from './lessonStore.js';
import { playLesson, lessonBack } from './lessons.js';

export const floorScreen = {
  mount(root, ctx, routeParams) {
    // A save to continue from (Continue Run) applies to this mount only:
    // Retry and Next floor reuse params, and must start fresh. Restart
    // Floor remounts with the floor's Hint count so far.
    const { resume, restartHints, ...params } = routeParams;
    const floorNo = params.floor || 1;
    // A level's test play (`params.level`, the level editor) is outside any
    // run: no run is started or touched, nothing is saved, no relics or
    // scraps, and its telemetry goes nowhere. It ends back in the editor.
    const testLevel = params.level || null;
    // A shared level (a ?level= link, L3: ui/levelLink.js) plays the same
    // way, but ends on Open in editor or the title instead.
    const shared = !!(testLevel && params.shared);
    // Puzzle mode (L4): a campaign level (`params.puzzle`, its id; L5:
    // 'potd' with `params.date`, the Puzzle of the Day) or a
    // shared one. A win earns stars against the proof's par
    // (core/puzzles.js), kept in the meta.
    const campaign = testLevel && params.puzzle ? puzzleEntry(params.puzzle, params.date) : null;
    const puzzleMode = !!(campaign || shared);
    // The Puzzle of the Day opened on its own day (P1): a win counts toward
    // the streak, even if it lands after midnight (Play again re-checks).
    const potdToday = !!(campaign && params.puzzle === POTD_ID && params.date === dailyDate());
    // A lesson (D4: `params.lesson`, its id, and `params.part`, from 1;
    // core/lessons.js): watch its demo, then try it (ui/lessonPlayer.js).
    // Outside any run like test play; it ends on the lesson's own panel.
    const lesson = params.lesson ? lessonById(params.lesson) : null;
    const partNo = lesson ? Math.min(lesson.parts.length, Math.max(1, Math.floor(Number(params.part) || 1))) : 0;
    const lessonPart = lesson ? lesson.parts[partNo - 1] : null;
    // Outside any run (test play, shared levels, puzzles, lessons): no run
    // is started or touched, nothing is saved, floor telemetry is quiet.
    const outsideRun = !!(testLevel || lesson);
    const lessonTelemetry = ctx.telemetry; // lesson.end still counts (with Share play data on)
    if (outsideRun) ctx = Object.create(ctx, { telemetry: { value: QUIET_TELEMETRY } });
    else if (!ctx.run) ctx.startRun();
    // A run on its loop screen (endless) that reaches a floor has begun it.
    // (Only reached off the usual path: the loop screen begins loops. It
    // takes the first twist offered, so the run can't stay on the gate.)
    if (!outsideRun && atGate(ctx.run)) ctx.run = beginLoop(ctx.run, loopTwists(ctx.run)[0] ?? null);
    // Likewise a Long Fold run between acts (core/acts.js): the act begins
    // (an untaken between-acts offer is passed up).
    if (!outsideRun && atActGate(ctx.run)) ctx.run = beginAct({ ...ctx.run, offer: null });
    // A test play's stand-in run: the level's spirit and fold verb (D6,
    // VL1; shown in the tray), no relics.
    const run = outsideRun ? {
      spirit: testLevel ? testLevel.spirit : null, verb: testLevel ? testLevel.verb ?? null : null, relics: [], lastFloor: null, seed: null,
    } : ctx.run;
    const loop = loopOf(run);
    const actNo = actOf(run); // Long Fold (core/acts.js), else 0
    const { setup: base, info } = lessonPart
      ? { setup: lessonSetup(lessonPart), info: { source: 'lesson', hints: [], search: false } }
      : floorSetup(floorNo, params, ctx.seed, loop, actNo);
    // A template floor at the run's floor is part of the run: its result
    // moves the run on. Dev floors get the run's relics and HP but leave
    // the run alone.
    const inRun = info.source === 'template' && run.floor === floorNo;
    // Checked twists (endless, E4: Swarm, Foil) are on only where the
    // floor was proven winnable with them (core/twistCheck.js).
    // A level's setup already has its spirit's HP and rules (core/level.js).
    const { setup, checked } = applyCheckedTwists(outsideRun ? base : floorSetupFor(run, base), inRun ? twistsOf(run) : [], info);
    let state = createFloorState(setup);
    const floorStart = state; // the floor as it began (fold history rewinds from it)
    // Run floors are saved after every action (core/save.js): the floor is
    // rebuilt from the run seed and the accepted actions are replayed.
    // Floors changed by dev overrides can't be rebuilt, so aren't saved.
    const saving = inRun && !info.overrides;
    let actionLog = [];
    let restarted = false;
    if (saving && resume) {
      ({ state, actions: actionLog, restarted } = resumeFloor(resume, state, info));
    }
    // Continued from a save: the actions replayed first, so analysis can
    // replay this session's log after them (floor.start and floor.end).
    const resumeTag = actionLog.length ? { resumedFrom: actionLog.slice() } : {};
    // Hint button presses on this floor, kept through Restart Floor and saves.
    let hintCount = restartHints ?? (resume ? savedHints(resume, info) : 0);
    let shownBoard = state.board; // what the renderer shows (lags during playback)
    let newLayout = false; // tagged "New layout" until the first action (set once the HUD exists)
    let preview = null;
    let verbMode = false; // the fold verb is armed (D5, toggleVerb)
    let ghost = null; // a lesson demo's ghost hand (render pass drawGhost)
    let queued = null; // one action pressed during playback (docs/04 input buffer)
    let lastEvents = []; // the latest action's events (a lesson's goal reads them)
    let lessonPlayer = null;
    let resetting = false; // a lesson's board reset: the playback it cuts short settles nothing

    // Telemetry: the action log replays this floor exactly (core/replay.js),
    // given the seed and the floor description in floor.start.
    const recorder = createFloorRecorder();
    const floorTag = {
      floor: floorNo,
      seed: ctx.seed,
      source: info.source,
      templateId: info.templateId || null,
      variant: info.variant || null,
      ...(info.loop ? { loop: info.loop } : {}), // endless loops (replays need only template and variant)
      ...(info.act ? { act: info.act } : {}), // Long Fold acts (likewise)
      // What the floor started with, so replays rebuild it exactly.
      loadout: {
        spirit: run.spirit, relics: run.relics.slice(), hp: setup.hp, maxHp: setup.maxHp, landings: setup.landings,
        rewinds: setup.rewinds,
        ...(run.verb ? { verb: run.verb } : {}), // the fold verb (D5); floorSetupFor drops it where VERB_OFF says
        ...(twistsOf(run).length ? { twists: twistsOf(run).slice() } : {}), // endless twists (core/twists.js)
        ...(hasChecked(run) ? { checked } : {}), // which checked twists were on (core/twistCheck.js)
      },
      ...(info.overrides ? { overrides: info.overrides } : {}),
    };
    let reported = false;
    ctx.telemetry.track('floor.start', {
      ...floorTag,
      map: info.map || null,
      attempt: info.attempt ?? null,
      checked: info.checked || null,
      size: state.board.w,
      charges: state.maxCharges,
      enemies: setup.enemies.map((e) => ({ kind: e.kind, col: e.col, row: e.row })),
      // Continued from a save: the actions replayed before this floor.end's
      // log, or that the save no longer matched and the floor started over.
      ...resumeTag,
      ...(restarted ? { restarted: true } : {}),
    });

    function persist() {
      if (!saving) return;
      // A loss the Rewind Charm can still take back is saved as play goes
      // on: the floor screen offers the charm again when it is continued.
      if (state.status === 'playing' || canTakeBack(state)) {
        ctx.saveRun({
          floor: floorNo, templateId: info.templateId, variant: info.variant, actions: actionLog, hints: hintCount,
        });
        return;
      }
      // Decided the moment the action lands, not after playback, so closing
      // the tab mid-animation can't undo a defeat (or lose a win).
      ctx.run = addHints(finishFloor(run, state), floorNo, hintCount);
      ctx.saveRun();
    }

    // Tutorial hints: one card at a time, each shown once per player.
    const seenHints = loadSeenHints();
    // The floor's hints, and its fold verb's first (D5: once per player;
    // not in a lesson, whose captions say it and whose dock the card shares).
    const verbHint = !lesson && state.rules.verb ? VERB_HINTS[state.rules.verb] : null;
    const floorHints = [...(verbHint ? [verbHint] : []), ...(info.hints || [])];
    const hintQueue = [];
    let hintShown = null;

    // The ambient loop (8b): darker on the boss floor, its phrases seeded
    // by the run seed and floor. Leaving the floor goes back to calm.
    ctx.music.setMood(moodFor({ boss: setup.enemies.some(isBoss) }), `${ctx.seed}:${floorNo}`);

    const canvas = ctx.renderer.canvas;
    const fx = createFxPlayer({ onChange: () => ctx.renderer.invalidate() });
    ctx.renderer.setFx(fx);
    const playback = createPlayback({
      fx,
      show(b) {
        shownBoard = b;
        sync();
      },
      sound: (ids) => ctx.audio.playAll(ids),
    });

    // Crease marks for the folds still in effect, rebuilt when the log grows.
    let creases = [];
    let creasesFor = -1;
    const sync = () => {
      if (creasesFor !== actionLog.length) {
        creasesFor = actionLog.length;
        creases = buildCreaseMarks(state.board, foldsInEffect(actionLog), state.rules);
      }
      ctx.renderer.setScene({
        board: shownBoard, preview, hint: hintMark, creases, traps: state.traps, compass: !!state.rules.compass, scores: state.rules.scores, ghost,
      });
      if (newLayout && actionLog.length) {
        newLayout = false;
        hud.setTag(null);
      }
      const me = playerOf(state);
      hud.setHp(me ? me.hp : 0, me ? me.maxHp : CREATURE_DEFS.player.hp);
      hud.setCharges(state.charges, state.maxCharges);
      hud.setKeys(state.keys);
      hud.setRelics(relicList);
      hud.setUndoEnabled(canUndo(state));
      if (!(state.uses.verb > 0)) verbMode = false; // spent (an undo gives it back)
      hud.setVerb({ on: verbMode, left: state.uses.verb || 0 });
      hud.setFoldStatus(preview ? foldStatusText(preview) : null, !!preview && foldStatusWarns(preview));
    };

    // The tray shows the spirit first, then the relics, then endless twists.
    const relicList = run.relics.map(relicDef);
    if (run.spirit) {
      const sp = spiritDef(run.spirit);
      relicList.unshift({ id: `spirit-${sp.id}`, name: `${sp.name} (spirit)`, text: sp.perk, glyph: sp.glyph });
    }
    // The run's fold verb (D5), after the spirit; off on some layouts.
    const verbOff = !!run.verb && isVerbId(run.verb) && !state.rules.verb && !outsideRun;
    if (isVerbId(run.verb) && (!outsideRun || testLevel)) {
      const v = verbInfo(run.verb);
      relicList.unshift({ id: `verb-${v.id}`, name: `${v.name} (fold verb${verbOff ? ', off this floor' : ''})`, text: v.perk, glyph: v.glyph });
      if (run.spirit) relicList.push(relicList.shift()); // the spirit stays first
    }
    if (inRun) {
      // A grade's burdens (D7b) read "Swarm (grade 5)": the rung that adds it.
      const burdens = runGradeTwists(run);
      for (const t of twistsOf(run).map(twistDef)) {
        const off = checked.off.includes(t.id);
        const kind = burdens.includes(t.id) ? `grade ${GRADE_TWISTS.indexOf(t.id) + 1}` : 'twist';
        relicList.push({ id: `twist-${t.id}`, name: `${t.name} (${kind}${off ? ', off this floor' : ''})`, text: t.text, glyph: t.glyph });
      }
    }
    const hud = createHud(root, {
      floor: floorNo,
      // A shared level shows its title (else "Shared level").
      // A Long Fold floor reads "Act 2 · Floor 3" (core/acts.js).
      // A lesson reads "Lesson 2 · Your first fold".
      label: lesson ? `Lesson ${lessonNumber(lesson.id)} · ${lesson.title}` : testLevel ? levelLabel() : inRun && actNo ? actLabel(actNo, floorNo) : null,
      // A phone's narrow status bar shows the lesson's title alone (H4).
      shortLabel: lesson ? lesson.title : null,
      lastFloor: inRun ? run.lastFloor : null,
      loop: inRun ? loop : 1,
      grade: inRun ? gradeOf(run) : 0,
      onMenu: () => openPause(),
      onUndo: () => play({ type: 'undo' }),
      onWait: () => play({ type: 'wait' }),
      onCancel: () => input.cancel(),
      // Quiet Spirits (an endless twist) turns the Hint button off. In a
      // lesson it replays the demo (the step search only knows the exit).
      onHint: lesson ? () => lessonPlayer?.hint() : state.rules.noHints ? null : () => askHint(),
      onConfirmFold: () => input.confirmPending(),
      onPocket: state.rules.pocket ? () => togglePocket() : null,
      onVerb: state.rules.verb ? () => toggleVerb() : null,
      verb: state.rules.verb ? verbInfo(state.rules.verb) : null,
      onReserve: (reserve) => ctx.renderer.setReserve(reserve),
    });

    // "New layout" (9g): a run floor whose template the player hasn't
    // seen before is tagged until the first action.
    newLayout = inRun && !!info.templateId && !!ctx.seeLayout?.(info.templateId);
    // A checked twist that is off here says so in the same tag (E4).
    const offNames = [...checked.off.map((id) => twistDef(id).name), ...(verbOff ? [verbInfo(run.verb).name] : [])];
    const offText = offNames.length ? `${offNames.join(' and ')} off here` : null;
    // The Fold Book (D6, FB1): what this floor shows is met; a first
    // meeting joins the tag (lessons stay quiet: their captions talk).
    const freshBook = ctx.meetBook ? ctx.meetBook(floorBookIds(state)) : [];
    const bookText = freshBook.length && !lesson ? `✦ Fold Book: ${freshBook.map(bookName).join(', ')}` : null;
    const tagText = [newLayout ? '✦ New layout' : null, bookText, offText].filter(Boolean).join(' · ');
    if (tagText) {
      newLayout = true; // cleared at the first action
      hud.setTag(tagText);
    }

    // Pocket Fold: a mode, so a drag can fold one lane or a whole half.
    let pocketMode = false;
    function togglePocket() {
      if (!state.rules.pocket || state.status !== 'playing') return;
      pocketMode = !pocketMode;
      if (pocketMode && verbMode) toggleVerb(); // one or the other: a verb never pockets
      input.cancel();
      hud.setPocket(pocketMode);
      hud.notify(pocketMode ? 'Pocket mode: a fold moves just the row or column you drag.' : 'Pocket mode off.', { info: true });
    }

    // The fold verb (D5): a mode like Pocket Fold's, for one fold; sync()
    // drops it once the floor's use is spent (verbMode is declared with
    // the other per-floor flags above).
    function toggleVerb() {
      if (!state.rules.verb || state.status !== 'playing') return;
      if (!(state.uses.verb > 0)) {
        hud.notify(REFUSALS['verb-spent'], { info: true });
        return;
      }
      verbMode = !verbMode;
      if (verbMode && pocketMode) togglePocket();
      input.cancel();
      const v = verbInfo(state.rules.verb);
      hud.setVerb({ on: verbMode, left: state.uses.verb });
      hud.notify(verbMode ? `${v.name}: ${VERB_MODE_TEXT[v.id]}` : `${v.name} off.`, { info: true });
    }
    /** The crease as the player's next fold plays it: with the verb when armed. */
    const armed = (crease) => (crease && verbMode && state.rules.verb ? { ...crease, verb: state.rules.verb } : crease);

    // Rewind Charm (once per run): back to before the latest action, from
    // the pause menu or the defeat panel. No animation: the board is simply
    // as it was.
    function takeBack() {
      if (playback.busy || !canTakeBack(state)) return;
      if (input.active) input.cancel();
      const result = act(state, { type: 'takeback' });
      if (!result.ok) {
        refuse(result.reason);
        return;
      }
      recorder.action({ type: 'takeback' }, ctx.inputSource(), { ok: true, tookTurn: false });
      ctx.telemetry.track('floor.takeback', { ...floorTag, turn: state.turn, lost: state.status === 'lost' });
      state = result.state;
      actionLog.push(encodeAction({ type: 'takeback' }));
      persist();
      shownBoard = state.board;
      preview = null;
      clearHelp();
      hud.hideOutcome();
      ctx.music.duck(false);
      input.setEnabled(boardInput());
      sync();
      hud.notify('Rewind Charm: your last turn is undone.', { info: true });
    }

    // A loss the charm can take back: ask before the run ends.
    function offerTakeBack() {
      const cause = state.outcome && state.outcome.cause;
      hud.showOutcome({
        title: 'Torn',
        text: `${cause === 'fall' ? 'You fell through the paper.' : 'Out of HP.'} Your Rewind Charm can take that turn back (once per run).`,
        actions: [
          { label: 'Rewind that turn', primary: true, onclick: takeBack },
          { label: 'Accept defeat', onclick: acceptDefeat },
        ],
      });
    }

    function acceptDefeat() {
      state = { ...state, prev: null }; // the charm is no longer on offer
      persist();
      endFloor();
    }

    // Runs one action through the turn engine, then plays its events back.
    // Logic is final before playback starts; input pressed meanwhile is
    // buffered (one action, the latest wins) and runs when playback ends.
    // Returns whether the action was taken (a lesson demo waits for its
    // playback to settle).
    function dispatch(action) {
      if (state.status !== 'playing') return false;
      if (playback.busy) {
        queued = action;
        return false;
      }
      if (input.active) input.cancel(); // a held or dragged fold was for this board
      const before = state;
      const result = act(state, action, { snapshots: true });
      const src = ctx.inputSource();
      if (!result.ok) {
        recorder.action(action, src, { ok: false, reason: result.reason });
        refuse(result.reason);
        return false;
      }
      recorder.action(action, src, { ok: true, tookTurn: action.type !== 'undo' });
      state = result.state;
      lastEvents = result.events;
      actionLog.push(encodeAction(action));
      persist();
      preview = null;
      clearHelp(); // a step shown was for the state before this action
      announce(result.events);
      queueHints({ type: 'events', events: result.events });
      input.setBusy(true);
      const endSfx = [];
      playback.play(buildClips(before.board, result.events, ctx.motion(), endSfx), state.board, settle, endSfx);
      return true;
    }

    /** The player's own actions (HUD, board, keys): while a lesson demo plays, they pause it instead. */
    function play(action) {
      if (lessonPlayer && !lessonPlayer.trying) {
        lessonPlayer.interrupt();
        return;
      }
      dispatch(action);
    }

    /** Whether the board takes the player's input (in a lesson, only while trying). */
    function boardInput() {
      return !lessonPlayer || lessonPlayer.trying;
    }

    function settle() {
      input.setBusy(false);
      sync();
      if (resetting) return;
      if (lessonPlayer) {
        // The lesson checks its goal; a part that is over takes no queued action.
        if (lessonPlayer.settled(lastEvents)) {
          queued = null;
          if (lessonPlayer.mode === 'try') lessonMissed();
          return;
        }
      } else if (state.status !== 'playing') {
        queued = null;
        endFloor();
        return;
      }
      const next = queued;
      queued = null;
      if (next) dispatch(next);
    }

    function refuse(reason) {
      queueHints({ type: 'refuse', reason });
      const text = REFUSALS[reason];
      if (text) hud.notify(text);
      if (reason === 'no-charges' || reason === 'invalid-fold') {
        fx.playShake({ reducedMotion: ctx.motion().reducedMotion });
      }
    }

    // Short HUD notes for environment events (the board shows them too).
    function announce(events) {
      for (const ev of events) {
        const text = NOTICES[ev.type] && NOTICES[ev.type](ev);
        if (text) hud.notify(text, { info: true });
      }
    }

    // Hints from a newer trigger replace the card on screen (and anything
    // still queued): the latest one is about what just happened.
    function queueHints(trigger) {
      const ids = hintsFor(floorHints, trigger, seenHints, PLAYER_ID).filter((id) => id !== hintShown);
      if (!ids.length) return;
      if (hintShown && trigger.type !== 'start') dismissHint('replaced');
      hintQueue.length = 0;
      hintQueue.push(...ids);
      showNextHint();
    }

    let hintShownAt = 0;
    function dismissHint(by) {
      ctx.telemetry.track('hint.dismiss', { ...floorTag, id: hintShown, by, ms: recorder.elapsed() - hintShownAt });
      hud.hideHint();
      hintShown = null;
    }

    function showNextHint() {
      if (hintShown || !hintQueue.length) return;
      const id = hintQueue.shift();
      const def = hintDef(id);
      hintShown = id;
      helpCard = false; // the tutorial card takes the card's place
      seenHints.add(id); // shown once, even if never dismissed
      saveSeenHints(seenHints);
      recorder.hintShown();
      hintShownAt = recorder.elapsed();
      ctx.telemetry.track('hint.show', { ...floorTag, id, turn: state.turn });
      const teach = showMeOpen() ? lessonFor(id) : null;
      hud.showHint({
        title: def.title,
        text: def.text,
        // Show me (D4): the lesson that shows this being done.
        actions: teach ? [{
          label: 'Show me',
          aria: `Show me: the ${teach.title} lesson`,
          onclick: () => {
            dismissHint('lesson');
            showMe(teach.id, 'hint');
          },
        }] : [],
        onDismiss() {
          dismissHint('player');
          showNextHint();
        },
      });
    }

    // Hint button (OPEN-QUESTIONS "Playtest round 1"): free and unlimited,
    // one level more per press. First the floor's written tip, then the
    // next step of a winning line from here (searched in a worker, and
    // reused while the player follows it), or word that the floor can't be
    // won from here. The boss floor is too big to search: tip only.
    const canSearch = info.search !== false;
    const search = createHintSearch();
    let hintLevel = 0; // highest level shown: 1 tip, 2 steps
    let line = null; // { keys, actions, clean }: the last line found
    let job = null; // { key, result, promise }: the latest search
    let hintMark = null; // the next step drawn on the board
    let helpCard = false; // the hint card shows a Hint button answer
    let gone = false;

    function askHint() {
      if (state.status !== 'playing') return;
      hintCount += 1;
      persist();
      const level = hintLevel === 0 && info.tip ? 1 : 2;
      hintLevel = Math.max(hintLevel, level);
      ctx.telemetry.track('hint.ask', { ...floorTag, level, count: hintCount, turn: state.turn });
      if (level === 1) {
        showHelp('Hint', info.tip, canSearch ? [{ label: 'Next step', onclick: askHint }] : []);
        if (canSearch) startSearch(); // ready by the time they ask for a step
      } else if (!canSearch) {
        showHelp('Hint', `${info.tip || ''} This floor is too big for step-by-step hints.`.trim());
      } else {
        showStep();
      }
    }

    function startSearch() {
      const key = stateKey(state);
      if (job && job.key === key) return job;
      const from = state;
      const j = { key, result: null, promise: null };
      j.promise = search.search({ ...from, undo: null }).then((result) => {
        if (!result) return null;
        j.result = result;
        if (result.status === 'line') line = { keys: lineKeys(from, result.actions), actions: result.actions, clean: result.clean };
        return result;
      });
      job = j;
      return j;
    }

    function showStep() {
      if (showLineStep()) return;
      const j = startSearch();
      if (j.result) {
        showOutcomeOf(j.result);
        return;
      }
      showHelp('Next step', 'Working it out…');
      j.promise.then((result) => {
        // Dropped if the player acted (or left) meanwhile.
        if (!result || gone || job !== j || stateKey(state) !== j.key) return;
        showOutcomeOf(result);
      });
    }

    /** Shows the next step of the known line, if the player is on it. */
    function showLineStep() {
      const step = nextStep(line, state);
      if (!step) return false;
      hintMark = buildHintMark(state.board, step);
      const cost = line.clean ? '' : ' Every winning line from here costs HP.';
      showHelp('Next step', `${STEP_TEXT[step.type](step)}${cost}`);
      sync();
      return true;
    }

    function showOutcomeOf(result) {
      if (result.status === 'line' && showLineStep()) return;
      const actions = [{ label: 'Restart floor', onclick: confirmRestart }];
      if (canUndo(state)) actions.unshift({ label: 'Undo', onclick: () => dispatch({ type: 'undo' }) });
      showHelp('Hint', result.status === 'stuck'
        ? 'This floor can\'t be won from here.'
        : 'The search gave up before finding a winning line. There may still be one; Undo or Restart Floor gives it an easier start.', actions);
    }

    function showHelp(title, text, actions = []) {
      if (hintShown) dismissHint('replaced');
      hintQueue.length = 0;
      helpCard = true;
      hud.showHint({ title, text, actions, onDismiss: clearHelp });
    }

    function clearHelp() {
      if (helpCard) hud.hideHint();
      helpCard = false;
      if (hintMark) {
        hintMark = null;
        sync();
      }
    }

    // Restart Floor: the floor as it started (its starting HP and charges;
    // the run only changes when a floor ends). Asks first, since it can't
    // be undone.
    let leaving = null; // floor.end outcome when this screen is left on purpose
    function confirmRestart() {
      if (lessonPlayer) {
        lessonRetry();
        return;
      }
      if (state.status !== 'playing') return;
      input.cancel();
      input.setEnabled(false);
      const close = () => {
        hud.hideOutcome();
        ctx.music.duck(false);
        input.setEnabled(boardInput());
      };
      hud.showOutcome({
        title: 'Restart floor?',
        text: 'The floor starts over as it began, with the HP and fold charges you had then.',
        actions: [
          { label: 'Keep playing', primary: true, onclick: close },
          {
            label: 'Restart floor',
            onclick: () => {
              leaving = 'restart';
              ctx.router.go('floor', { ...params, restartHints: hintCount });
            },
          },
        ],
        onEscape: close,
      });
    }

    // Pause menu (HUD Menu button, or Esc): board input pauses while it,
    // or anything opened from it, is over the board. The run autosaves
    // after every action, so Save & Quit just leaves.
    let abandoning = false;
    function openPause() {
      if (lesson) {
        openLessonPause();
        return;
      }
      if (state.status !== 'playing') return;
      input.cancel();
      input.setEnabled(false);
      ctx.music.duck(true); // until Resume or leaving the floor
      sync(); // back from a fold history peek
      const runFloor = inRun && floorNo === run.floor;
      hud.showOutcome({
        title: 'Paused',
        text: testLevel ? `${campaign ? levelLabel() : `${shared ? 'Shared level' : 'Test play'}${testLevel.title ? `: ${testLevel.title}` : ''}`}${puzzleMode && puzzlePar() ? ` · Par: ${parText(puzzlePar())}` : ''}`
          : runFloor ? `${loop > 1 ? `Loop ${loop} · ` : ''}${actNo ? `Act ${actNo} · ` : ''}Floor ${floorNo} of ${run.lastFloor}${gradeOf(run) ? ` · Grade ${gradeOf(run)}` : ''}` : `Floor ${floorNo}`,
        actions: [
          { label: 'Resume', primary: true, onclick: resumePlay },
          { label: 'Restart Floor', onclick: confirmRestart },
          canTakeBack(state) ? { label: 'Rewind Charm: take back last turn', onclick: takeBack } : null,
          { label: 'How to Play', onclick: () => hud.showSheet(howToPanel(openPause, { showMe: showMeOpen() ? (id) => showMe(id, 'howto') : null }), { onEscape: openPause }) },
          relicList.length ? { label: 'Relics', onclick: openRelics } : null,
          { label: 'Fold history', onclick: openHistory },
          { label: 'Send feedback', onclick: () => openFeedback(openPause, 'pause') },
          { label: 'Settings', onclick: openSettings },
          inRun && isCodeSeed(run.seed) ? { label: 'Challenge a friend', onclick: openChallenge } : null,
          inRun ? { label: 'Abandon Run', onclick: confirmAbandon } : null,
          testLevel && !puzzleMode ? { label: 'Back to editor', onclick: toEditor } : null,
          shared ? { label: 'Open in editor', onclick: toEditor } : null,
          campaign ? { label: 'Quit to Puzzles', onclick: toPuzzles } : null,
          shared ? { label: 'Quit to Title', onclick: toTitle } : null,
          testLevel ? null : { label: saving ? 'Save & Quit to Title' : 'Quit to Title', onclick: () => ctx.router.go('title') },
        ].filter(Boolean),
        onEscape: resumePlay,
      });
    }

    function resumePlay() {
      hud.hideOutcome();
      ctx.music.duck(false);
      input.setEnabled(boardInput());
    }

    // --- Lessons (D4) ---------------------------------------------------------

    // Show me (hint cards, How to Play): open a lesson, with a way back.
    // A saved run floor leaves as Save & Quit does (the run is saved after
    // every action) and comes back through Continue Run; a puzzle, shared
    // level or test play starts again from the same route params; a
    // lesson keeps the way back it had. An unsaved run floor (dev
    // overrides) would end its run on leaving, so it offers no link.
    const backTo = lesson ? lessonBack(params.back) : null;
    function showMeOpen() {
      return !!(lesson || saving || testLevel || !inRun);
    }

    function showMe(id, from) {
      const to = lesson ? params.back || null
        : saving ? { to: 'run' }
          : testLevel ? { to: 'floor', params: { ...params }, kind: campaign ? 'puzzle' : shared ? 'level' : 'test' }
            : null;
      playLesson(ctx, id, from, to);
    }

    /** A lesson's pause menu: the demo pauses while it shows. */
    function openLessonPause() {
      if (!live()) return;
      lessonPlayer.pause();
      input.cancel();
      input.setEnabled(false);
      ctx.music.duck(true);
      hud.showOutcome({
        title: 'Paused',
        text: `Lesson ${lessonNumber(lesson.id)}: ${lesson.title}${lesson.parts.length > 1 ? ` · Part ${partNo} of ${lesson.parts.length}` : ''}`,
        actions: [
          { label: 'Resume', primary: true, onclick: resumePlay },
          lessonPlayer.trying ? { label: 'Reset', onclick: lessonRetry } : null,
          { label: 'Watch again', onclick: () => { resumePlay(); lessonPlayer.watch(); } },
          { label: 'How to Play', onclick: () => hud.showSheet(howToPanel(openPause, { showMe: showMeOpen() ? (id) => showMe(id, 'howto') : null }), { onEscape: openPause }) },
          { label: 'Send feedback', onclick: () => openFeedback(openPause, 'pause') },
          { label: 'Settings', onclick: openSettings },
          { label: 'Lessons', onclick: toLessons },
          backTo ? { label: backTo.label, onclick: () => backTo.go(ctx) } : null,
          { label: 'Quit to Title', onclick: () => ctx.router.go('title') },
        ].filter(Boolean),
        onEscape: resumePlay,
      });
    }

    /** The lesson's board back to how the part began (no playback). */
    function resetBoard() {
      resetting = true;
      queued = null;
      playback.finish();
      resetting = false;
      if (input.active) input.cancel();
      state = floorStart;
      actionLog = [];
      creasesFor = -1;
      shownBoard = state.board;
      preview = null;
      ghost = null;
      verbMode = false;
      hud.hideOutcome();
      ctx.music.duck(false);
      sync();
    }

    function lessonRetry() {
      hud.hideOutcome();
      ctx.music.duck(false);
      lessonPlayer.retry();
    }

    function toLessons() {
      ctx.router.go('lessons', { from: lesson.id });
    }

    const lessonStarted = Date.now();
    let lessonReported = false;
    /** lesson.end, once per part: passed, or left. */
    function reportLesson(outcome) {
      if (lessonReported || !lesson) return;
      lessonReported = true;
      const { stats } = lessonPlayer;
      lessonTelemetry.track('lesson.end', {
        id: lesson.id,
        part: partNo,
        outcome,
        watched: stats.watched,
        skipped: stats.skipped,
        tries: stats.tries,
        turns: lessonPlayer.mode === 'try' || lessonPlayer.mode === 'done' ? state.turn : 0,
        ms: Date.now() - lessonStarted,
        input: ctx.inputSource(),
        from: LESSON_FROM.includes(params.from) ? params.from : 'title',
      });
    }

    /** The part's goal is met: its panel, and the lesson ticked when it was the last part. */
    function lessonPassed() {
      reportLesson('passed');
      const last = partNo === lesson.parts.length;
      if (last) {
        markLessonDone(lesson.id);
        // A run won't explain again what the player just did (D4 "Saved progress").
        if (lesson.hints.length) {
          const seen = loadSeenHints();
          for (const id of lesson.hints) seen.add(id);
          saveSeenHints(seen);
        }
      }
      const next = last ? nextLesson(lesson.id) : null;
      const n = lessonNumber(lesson.id);
      // Back from a Show me link: going back is the main way on.
      const home = last && backTo;
      const suggest = home ? '' : lesson.after === 'puzzles'
        ? ' The Puzzles are hand-made floors that use what you just learned.'
        : lesson.after === 'run' ? ' You\'ve seen it all: try a run.' : '';
      const text = last
        ? `Lesson ${n}: ${lesson.title}. ✓ Done.${next && !home ? ` Next: ${next.title}.` : ''}${suggest}`
        : `Part ${partNo} of ${lesson.parts.length} passed. Next, part ${partNo + 1}.`;
      const keep = params.back ? { back: params.back } : {};
      hud.showOutcome({
        title: last ? 'Lesson done' : 'Part done',
        text,
        actions: [
          !last ? { label: 'Next part', primary: true, onclick: () => ctx.router.go('floor', { lesson: lesson.id, part: partNo + 1, from: 'next', ...keep }) } : null,
          home ? { label: backTo.label, primary: true, onclick: () => backTo.go(ctx) } : null,
          next ? { label: 'Next lesson', primary: !home, onclick: () => ctx.router.go('floor', { lesson: next.id, part: 1, from: 'next', ...keep }) } : null,
          last && !home && lesson.after === 'puzzles' ? { label: 'Puzzles', primary: !next, onclick: () => ctx.router.go('puzzles') } : null,
          last && !home && lesson.after === 'run' ? { label: 'New Run', primary: !next, onclick: () => ctx.router.go('title') } : null,
          { label: 'Lessons', primary: last && !next && !home && !lesson.after, onclick: toLessons },
        ].filter(Boolean),
        onEscape: toLessons,
      });
    }

    /** The try can't meet the goal any more (lost, won hurt, or hurt on an unhurt part): try again. */
    function lessonMissed() {
      if (lessonPlayer.mode !== 'try' || !goalMissed(lessonPart, state, lastEvents, floorStart)) return;
      const cause = state.outcome && state.outcome.cause;
      const lost = state.status === 'lost';
      hud.showOutcome({
        title: lost ? 'Torn' : 'Not quite',
        text: lost
          ? `${cause === 'fall' ? 'You fell through the paper.' : 'Out of HP.'} It's only a lesson: try again.`
          : state.status === 'playing' ? `Ouch: that cost HP. ${lessonPart.try}` : `Close! ${lessonPart.try}`,
        actions: [
          { label: 'Try again', primary: true, onclick: lessonRetry },
          { label: 'Watch again', onclick: () => { hud.hideOutcome(); lessonPlayer.watch(); } },
          { label: 'Lessons', onclick: toLessons },
        ],
        onEscape: lessonRetry,
      });
    }

    function openSettings() {
      const back = () => {
        // "Show tutorial hints again" may have cleared the seen list.
        seenHints.clear();
        for (const id of loadSeenHints()) seenHints.add(id);
        openPause();
      };
      const saveCode = () => hud.showSheet(saveCodePanel(ctx, { onBack: openSettings, canLoad: false }), { onEscape: openSettings });
      const whatsNew = () => {
        hud.showSheet(whatsNewPanel(openSettings, ctx.seenVersion), { onEscape: openSettings });
        ctx.markWhatsNewSeen();
      };
      const feedback = () => openFeedback(openSettings, 'settings');
      const privacy = () => hud.showSheet(privacyPanel(openSettings), { onEscape: openSettings });
      hud.showSheet(settingsPanel(ctx, back, {
        saveCode, whatsNew, feedback, privacy,
      }), { onEscape: back });
    }

    // Send feedback (9j) over the board, tagged with this floor; Privacy
    // opens over it and comes back (the draft is kept).
    function openFeedback(back, from) {
      const reopen = () => openFeedback(back, from);
      hud.showSheet(feedbackPanel(ctx, {
        onBack: back,
        onPrivacy: () => hud.showSheet(privacyPanel(reopen), { onEscape: reopen }),
        from,
        context: feedbackContext(floorTag, state.turn),
      }), { onEscape: back });
    }

    function openChallenge() {
      hud.showSheet(challengePanel(ctx, run.seed, openPause, gradeOf(run)), { onEscape: openPause });
    }

    // Relics (PR 59): the spirit's perk and each owned relic, readable on
    // touch and keyboard (the HUD chips only show their text on hover).
    function openRelics() {
      hud.showSheet(relicsPanel(relicList, openPause), { onEscape: openPause });
    }

    // Fold history (OPEN-QUESTIONS "Playtest round 1"): the folds still in
    // effect, numbered like their crease marks. A row peeks at the board
    // as it was just before that fold, with the paper it moved shown by the
    // fold preview; "Rewind to here" goes back there. Rewinding is free
    // (Restart Floor plus the same moves does the same) and keeps the Hint
    // count. Back / Esc: peek → list → pause menu.
    function openHistory() {
      queued = null;
      playback.finish(); // its last frame would replace the peek's board
      sync();
      const folds = foldsInEffect(actionLog);
      const rows = folds.map((f) => {
        const text = foldText(state.board, f.fold);
        return el('li', {},
          el('button', {
            class: 'btn setting-row history-row', type: 'button', onclick: () => peekFold(f), 'aria-label': `Fold ${f.n}: ${text}`,
          },
          el('span', { class: 'history-tag', 'aria-hidden': 'true', text: String(f.n) }),
          el('span', { class: 'setting-text' },
            el('span', { class: 'setting-label', text: `Fold ${f.n}` }),
            el('span', { class: 'setting-note', text }))));
      });
      hud.showSheet(el('div', { class: 'menu settings history' },
        el('h2', { class: 'outcome-title', text: 'Fold history' }),
        folds.length
          ? el('p', { class: 'subtitle', text: 'Folds still in effect. Numbers match the square tags on the paper. Tap one to see the board before it.' })
          : null,
        folds.length
          ? el('ol', { class: 'history-list' }, rows)
          : el('p', { class: 'history-empty', text: 'No folds yet. Each fold you make shows up here, numbered like its crease on the paper.' }),
        el('div', { class: 'menu-buttons' },
          el('button', { class: 'btn btn-primary', type: 'button', onclick: openPause }, 'Back'),
        ),
      ), { onEscape: openPause });
    }

    /** The board just before fold `f`, with the paper it moved. */
    function peekFold(f) {
      const before = rewindTo(floorStart, actionLog, f.at);
      if (!before) return;
      const was = before.state;
      ctx.renderer.setScene({
        board: was.board,
        preview: foldPreview(was, f.fold),
        hint: null,
        creases: buildCreaseMarks(was.board, foldsInEffect(before.actions), was.rules),
        traps: was.traps,
        compass: !!was.rules.compass,
        scores: was.rules.scores,
      });
      // The meters show the floor as it was then, too.
      const me = playerOf(was);
      hud.setHp(me ? me.hp : 0, me ? me.maxHp : CREATURE_DEFS.player.hp);
      hud.setCharges(was.charges, was.maxCharges);
      hud.setKeys(was.keys);
      hud.showPeek({
        title: `Before fold ${f.n}`,
        text: `${foldText(was.board, f.fold)}. The outlined paper is what it moved.`,
        actions: [
          { label: 'Rewind to here', primary: true, onclick: () => rewindFold(f, before) },
          { label: 'Back', onclick: openHistory },
        ],
        onEscape: openHistory,
      });
    }

    function rewindFold(f, before) {
      if (state.status !== 'playing') return;
      const to = f.at;
      state = before.state;
      actionLog = before.actions;
      creasesFor = -1;
      shownBoard = state.board;
      preview = null;
      recorder.action({ type: 'rewind', to }, ctx.inputSource(), { ok: true });
      ctx.telemetry.track('floor.rewind', { ...floorTag, fold: f.n, to, turn: state.turn });
      persist();
      clearHelp();
      resumePlay();
      sync();
      hud.notify(`Rewound to before fold ${f.n}.`, { info: true });
    }

    function confirmAbandon() {
      hud.showOutcome({
        title: 'Abandon run?',
        text: 'The run ends here and its save is deleted. This can\'t be undone.',
        actions: [
          { label: 'Keep my run', primary: true, onclick: openPause },
          {
            label: 'Abandon run',
            onclick: () => {
              leaving = 'abandoned';
              abandoning = true;
              ctx.router.go('title');
            },
          },
        ],
        onEscape: openPause,
      });
    }

    /** floor.end, once per floor: won, lost, or abandoned (left mid-floor). */
    function report(outcome) {
      if (reported) return;
      reported = true;
      const me = playerOf(state);
      ctx.telemetry.track('floor.end', {
        ...floorTag,
        outcome,
        cause: (state.outcome && state.outcome.cause) || null,
        turn: state.turn,
        chargesLeft: state.charges,
        keys: state.keys,
        hp: me ? me.hp : 0,
        ...resumeTag,
        ...recorder.summary(),
      });
      ctx.telemetry.flush(); // a floor is a natural checkpoint
    }

    function endFloor() {
      input.setEnabled(false);
      if (lessonPlayer) return; // the lesson player ends a lesson's floor
      hud.hideHint();
      if (state.status === 'lost' && canTakeBack(state)) {
        offerTakeBack();
        return;
      }
      const cause = state.outcome && state.outcome.cause;
      report(state.status === 'won' ? 'won' : 'lost');
      if (inRun) {
        if (!saving) ctx.run = addHints(finishFloor(run, state), floorNo, hintCount); // else persist() did
        ctx.tallyBook?.(state.foldKillsBy); // the Fold Book's tallies (D6, FB2): run floors only
        // Cleared with more to come: the relic offer replaces the panel.
        if (ctx.run.offer) ctx.router.go('offer', params);
        else hud.showOutcome(runPanel(ctx, ctx.run, floorNo, params));
        return;
      }
      if (state.status === 'won') {
        hud.showOutcome(testLevel ? testWonPanel() : devVictoryPanel(ctx, params));
        return;
      }
      hud.showOutcome({
        title: 'Torn',
        text: cause === 'fall' ? 'You fell through the paper.' : 'Out of HP.',
        actions: [
          { label: 'Retry', primary: true, onclick: () => ctx.router.go('floor', params) },
          shared ? { label: 'Open in editor', onclick: toEditor } : null,
          campaign ? { label: 'Puzzles', onclick: toPuzzles } : null,
          testLevel && !campaign ? { label: shared ? 'Title' : 'Back to editor', onclick: shared ? toTitle : toEditor } : null,
          testLevel ? null : { label: 'Menu', onclick: () => ctx.router.go('title') },
        ].filter(Boolean),
        onEscape: testLevel ? (campaign ? toPuzzles : shared ? toTitle : toEditor) : null,
      });
    }

    // Test play: back to the editor, the level as it was (ui/editor.js
    // keeps it, with its undo history). A shared level: copied into the
    // editor as a new saved level (Open in editor).
    function toEditor() {
      if (!shared) {
        ctx.router.go('editor');
        return;
      }
      ctx.clearLevelLink();
      editLevel(ctx, testLevel);
    }

    function toTitle() {
      ctx.clearLevelLink();
      ctx.router.go('title');
    }

    /** Puzzle mode's par (the proof line's), or null for a shared level without one. */
    function puzzlePar() {
      if (campaign) return campaign.par;
      const check = testLevel.line ? checkLine(testLevel) : null;
      return check && check.won ? check.par : null;
    }

    function toPuzzles() {
      ctx.router.go('puzzles', { from: campaign.from || campaign.id });
    }

    /** The HUD's name for a level's play: "1-3 · Title", a shared level's title, or "Test play". */
    function levelLabel() {
      if (campaign) return campaign.name;
      return shared ? testLevel.title || 'Shared level' : 'Test play';
    }

    /**
     * Puzzle mode's win (L4): the stars, recorded in the meta, as a panel
     * body: the three goals in words, each marked ✓ or ✗, and the best so far.
     */
    function starsPanel(play, par) {
      const before = starCount(puzzleRecord(ctx.meta, puzzleKey(testLevel)).stars);
      const { stars, total } = ctx.recordPuzzle(testLevel, play, par);
      const now = starCount(stars);
      const lines = starLines(play, par).map((l) => `${l.met ? '✓' : '✗'} ${l.text}`);
      const best = total > now ? ` Best: ${starMarks(total)} ${total} of 3.` : '';
      const gained = total > before && before > 0 ? ' New best!' : '';
      return `${starMarks(now)} ${now} of 3 stars.${gained} ${lines.join(' · ')}.${best}${potdToday ? streakNote() : ''}`;
    }

    /** The streak line after today's Puzzle of the Day is cleared (P1). */
    function streakNote() {
      const { counted, streak } = ctx.recordPotdDay(params.date);
      const n = streak.current;
      const record = counted && n > 1 && n === streak.best ? ' Your best yet!' : '';
      return ` Puzzle of the Day streak: ${streakText(n)}.${record}`;
    }

    function testWonPanel() {
      const folds = actionLog.filter((code) => code[0] === 'f').length;
      const text = `You found the way out in ${state.turn} ${state.turn === 1 ? 'turn' : 'turns'} with ${folds} ${folds === 1 ? 'fold' : 'folds'}.`;
      if (campaign) {
        const next = nextCampaignEntry(campaign.id);
        return {
          title: 'Puzzle cleared',
          text: starsPanel({ folds, turns: state.turn }, campaign.par),
          actions: [
            next ? { label: `Next: ${next.number}`, primary: true, onclick: () => playPuzzle(ctx, next) } : null,
            { label: 'Play again', primary: !next, onclick: () => ctx.router.go('floor', params) },
            { label: 'Puzzles', onclick: toPuzzles },
          ].filter(Boolean),
          onEscape: toPuzzles,
        };
      }
      if (shared) {
        const par = puzzlePar();
        return {
          title: 'Level cleared',
          text: `${starsPanel({ folds, turns: state.turn }, par)}${par ? '' : ` ${text}`}`,
          actions: [
            { label: 'Play again', primary: true, onclick: () => ctx.router.go('floor', params) },
            { label: 'Open in editor', onclick: toEditor },
            { label: 'Title', onclick: toTitle },
          ],
          onEscape: toTitle,
        };
      }
      return {
        title: 'Level cleared',
        text,
        actions: [
          { label: 'Back to editor', primary: true, onclick: toEditor },
          { label: 'Play again', onclick: () => ctx.router.go('floor', params) },
        ],
        onEscape: toEditor,
      };
    }

    const input = createFoldInput({
      canvas,
      getLayout: () => ctx.renderer.layout,
      getBoard: () => state.board,
      // Live scores (B1): the Grand Mantis's cuts snap and step like scores.
      // A pleat (D5) is straight only: diagonals are off while it is armed.
      foldOptions: () => (verbMode && state.rules.verb === 'pleat'
        ? { diagonal: false, pocket: false, scores: straightScores(liveScores(state)) }
        : { diagonal: !!state.rules.diagonal, pocket: pocketMode, scores: liveScores(state) }),
      confirmFolds: () => ctx.settings.confirmFolds === 'on',
      isValid: (crease) => !!foldPreview(state, armed(crease))?.ok,
      onVerb: state.rules.verb ? () => toggleVerb() : null,
      onPending: (on) => hud.setFoldPending(on),
      onPreview(drag) {
        const crease = armed(drag);
        recorder.preview(crease);
        preview = crease ? foldPreview(state, crease) : null;
        sync();
      },
      onConfirm(drag) {
        const crease = armed(drag);
        const pv = foldPreview(state, crease);
        recorder.foldAttempt();
        if (!pv || !pv.ok) {
          const reason = pv ? pv.reasons[0]?.code || 'invalid-fold' : 'invalid-fold';
          recorder.action({ type: 'fold', fold: crease }, ctx.inputSource(), { ok: false, reason });
          if (pv && ['no-charges', 'buried', 'verb-spent'].includes(pv.reasons[0]?.code)) hud.notify(REFUSALS[pv.reasons[0].code]);
          return false;
        }
        preview = null;
        play({ type: 'fold', fold: crease });
        return true;
      },
      onInvalid() {
        fx.playShake({ reducedMotion: ctx.motion().reducedMotion });
      },
      onUndo: () => play({ type: 'undo' }),
      onWait: () => play({ type: 'wait' }),
      onHint: lesson ? () => lessonPlayer?.hint() : state.rules.noHints ? null : () => askHint(),
      onRestart: () => confirmRestart(),
      onPocket: () => togglePocket(),
      onMove: (dir) => play({ type: 'move', dir }),
      onTap(cell) {
        // Tap an adjacent tile to step (or bump) there. Measured from where
        // the player will be once any running playback is done.
        const me = findCreature(state.board, PLAYER_ID);
        const dir = me && dirToward(me, cell);
        if (dir) play({ type: 'move', dir });
      },
    });

    // Esc opens the pause menu, once a fold preview has had its turn to
    // cancel (input.js marks the key handled). Open panels handle their
    // own Esc while focus is in them; this covers focus elsewhere.
    // A lesson pauses while its demo plays or ends, and while a try goes on.
    const live = () => (lessonPlayer
      ? lessonPlayer.mode === 'watch' || lessonPlayer.mode === 'ended' || (lessonPlayer.mode === 'try' && state.status === 'playing')
      : state.status === 'playing');
    const onEscape = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.repeat) return;
      if (hud.overlayShown) {
        if (live()) {
          e.preventDefault();
          openPause();
        }
        return;
      }
      if (!live() || input.active) return;
      e.preventDefault();
      openPause();
    };
    window.addEventListener('keydown', onEscape);

    if (lesson) {
      lessonPlayer = createLessonPlayer({
        hud,
        part: lessonPart,
        partNo,
        parts: lesson.parts.length,
        lessonTitle: lesson.title,
        motion: () => ctx.motion(),
        inputSource: () => ctx.inputSource(),
        hooks: {
          canvas,
          state: () => state,
          start: () => floorStart,
          reset: resetBoard,
          dispatch,
          preview(crease) {
            preview = crease ? foldPreview(state, crease) : null;
            sync();
          },
          ghost(g) {
            ghost = g;
            sync();
          },
          inputEnabled: (on) => input.setEnabled(on && !hud.overlayShown),
          pressButton: (id, ms) => hud.pressButton(id, ms),
          // A demo's verb fold arms the verb as its button would (V3).
          armVerb(on) {
            verbMode = !!on && !!state.rules.verb && state.uses.verb > 0;
            sync();
          },
        },
        onPassed: lessonPassed,
      });
    }
    sync();
    persist();
    if (lessonPlayer) lessonPlayer.start();
    else if (state.status === 'lost') endFloor(); // continued on a loss the charm can take back
    else if (restartHints != null) hud.notify('Floor restarted.', { info: true });
    else if (actionLog.length) hud.notify('Run continued where you left off.', { info: true });
    else if (restarted) hud.notify('This floor changed in an update, so it starts over.', { info: true });
    else if (puzzleMode && puzzlePar()) hud.notify(`Par: ${parText(puzzlePar())}`, { info: true, ms: 3200 });
    queueHints({ type: 'start' });
    return () => {
      // Leaving a saved floor mid-play keeps the run: Continue Run on the
      // title screen picks it up. An unsaved one (dev overrides) ends it.
      const keep = saving && (state.status === 'playing' || canTakeBack(state));
      report(leaving || (keep ? 'left' : 'abandoned'));
      if (lessonPlayer) {
        reportLesson('left');
        lessonPlayer.destroy();
      }
      gone = true;
      window.removeEventListener('keydown', onEscape);
      search.destroy();
      if ((abandoning || !keep) && inRun && state.status === 'playing' && ctx.run === run) ctx.endRun('abandoned');
      playback.finish();
      fx.destroy();
      ctx.renderer.setFx(null);
      input.destroy();
      hud.destroy();
      ctx.music.duck(false);
      ctx.music.setMood('calm');
    };
  },
};

/** The pause menu's Relics sheet: `list` as the HUD tray has it (spirit first). */
export function relicsPanel(list, onBack) {
  return el('div', { class: 'menu settings history' },
    el('h2', { class: 'outcome-title', text: 'Relics' }),
    el('ul', { class: 'history-list' }, list.map((r) => el('li', { class: 'relic-row' },
      el('span', { class: 'history-tag', 'aria-hidden': 'true', text: r.glyph || '' }),
      el('span', { class: 'setting-text' },
        el('span', { class: 'setting-label', text: r.name }),
        el('span', { class: 'setting-note', text: r.text }))))),
    el('div', { class: 'menu-buttons' },
      el('button', { class: 'btn btn-primary', type: 'button', onclick: onBack }, 'Back'),
    ));
}

/** The Hint button's words for a step (the board shows it too). */
const STEP_TEXT = {
  fold: (a) => (a.fold.pocket != null
    ? 'Turn on Pocket mode, then fold along the dashed line: drag across it the way the arrow points, on the lane it marks.'
    : a.fold.verb
      ? `Press ${verbInfo(a.fold.verb).name} (V), then fold along the dashed line: drag across it the way the arrow points.`
      : 'Fold along the dashed line: drag across it the way the arrow points.'),
  move: (a) => `Move ${a.dir} (follow the arrow).`,
  wait: () => 'Wait a turn (Wait, or Space).',
};

/** Why an action was refused, for the HUD (null = say nothing). */
const REFUSALS = {
  blocked: 'A wall blocks the way.',
  locked: 'Locked. Find a key, or fold one onto the lock.',
  'gate-closed': 'The gate is shut. Something must hold its plate.',
  edge: null,
  pinned: 'Pinned under paper. Undo the fold to get free.',
  'no-charges': 'No fold charges left.',
  'no-diagonal': 'Diagonal creases are locked.',
  'no-pocket': 'Pocket folds need the Pocket Fold relic.',
  'no-lift': 'Foil: folded flaps can\'t be lifted back.',
  'not-scored': 'Card: fold only along a scored (dashed) line.',
  'no-verb': null,
  'verb-spent': 'Your fold verb is used up on this floor (Undo gives it back).',
  buried: 'That would fold you under the paper.',
  'no-rewind': 'Nothing to take back.',
  'no-undo': 'Nothing to undo.',
  'invalid-fold': null,
};

/** What an armed fold verb does, for its HUD note (D5). */
const VERB_MODE_TEXT = {
  tuck: 'your next fold slides under the other side.',
  flip: 'your next fold lands each stack upside down.',
  pleat: 'your next fold shifts its side one step across the crease.',
};

/** Card's scores without the diagonals (a pleat folds straight lines only), or null. */
function straightScores(scores) {
  return scores ? scores.filter((k) => k[0] === 'v' || k[0] === 'h') : null;
}

/** HUD notes per event type (null = say nothing). */
const NOTICES = {
  pickup: () => 'Got a key.',
  unlock: (ev) => (ev.by === 'fold' ? 'The key opens the lock.' : ev.by === 'master-key' ? 'Master Key: the lock opens.' : 'Unlocked.'),
  gate: (ev) => (ev.open ? 'A gate opens.' : 'A gate closes.'),
  refund: () => 'Recycled Crease: charge refunded.',
  echo: () => 'Echo Fold: the enemies hold still. Go again.',
  spike: () => 'Crease Trap: an enemy steps on the spikes.',
  tape: () => 'Sticky Tape: they stay stuck for 2 turns.',
  block: (ev) => (ev.id !== PLAYER_ID ? null : BLOCK_NOTES[ev.by] || null),
  catch: () => 'Soft Landing: you catch yourself at the edge.',
  swat: () => 'The Crane\'s fold swats you aside.',
  fizzle: () => 'The Crane\'s fold fizzles.',
  flee: (ev) => (ev.creature && ev.creature.kind === 'mantis' ? 'The Mantis cuts itself free and leaps away.' : 'The Crane takes flight.'),
  // The Grand Mantis (B1).
  tear: () => 'The cut tears through the Mantis.',
  parry: () => 'The Mantis parries your bump.',
  smooth: (ev) => (ev.cap ? 'Its oldest cut heals.' : 'The Mantis smooths a cut away.'),
};

const BLOCK_NOTES = {
  guard: 'Folded Shield: hit negated.',
  ward: 'Laminate: hit ignored.',
  wax: 'Wax Coat: the sting slides off.',
};

/** Fold preview for the HUD and board, including the charge check. */
function foldPreview(state, crease) {
  const pv = buildFoldPreview(state.board, crease);
  if (!pv) return null;
  const check = foldCheck(state, crease);
  const slides = check.ok ? slidePreview(state, crease) : [];
  const scout = check.ok && state.rules.scout ? scoutPreview(state, crease) : [];
  const boss = check.ok ? bossForecast(state, { type: 'fold', fold: crease }) : null;
  return { ...pv, ok: check.ok, reasons: check.ok === pv.ok ? pv.reasons : check.reasons, slides, scout, boss };
}

/** What the boss will then do (bossForecast), for the fold status. */
const BOSS_FORECAST = {
  dropped: 'drops the Crane through a void',
  pinned: 'pins the Crane, cancelling its fold',
  swat: 'the Crane\'s fold will swat you',
  fizzle: 'the Crane\'s fold will fizzle',
  miss: 'the Crane\'s fold will miss you',
  // The Grand Mantis (B1).
  tear: 'cuts the Mantis',
  held: 'pins the Mantis, cancelling its slash',
  slice: 'the Mantis slices through',
  slash: 'its slash will hit you',
  dodge: 'its slash will miss you',
};

function foldStatusText(pv) {
  const text = baseFoldStatus(pv);
  const boss = pv.ok && BOSS_FORECAST[pv.boss];
  return boss ? `${text}; ${boss}` : text;
}

/** Whether the fold status reads as a warning. */
function foldStatusWarns(pv) {
  return !pv.ok || pv.player === 'drop' || pv.boss === 'swat' || pv.boss === 'slash';
}

function baseFoldStatus(pv) {
  if (!pv.ok) {
    if (pv.reasons[0]?.code === 'no-charges') return 'No fold charges left';
    if (pv.reasons[0]?.code === 'no-lift') return 'Foil: flaps can\'t be lifted back';
    if (pv.reasons[0]?.code === 'not-scored') return 'Card: fold only on a scored line';
    if (pv.reasons[0]?.code === 'no-diagonal') return 'Diagonal creases are locked';
    if (pv.reasons.some((r) => r.code === 'heavy')) return 'Too heavy: a Card Brute can\'t be pinned';
    const n = pv.reasons.filter((r) => r.code === 'stack-overflow').length;
    return `Too tall: ${n} stack${n === 1 ? '' : 's'} over ${pv.reasons[0]?.max ?? 3}`;
  }
  if (pv.player === 'drop') return 'Warning: a void lands on you';
  if (pv.player === 'pin') return 'Warning: this pins you';
  if (pv.unlocks) return pv.unlocks > 1 ? `Ready: opens ${pv.unlocks} locks` : 'Ready: opens a lock';
  return 'Ready to fold';
}

const DEV_MITES = 2;

/** Where a lesson was opened from (lesson.end `from`): the title's Tutorial, the first-launch offer, a hint card's or How to Play's Show me, or the previous part's panel. */
const LESSON_FROM = Object.freeze(['title', 'offer', 'hint', 'howto', 'next']);

/** Telemetry for a level's test play: it isn't a game floor, so nothing is recorded. */
const QUIET_TELEMETRY = Object.freeze({ track: () => false, flush() {} });

/** Whether a run holds a checked twist (its floors' loadouts record which were on). */
function hasChecked(run) {
  return twistsOf(run).some((id) => CHECKED_TWISTS.includes(id));
}

/**
 * The floor to play: a seeded template floor (core/floors.js; an endless
 * loop's pick from core/endless.js past loop 1; a Long Fold act's from
 * core/acts.js when `act` is set), unless a dev
 * param (`?map=`, `?size=`, `?demo=1`) asks for a dev floor. Returns
 * { setup, info }: createFloorState() options and a plain description
 * (info.source is 'template' or 'dev').
 */
function floorSetup(floorNo, params, seed, loop = 1, act = 0) {
  if (params.level) {
    const setup = levelSetup(params.level);
    return { setup, info: { source: 'level', hints: [...materialHints(materialOf(params.level)), ...boardHints(setup.board, setup.enemies)] } };
  }
  if (params.map || params.size || params.demo || !templateFloors().includes(floorNo)) {
    return { setup: devFloor(params, seed), info: { source: 'dev', map: params.map || (params.size || params.demo ? 'open' : 'sandbox'), hints: [] } };
  }
  const { setup, info } = act && floorNo <= ACT_LENGTH ? actFloor(floorNo, seed, act) : loopFloor(floorNo, seed, loop);
  // Dev overrides change the floor, so telemetry flags them (replays skip).
  const overrides = {};
  if (Number.isInteger(params.charges)) overrides.charges = params.charges;
  if (Number.isInteger(params.mites)) overrides.mites = params.mites;
  const charges = overrides.charges ?? setup.charges;
  const enemies = overrides.mites != null ? setup.enemies.slice(0, overrides.mites) : setup.enemies;
  const tagged = Object.keys(overrides).length ? { overrides } : {};
  return { setup: { ...setup, charges, enemies }, info: { ...info, ...tagged, source: 'template' } };
}

/** Dev floors (?map=, ?size=, ?demo=1): play again or leave. */
function devVictoryPanel(ctx, params) {
  return {
    title: 'Floor cleared',
    text: 'You found the way out.',
    actions: [
      { label: 'Play again', primary: true, onclick: () => ctx.router.go('floor', params) },
      { label: 'Menu', onclick: () => ctx.router.go('title') },
    ],
  };
}

/**
 * End-of-floor panel for a run floor, given the run after finishFloor():
 * on to the next floor, or (the run over, won or lost) a short panel
 * that leads to the run summary. Ends the run (and reports run.end) when
 * it is over.
 */
function runPanel(ctx, run, floorNo, params) {
  const menu = { label: 'Menu', onclick: () => ctx.router.go('title') };
  const relics = run.relics.length ? ` Relics: ${run.relics.map((id) => relicDef(id).name).join(', ')}.` : '';
  if (atGate(run)) {
    // Endless: the Crane beaten again; the next loop waits on its screen.
    return {
      title: 'The Crane falls again',
      text: `+${SCRAP_RATES.boss} paper scraps when the run ends. Loop ${run.endless.loop} is next. HP ${run.hp}/${run.maxHp}.`,
      actions: [{ label: `On to loop ${run.endless.loop}`, primary: true, onclick: () => ctx.router.go('loop') }, menu],
    };
  }
  if (run.status === 'playing') {
    return {
      title: `Floor ${floorNo} cleared`,
      text: `${run.clean ? `${cleanText()} ` : ''}The stairs fold down to floor ${run.floor}. HP ${run.hp}/${run.maxHp}.${relics}`,
      actions: [{ label: 'Next floor', primary: true, onclick: () => ctx.router.go('floor', { ...params, floor: run.floor }) }, menu],
    };
  }
  ctx.endRun(run.status);
  // A short panel over the final board, then the full summary screen.
  const summary = runSummary(run);
  return {
    title: summary.title,
    text: summary.text,
    actions: [{ label: 'Run summary', primary: true, onclick: () => ctx.router.go('summary') }],
  };
}

/**
 * createFloorState() options for a dev floor.
 * `?size=` or `?demo=1` gives the old open board with scattered Mites (no
 * exit); otherwise a hand-made map from DEV_MAPS (`?map=`, default sandbox).
 * `?charges=` and `?mites=` override either.
 */
function devFloor(params, seed) {
  const charges = Number.isInteger(params.charges) ? params.charges : null;
  if (!params.size && !params.demo) {
    const map = DEV_MAPS[params.map] || DEV_MAPS.sandbox;
    const parsed = parseMap(map.rows);
    const enemies = Number.isInteger(params.mites) ? parsed.enemies.slice(0, params.mites) : parsed.enemies;
    return { ...parsed, enemies, charges: charges ?? map.charges };
  }
  const size = clampSize(Number(params.size) || 5);
  const board = params.demo ? demoBoard(size, seed) : createBoard(size, size);
  const mites = Number.isInteger(params.mites) ? params.mites : DEV_MITES;
  const player = defaultStart(board);
  const enemies = scatterEnemies(board, fork(createRng(seed), 'enemies'), { kind: 'mite', count: mites, avoid: player });
  return { board, player, enemies, charges: charges ?? DEFAULT_FOLD_CHARGES };
}

function clampSize(n) {
  return Math.min(8, Math.max(5, Math.round(n)));
}

/** Dev-only seeded layout exercising every tile painter and layer stacking. */
function demoBoard(size, seed) {
  const rng = fork(createRng(seed), 'demo');
  const board = createBoard(size, size, () => {
    const roll = nextInt(rng, 0, 10);
    return roll === 0 ? TILE.WALL : roll === 1 ? TILE.VOID : TILE.FLOOR;
  });
  for (const cell of board.cells) {
    if (chance(rng, 0.15)) cell.layers.push({ ...cell.layers[0], tile: TILE.FLOOR });
  }
  return board;
}
