// Tiny test harness: test(name, fn) registers a test; run() executes them.
// Assertions use node:assert/strict.

const tests = [];
let currentFile = '';

export function setFile(name) {
  currentFile = name;
}

export function test(name, fn) {
  tests.push({ file: currentFile, name, fn });
}

/**
 * Run the registered tests whose label includes `filter`. `shard` [i, n]
 * runs every nth of them from the ith (tests/run.js --jobs splits a run
 * across processes this way). `times` prints the slowest tests.
 */
export async function run({ filter = '', shard = [0, 1], times = false } = {}) {
  let passed = 0;
  const failures = [];
  const timings = [];
  const picked = tests.filter((t) => !filter || `${t.file} › ${t.name}`.includes(filter))
    .filter((_, k) => k % shard[1] === shard[0]);
  for (const t of picked) {
    const label = `${t.file} › ${t.name}`;
    const start = performance.now();
    try {
      await t.fn();
      passed++;
    } catch (err) {
      failures.push({ label, err });
      console.log(`  ✗ ${label}`);
    }
    timings.push({ label, ms: performance.now() - start });
  }
  for (const { label, err } of failures) {
    console.log(`\n✗ ${label}\n${err && err.stack ? err.stack : err}`);
  }
  if (times) {
    console.log('\nSlowest:');
    for (const { label, ms } of timings.sort((a, b) => b.ms - a.ms).slice(0, 15)) {
      console.log(`  ${(ms / 1000).toFixed(1).padStart(6)} s  ${label}`);
    }
  }
  console.log(`\n${passed} passed, ${failures.length} failed`);
  return failures.length === 0;
}
