import assert from 'node:assert/strict';
import { test } from './harness.js';
import {
  emptyPotdStreak, parsePotdStreak, recordPotdDay, potdStreak, pastDays, POTD_PAST_DAYS,
} from '../src/core/potdStreak.js';
import { createMeta, parseMeta } from '../src/core/meta.js';
import { statsView } from '../src/core/stats.js';
import { puzzleOfTheDay } from '../src/core/potd.js';

const clear = (meta, ...dates) => dates.reduce((m, d) => recordPotdDay(m, d).meta, meta);

test('potd streak: consecutive days count, a gap starts over, the best is kept', () => {
  let meta = clear(createMeta(), '2026-11-28', '2026-11-29', '2026-11-30');
  assert.deepEqual(meta.potd, { last: '2026-11-30', run: 3, best: 3, days: 3 });
  assert.deepEqual(potdStreak(meta, '2026-11-30'), { current: 3, best: 3, days: 3, today: true });
  // Alive through the next day until it is played; gone the day after.
  assert.deepEqual(potdStreak(meta, '2026-12-01'), { current: 3, best: 3, days: 3, today: false });
  assert.equal(potdStreak(meta, '2026-12-02').current, 0);
  meta = clear(meta, '2026-12-02');
  assert.deepEqual(meta.potd, { last: '2026-12-02', run: 1, best: 3, days: 4 });
  // Month and year ends are days like any other.
  const ny = clear(createMeta(), '2026-12-31', '2027-01-01');
  assert.equal(ny.potd.run, 2);
});

test('potd streak: a day counts once, and never an older day', () => {
  const meta = clear(createMeta(), '2026-11-30');
  const again = recordPotdDay(meta, '2026-11-30');
  assert.equal(again.counted, false);
  assert.equal(again.meta, meta);
  assert.equal(recordPotdDay(meta, '2026-11-29').counted, false, 'a past day played later is not counted');
  assert.equal(recordPotdDay(meta, 'not-a-day').counted, false);
  assert.equal(recordPotdDay(meta, '2026-12-01').counted, true);
});

test('potd streak: the meta reads it back, and broken data starts fresh', () => {
  assert.deepEqual(createMeta().potd, emptyPotdStreak());
  const meta = clear(createMeta(), '2026-11-29', '2026-11-30');
  assert.deepEqual(parseMeta(JSON.parse(JSON.stringify(meta))).potd, meta.potd);
  const old = createMeta();
  delete old.potd;
  assert.deepEqual(parseMeta(old).potd, emptyPotdStreak(), 'a meta from before 2.5');
  assert.deepEqual(parsePotdStreak({ last: '2026-13-40', run: 4 }), emptyPotdStreak());
  assert.deepEqual(parsePotdStreak({ last: '2026-11-30', run: -1, best: 'x' }), { last: '2026-11-30', run: 1, best: 1, days: 1 });
  assert.deepEqual(parsePotdStreak([1]), emptyPotdStreak());
});

test('potd streak: the last 7 days, newest first, each with its own puzzle', () => {
  const days = pastDays('2026-12-01');
  assert.equal(days.length, POTD_PAST_DAYS);
  assert.deepEqual(days.slice(0, 2), ['2026-11-30', '2026-11-29']);
  assert.equal(days.at(-1), '2026-11-24');
  for (const d of days) assert.ok(puzzleOfTheDay(d), `a puzzle for ${d}`);
});

test('potd streak: Stats shows it once a day has counted', () => {
  const now = Date.parse('2026-12-01T12:00:00Z');
  assert.ok(!statsView(createMeta(), now).sections.some((s) => s.id === 'potd'));
  const meta = clear(createMeta(), '2026-11-29', '2026-11-30');
  const section = statsView(meta, now).sections.find((s) => s.id === 'potd');
  assert.deepEqual(section.rows.map((r) => r.value), ['2', '2 days', '2 days']);
});
