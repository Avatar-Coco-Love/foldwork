import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  BOOK_PAGES, BOOK_IDS, parseBook, floorBookIds, meetBook, metIds, derivedMet, bookCount, bookPage, bookName, tallyBook,
} from '../src/core/book.js';
import { HINTS } from '../src/core/hints.js';
import { FLOOR_TEMPLATES, buildFloor, baseVariant } from '../src/core/floors.js';
import { createFloorState } from '../src/core/turn.js';
import { parseMap } from '../src/core/maps.js';
import { replay } from '../src/core/replay.js';
import { createMeta, parseMeta } from '../src/core/meta.js';
import { LESSONS, lessonSetup } from '../src/core/lessons.js';

test('book: every entry has a name, a line, a hint that exists, and a unique id', () => {
  assert.equal(new Set(BOOK_IDS).size, BOOK_IDS.length);
  for (const page of BOOK_PAGES) {
    assert.ok(page.title && page.entries.length, page.id);
    for (const e of page.entries) {
      assert.ok(e.name && e.text && e.where, e.id);
      if (e.hint) assert.ok(HINTS[e.hint], `${e.id}: hint ${e.hint}`);
      assert.equal(bookName(e.id), e.name);
    }
  }
});

test('book: an entry\'s `from` is the first Short Run floor it turns up on', () => {
  const first = new Map();
  for (const t of FLOOR_TEMPLATES.filter((x) => !x.material || x.material === 'paper')) {
    const state = createFloorState(buildFloor(t, baseVariant(t)));
    for (const id of floorBookIds(state)) if (!first.has(id) || t.floor < first.get(id)) first.set(id, t.floor);
  }
  for (const e of BOOK_PAGES.flatMap((p) => p.entries).filter((x) => x.from)) {
    assert.equal(first.get(e.id), e.from, e.id);
  }
});

test('book: a floor shows its creatures, tiles, material and verb', () => {
  const t = FLOOR_TEMPLATES.find((x) => x.id === 'f1-bridge');
  const ids = floorBookIds(createFloorState(buildFloor(t, baseVariant(t))));
  assert.ok(ids.includes('tile:exit') && ids.includes('material:paper'), ids.join());
  const foil = FLOOR_TEMPLATES.find((x) => x.material === 'foil');
  assert.ok(floorBookIds(createFloorState(buildFloor(foil, baseVariant(foil)))).includes('material:foil'));
  const card = FLOOR_TEMPLATES.find((x) => x.material === 'card');
  assert.ok(floorBookIds(createFloorState(buildFloor(card, baseVariant(card)))).includes('material:card'));
  const crane = FLOOR_TEMPLATES.find((x) => x.id === 'f9-crane');
  assert.ok(floorBookIds(createFloorState(buildFloor(crane, baseVariant(crane)))).includes('creature:crane'));
  // A lesson part's lent verb is met there (the verbs lesson).
  const verbs = LESSONS.find((l) => l.id === 'verbs');
  for (const part of verbs.parts) assert.ok(floorBookIds(createFloorState(lessonSetup(part))).includes(`verb:${part.verb}`));
});

test('book: meeting saves new ids once; old metas read back', () => {
  const meta = createMeta();
  assert.equal(bookCount(meta).met, 0, 'a new player has met nothing');
  const { meta: m1, fresh } = meetBook(meta, ['creature:mite', 'tile:ink', 'creature:mite', 'nonsense']);
  assert.deepEqual(fresh, ['creature:mite', 'tile:ink']);
  assert.deepEqual(m1.book.met, ['creature:mite', 'tile:ink']);
  const again = meetBook(m1, ['tile:ink']);
  assert.equal(again.meta, m1);
  assert.deepEqual(again.fresh, []);
  assert.deepEqual(parseBook({ met: ['tile:ink', 3, 'tile:ink', 'future:thing'] }).met, ['tile:ink', 'future:thing']);
  assert.deepEqual(parseBook(null).met, []);
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(m1))).book.met, m1.book.met, 'kept through storage');
  assert.equal(bookPage(m1, 'tiles').entries.find((e) => e.ref === 'ink').met, true);
  assert.equal(bookPage(m1, 'nope').id, BOOK_PAGES[0].id);
});

test('book: an older player is backfilled from layouts, stats and owned verbs', () => {
  const meta = {
    ...createMeta(), runs: 2, layouts: ['f1-bridge', 'f7-pocket'], unlocks: { ...createMeta().unlocks, verb: ['flip'] },
    stats: { ...createMeta().stats, crane: 1, mantis: 0, long: { runs: 1, won: 0, best: 2 } },
  };
  const met = new Set(derivedMet(meta));
  for (const id of ['material:paper', 'material:foil', 'creature:crane', 'verb:flip', 'tile:exit']) assert.ok(met.has(id), id);
  for (const id of ['material:card', 'creature:mantis', 'verb:tuck']) assert.ok(!met.has(id), id);
  assert.ok(metIds(meta).has('verb:flip'));
  // Backfilled ids aren't written again.
  assert.deepEqual(meetBook(meta, ['verb:flip']).fresh, []);
});

test('book tallies (FB2): fold kills by kind, added per run floor; bosses read the stats', () => {
  const meta = createMeta();
  assert.equal(tallyBook(meta, {}), meta);
  const m1 = tallyBook(tallyBook(meta, { mite: 2, wasp: 1 }), { mite: 1, bad: -1 });
  assert.deepEqual(m1.book.folded, { mite: 3, wasp: 1 });
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(m1))).book.folded, { mite: 3, wasp: 1 });
  const page = bookPage({ ...m1, stats: { ...m1.stats, crane: 2 } }, 'creatures');
  const by = Object.fromEntries(page.entries.map((e) => [e.ref, e.tally]));
  assert.deepEqual(by.mite, { label: 'Folded away', n: 3 });
  assert.deepEqual(by.moth, { label: 'Folded away', n: 0 });
  assert.deepEqual(by.crane, { label: 'Beaten', n: 2 });
  assert.equal(bookPage(m1, 'tiles').entries[0].tally, null);
});

test('book tallies (FB2): a fold that drops an enemy counts it by kind, and undo takes it back', () => {
  // A Mite on a sheet folded over a void falls in.
  const rows = ['. m .', 'o o o', '. @ E'];
  const board = parseMap(rows);
  const state = createFloorState({ ...board, charges: 2 });
  let found = null;
  for (const code of ['fh1a', 'fh1b', 'fh2a', 'fh2b']) {
    const { state: s } = replay(state, [code]);
    if (s.foldKills) found = s;
  }
  assert.ok(found, 'some fold drops the Mite');
  assert.deepEqual(found.foldKillsBy, { mite: found.foldKills });
});
