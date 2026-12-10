// Run summary (docs/04 screen 5, Phase 6c): what the summary screen shows
// for a run that is over, won or lost. Pure: the screen only lays it out.
//
// Rows (user's choice, 6c): spirit, floors cleared, HP, relics, seed;
// paper scraps (7a) when the screen passes them in, and (7b) the unlocks
// the banked scraps just made affordable; (7d) for a daily run, its day
// and whether it was the scored run or practice.

import { BOSS_FLOOR } from './run.js';
import { relicDef } from './relics.js';
import { spiritDef } from './spirits.js';
import { VERBS } from './verbs.js';
import { shopKind } from './unlocks.js';
import { dailyLabel } from './daily.js';
import { endlessReach, loopLabel } from './endless.js';
import { twistsOf, twistDef } from './twists.js';
import { gradeOf, runGradeTwists } from './grades.js';
import { isLongRun, runFloors, ACT_COUNT } from './acts.js';

/** How a lost run ended, by the floor's defeat cause (core/turn.js). */
const LOSS_TEXT = {
  fall: (floor) => `You fell through the paper on floor ${floor}.`,
  hp: (floor) => `Out of HP on floor ${floor}.`,
};

/**
 * The summary of a run that is over (status 'won' or 'lost'):
 * { outcome, title, text, rows: [{ id, label, value, items? }] }.
 * `items` (relics, scraps) is a list of lines; `value` is its short form.
 * `scraps` is ctx.lastScraps ({ earned (core/scraps.js runScraps), total,
 * banked, affordable? (core/unlocks.js shop items) }), or null for no
 * scraps row.
 */
export function runSummary(run, scraps = null) {
  if (run.endless) return endlessSummary(run, scraps);
  const won = run.status === 'won';
  const long = isLongRun(run);
  const boss = run.lastFloor === BOSS_FLOOR;
  let title;
  let text;
  if (long) {
    // Long Fold (core/acts.js): acts 1-2 end on the Crane, act 3 on the
    // Grand Mantis (B1).
    title = won ? 'The Long Fold is done' : 'Torn';
    const say = LOSS_TEXT[run.cause] || ((floor) => `The run ended on floor ${floor}.`);
    text = won ? 'You folded through all three acts and cut the Grand Mantis down. The run is won.'
      : say(`${run.floor} of act ${run.act.act}`);
  } else if (won) {
    title = boss ? 'The Crane falls' : 'Run complete';
    text = boss
      ? 'You folded the Great Crane out of the sky. The run is won.'
      : `You cleared all ${run.lastFloor} floors. The run is won.`;
  } else {
    title = 'Torn';
    const say = LOSS_TEXT[run.cause] || ((floor) => `The run ended on floor ${floor}.`);
    text = `${say(run.floor)}${boss && run.floor === BOSS_FLOOR ? ' The Great Crane holds its roost.' : ''}`;
  }
  const spirit = run.spirit ? spiritDef(run.spirit) : null;
  const relics = run.relics.map((id) => relicDef(id).name);
  return {
    outcome: won ? 'won' : 'lost',
    title,
    text,
    rows: [
      ...(run.daily ? [{ id: 'daily', label: 'Daily', value: `${dailyLabel(run.daily)} · ${run.practice ? 'practice' : 'scored run'}` }] : []),
      ...(long ? [{ id: 'act', label: 'Long Fold', value: won ? `All ${ACT_COUNT} acts` : `Act ${run.act.act} of ${ACT_COUNT}` }] : []),
      { id: 'spirit', label: 'Spirit', value: spirit ? `${spirit.glyph} ${spirit.name}` : 'None' },
      ...verbRow(run),
      ...gradeRow(run),
      { id: 'floors', label: 'Floors cleared', value: `${run.cleared} / ${runFloors(run)}` },
      { id: 'hp', label: 'HP', value: `${won ? run.hp : 0} / ${run.maxHp}` },
      { id: 'relics', label: 'Relics', value: relics.length ? String(relics.length) : 'None', items: relics },
      ...(scraps ? [scrapsRow(scraps)] : []),
      ...(scraps && scraps.affordable && scraps.affordable.length ? [unlocksRow(scraps.affordable)] : []),
      // The first Crane win opens Long Fold (3.0.0; main.js endRun sets it).
      ...(scraps && scraps.longFold ? [{ id: 'opened', label: 'Now open', value: 'Long Fold, on the title screen: three acts, on paper, foil and card' }] : []),
      // A win that opens the next grade (D7b; main.js endRun sets it).
      ...(scraps && scraps.gradeOpened ? [{ id: 'grade-opened', label: 'Now open', value: `Grade ${scraps.gradeOpened} is open: pick it on the spirit screen` }] : []),
      { id: 'seed', label: 'Seed', value: run.seed },
    ],
  };
}

