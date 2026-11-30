// Replays recorded floors from telemetry and checks they come out the same.
// Usage: node tools/replay-check.js telemetry-data/events-*.ndjson
//        node tools/replay-check.js events.csv   (a Google Sheets CSV export,
//                                                 tools/telemetry-sheets/)
//
// This is the pattern for answering new questions from old data: rebuild
// the floor from its floor.end event (seed, template, variant, and the
// run's loadout: relics and HP the floor started with), replay the
// action log through the real rules (core/replay.js), and measure whatever
// you like on the states along the way. Logs from a different LOGIC_VERSION
// are skipped, since the rules they were played under have changed.
import { templateById, buildFloor } from '../src/core/floors.js';
import { createFloorState } from '../src/core/turn.js';
import { replay } from '../src/core/replay.js';
import { floorSetupFor } from '../src/core/run.js';
import { checkedFromLoadout } from '../src/core/twistCheck.js';
import { LOGIC_VERSION } from '../src/config.js';
import { readEvents } from './sheet-to-ndjson.js';

export function checkFloorEnd(ev) {
  const d = ev.data;
  if (ev.logic !== LOGIC_VERSION) return { skip: `logic v${ev.logic}` };
  const template = d.source === 'template' && templateById(d.templateId);
  if (!template || !d.variant) return { skip: 'not a template floor' };
  if (d.overrides) return { skip: 'dev overrides' };
  // Floors recorded before runs existed have no loadout: no relics, full
  // HP, which is what an empty loadout gives.
  const loadout = { relics: [], ...d.loadout };
  // Endless checked twists (Swarm, Foil): the loadout says which were on.
  const start = createFloorState(checkedFromLoadout(floorSetupFor(loadout, buildFloor(template, d.variant)), loadout));
  // A floor continued from a save logs only what came after; the save's
  // own (accepted) actions come first.
  const prior = d.resumedFrom || [];
  const { state, refused } = replay(start, [...prior, ...d.log.map((entry) => entry[1])]);
  const loggedRefused = d.log.flatMap((entry, i) => (entry.length > 3 ? [prior.length + i] : []));
  const left = d.outcome === 'left' || d.outcome === 'restart' ? d.outcome : 'abandoned';
  const outcome = state.status === 'playing' ? left : state.status;
  const problems = [];
  if (outcome !== d.outcome) problems.push(`outcome ${outcome} ≠ logged ${d.outcome}`);
  if (state.turn !== d.turn) problems.push(`turn ${state.turn} ≠ logged ${d.turn}`);
  if (refused.join() !== loggedRefused.join()) problems.push(`refused [${refused}] ≠ logged [${loggedRefused}]`);
  return { ok: problems.length === 0, problems, state };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  let ok = 0;
  let bad = 0;
  let skipped = 0;
  for (const file of process.argv.slice(2)) {
    for (const ev of readEvents(file)) {
      if (ev.type !== 'floor.end') continue;
      const r = checkFloorEnd(ev);
      if (r.skip) skipped++;
      else if (r.ok) ok++;
      else {
        bad++;
        console.log(`✗ ${ev.id} floor ${ev.data.floor} (${ev.data.templateId}): ${r.problems.join('; ')}`);
      }
    }
  }
  console.log(`${ok} replayed identically, ${bad} differ, ${skipped} skipped`);
  process.exit(bad ? 1 : 0);
}
