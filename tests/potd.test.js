import assert from 'node:assert/strict';
import { test } from './harness.js';
import { allVariants, templateById } from '../src/core/floors.js';
import { variantKey } from '../src/core/twistCheck.js';
import { lintLevel } from '../src/core/level.js';
import { proveLevel } from '../src/core/prove.js';
import { SPIRIT_DEFS } from '../src/core/spirits.js';
import { PAR_TABLE } from '../src/core/parTable.js';
import {
  PAR_CAPS, potdTemplates, potdPool, puzzleOfTheDay, variantLevel,
} from '../src/core/potd.js';
import { puzzleKey } from '../src/core/puzzles.js';

const STALE = 'run `node tools/par-table.js` (the Puzzle of the Day par table is out of date)';

test('potd: the par table covers every floor 1-8 variant a level can hold, and nothing else', () => {
  for (const t of potdTemplates()) {
    const keys = allVariants(t).filter((v) => variantLevel(t, v, null)).map(variantKey);
    assert.deepEqual(Object.keys(PAR_TABLE[t.id] || {}).sort(), keys.sort(), `${t.id}: ${STALE}`);
  }
  assert.deepEqual(Object.keys(PAR_TABLE).filter((id) => !templateById(id)), [], STALE);
  for (const variants of Object.values(PAR_TABLE)) {
    for (const spirits of Object.values(variants)) {
      for (const [spirit, par] of Object.entries(spirits)) {
        assert.ok(SPIRIT_DEFS[spirit], `${spirit}: ${STALE}`);
        assert.ok(par.length === 2 && par[0] >= 1 && par[1] >= 1, 'every par has a fold and a turn');
      }
    }
  }
  assert.ok(potdPool().length > 400, 'most pairs are proven');
});

test('potd: the same puzzle for a date everywhere, and it changes from day to day', () => {
  const a = puzzleOfTheDay('2026-12-01');
  const b = puzzleOfTheDay('2026-12-01');
  assert.deepEqual(a, b);
  assert.equal(a.date, '2026-12-01');
  assert.ok(SPIRIT_DEFS[a.level.spirit]);
  assert.deepEqual(lintLevel(a.level), []);
  const keys = new Set();
  for (let d = 1; d <= 30; d++) keys.add(puzzleKey(puzzleOfTheDay(`2027-01-${String(d).padStart(2, '0')}`).level));
  assert.ok(keys.size >= 20, `30 days gave ${keys.size} different puzzles`);
  assert.equal(puzzleOfTheDay('2026-12-01', {}), null, 'an empty pool has none');
});

test('potd: the table\'s pars are the solver\'s (a sample of days)', () => {
  for (const date of ['2026-12-01', '2026-12-02', '2026-12-03', '2027-06-15']) {
    const p = puzzleOfTheDay(date);
    const proof = proveLevel(p.level, { caps: PAR_CAPS });
    assert.equal(proof.status, 'won', `${date} ${p.templateId} ${p.key} ${p.spirit}`);
    assert.deepEqual(proof.par, p.par, `${date} ${p.templateId} ${p.key} ${p.spirit}: ${STALE}`);
  }
});
