// E4: every "on" entry of core/twistTable.js re-proved (slow: full suite
// only). The table is only trusted where it says a twist is on: an "off"
// entry just keeps the twist away from that floor.
import assert from 'node:assert/strict';
import { test } from './harness.js';
import { FLOOR_TEMPLATES, allVariants, buildFloor, checkFloor } from '../src/core/floors.js';
import { tableEntry, variantKey, withChecked, TABLE_SOLVE } from '../src/core/twistCheck.js';

for (const t of FLOOR_TEMPLATES) {
  test(`twist proofs: ${t.id}`, () => {
    for (const v of allVariants(t)) {
      const e = tableEntry(t.id, v);
      const built = buildFloor(t, v);
      const ons = [e.s && { swarm: e.s }, e.f && { foil: true }, e.b && { swarm: e.b, foil: true }].filter(Boolean);
      for (const on of ons) {
        const floor = { ...withChecked(built, on), hp: 1, maxHp: 1 };
        assert.equal(checkFloor(floor, TABLE_SOLVE, { needs: false }).ok, true, `${t.id} ${variantKey(v)} ${JSON.stringify(on)}`);
      }
    }
  });
}
