import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  layoutIds, parseLayouts, LAYOUTS_9G, isNewLayout, seeLayout, layoutsFound,
} from '../src/core/layouts.js';
import { FLOOR_TEMPLATES } from '../src/core/floors.js';
import { createMeta, parseMeta, bankScraps } from '../src/core/meta.js';
import { createMetaStore } from '../src/ui/metaStore.js';
import { statsView } from '../src/core/stats.js';

// A3: a material copy of a paper layout (`layout`) doesn't add to the total.
const TOTAL = FLOOR_TEMPLATES.filter((t) => !t.layout).length;
const found = (meta) => statsView(meta).sections.find((s) => s.id === 'totals').rows.find((r) => r.label === 'Layouts found').value;

test('layouts: a new player has found none; each template is new once', () => {
  let meta = createMeta();
  assert.deepEqual(meta.layouts, []);
  assert.deepEqual(layoutsFound(meta), { found: 0, total: TOTAL });
  assert.equal(isNewLayout(meta, 'f1-bridge'), true);
  const first = seeLayout(meta, 'f1-bridge');
  assert.equal(first.fresh, true);
  meta = first.meta;
  assert.deepEqual(meta.layouts, ['f1-bridge']);
  const again = seeLayout(meta, 'f1-bridge');
  assert.equal(again.fresh, false);
  assert.equal(again.meta, meta, 'unchanged when already seen');
  meta = seeLayout(meta, 'f3-vault').meta;
  assert.deepEqual(layoutsFound(meta), { found: 2, total: TOTAL });
  assert.equal(seeLayout(meta, null).fresh, false);
});

test('layouts: kept through storage; unknown ids kept but not counted; broken lists cleaned', () => {
  const storage = new Map();
  const store = createMetaStore({ getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v) });
  const meta = seeLayout(seeLayout(createMeta(), 'f2-plate').meta, 'f9-later').meta;
  store.write(meta);
  const back = store.load();
  assert.deepEqual(back.layouts, ['f2-plate', 'f9-later']);
  assert.deepEqual(layoutsFound(back), { found: 1, total: TOTAL });
  assert.deepEqual(parseLayouts(['a', 'a', 3, '', null, 'b']), ['a', 'b']);
  assert.deepEqual(parseMeta({ ...createMeta(), layouts: 'nope' }).layouts, []);
});

test('layouts: a meta from before 9g counts every layout as found once a run is banked', () => {
  // OPEN-QUESTIONS "Layouts found: existing players".
  const old = parseMeta({ v: 1, scraps: 4, earned: 40, runs: 15, unlocks: {}, daily: {} });
  assert.deepEqual(old.layouts, [...LAYOUTS_9G]);
  assert.equal(isNewLayout(old, 'f5-press'), false);
  // Layouts added since 9g (9h1 on) are still new to them.
  assert.equal(isNewLayout(old, 'f7-garden'), true);
  assert.equal(isNewLayout(old, 'f1-ferry'), true); // 9h2
  assert.ok(LAYOUTS_9G.every((id) => layoutIds().includes(id)), 'every 9g layout is still a template');
  assert.deepEqual(parseMeta({ v: 1, scraps: 0, earned: 0, runs: 0 }).layouts, []);
  // A new player's empty list stays empty after banking runs.
  assert.deepEqual(parseMeta(bankScraps(createMeta(), 5)).layouts, []);
});

test('stats: "Layouts found: n / total" in the totals', () => {
  assert.equal(found(createMeta()), `0 / ${TOTAL}`);
  const meta = seeLayout(seeLayout(createMeta(), 'f1-bridge').meta, 'f2-wasp').meta;
  assert.equal(found(meta), `2 / ${TOTAL}`);
  assert.equal(found(parseMeta({ v: 1, runs: 2 })), `${LAYOUTS_9G.length} / ${TOTAL}`);
  // A template added later (9h1) counts with no other change.
  assert.equal(found(seeLayout(createMeta(), 'f7-orchard').meta), `1 / ${TOTAL}`);
  assert.equal(found(seeLayout(createMeta(), 'f2-marks').meta), `1 / ${TOTAL}`); // 9h2
});

test('layouts: a foil copy is its paper layout (A3): seen once, counted once', () => {
  const copy = FLOOR_TEMPLATES.find((t) => t.layout === 'f3-vault');
  assert.ok(copy && copy.id !== 'f3-vault');
  assert.ok(!layoutIds().includes(copy.id));
  let meta = createMeta();
  const first = seeLayout(meta, copy.id);
  assert.equal(first.fresh, true);
  meta = first.meta;
  assert.deepEqual(meta.layouts, ['f3-vault'], 'stored as the layout');
  assert.equal(isNewLayout(meta, 'f3-vault'), false);
  assert.equal(seeLayout(meta, copy.id).fresh, false);
  assert.deepEqual(layoutsFound(meta), { found: 1, total: TOTAL });
  // A layout of its own (a foil-only template) counts like any other.
  const own = FLOOR_TEMPLATES.filter((t) => t.material === 'foil' && !t.layout);
  for (const t of own) assert.ok(layoutIds().includes(t.id), t.id);
});