// The run's fold verb (D5), when it carried one.
function verbRow(run) {
  const verb = run.verb && VERBS[run.verb];
  return verb ? [{ id: 'verb', label: 'Fold verb', value: `${verb.glyph} ${verb.name}` }] : [];
}

// The run's grade (D7b), when it had one: "3: Brittle Paper, Lean Offers, Quiet Spirits".
function gradeRow(run) {
  const g = gradeOf(run);
  if (!g) return [];
  const burdens = runGradeTwists(run).map((id) => twistDef(id).name);
  return [{ id: 'grade', label: 'Grade', value: burdens.length ? `${g}: ${burdens.join(', ')}` : `${g}` }];
}

// "+27 (140 saved)": the run's scraps and the bank after it. The list
// shows how they were earned, then that total. A dev run shows what it
// would earn, not banked.
function scrapsRow({
  earned, total, banked, practice,
}) {
  if (practice) return { id: 'scraps', label: 'Paper scraps', value: 'None: practice run' };
  const value = banked ? `+${earned.total} (${total} saved)` : `+${earned.total} (dev run, not saved)`;
  const lines = earned.lines.map((l) => (l.count > 1 ? `${l.label}: ${l.count} × ${l.each} = ${l.amount}` : `${l.label}: ${l.amount}`));
  return { id: 'scraps', label: 'Paper scraps', value, items: lines.length ? [...lines, `Total: ${value}`] : [] };
}

// "2 ready": shop items the banked scraps just made affordable.
function unlocksRow(items) {
  const lines = items.map((it) => `${it.def.name} (${shopKind(it.kind)?.noun || it.kind}): ${it.cost} scraps`);
  return { id: 'unlocks', label: 'Now affordable', value: `${items.length} in Unlocks`, items: lines };
}

/**
 * An endless run's summary (E1): lost, or ended on the loop screen (End
 * here). Neither is a second win or a loss; the summary shows how deep it
 * went and what it earned since the win.
 */
function endlessSummary(run, scraps) {
  const reach = endlessReach(run);
  const lost = run.status === 'lost';
  const say = LOSS_TEXT[run.cause];
  const spirit = run.spirit ? spiritDef(run.spirit) : null;
  const relics = run.relics.map((id) => relicDef(id).name);
  const since = run.cleared - run.endless.won.cleared;
  const twists = twistsOf(run).map((id) => twistDef(id).name);
  return {
    outcome: lost ? 'lost' : 'won',
    title: lost ? 'Torn, deep in the folds' : 'Folded away',
    text: lost
      ? `${say ? say(run.floor) : `The run ended on floor ${run.floor}.`} Endless reached loop ${reach.loop}.`
      : `You set the paper down after loop ${reach.loop}. The endless run is over.`,
    rows: [
      { id: 'endless', label: 'Deepest', value: loopLabel(reach.loop, reach.floor) },
      { id: 'spirit', label: 'Spirit', value: spirit ? `${spirit.glyph} ${spirit.name}` : 'None' },
      ...verbRow(run),
      { id: 'floors', label: 'Floors cleared', value: `${run.cleared} (${since} since the win)` },
      { id: 'hp', label: 'HP', value: `${lost ? 0 : run.hp} / ${run.maxHp}` },
      { id: 'relics', label: 'Relics', value: relics.length ? String(relics.length) : 'None', items: relics },
      { id: 'twists', label: 'Twists', value: twists.length ? String(twists.length) : 'None', items: twists },
      ...(scraps ? [scrapsRow(scraps)] : []),
      ...(scraps && scraps.affordable && scraps.affordable.length ? [unlocksRow(scraps.affordable)] : []),
      { id: 'seed', label: 'Seed', value: run.seed },
    ],
  };
}
