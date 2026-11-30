// Runs every tests/*.test.js file.
// Usage: node tests/run.js [--fast] [--jobs N|auto] [--times] [filter]
// --fast   skips SLOW_FILES (the floor proofs, ~2.5 min on one core); run
//          the full suite before every PR and whenever floors, the solver
//          or turn rules change.
// --jobs   splits the tests across N processes (auto: one per core);
//          `npm test` uses it. Every test still runs, once.
// --times  prints the slowest tests (per process with --jobs).
import { readdir } from 'node:fs/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { setFile, run } from './harness.js';

const SLOW_FILES = ['floors.test.js', 'twistProofs.test.js'];

const args = process.argv.slice(2);
const valueOf = (flag) => {
  const i = args.indexOf(flag);
  return i >= 0 ? args[i + 1] : null;
};
const fast = args.includes('--fast');
const jobsArg = valueOf('--jobs');
const shardArg = valueOf('--shard');
const flagValues = new Set([jobsArg, shardArg].filter(Boolean));
const filter = args.find((a) => !a.startsWith('--') && !flagValues.has(a)) || '';

if (jobsArg && !shardArg) process.exit(await runJobs(jobsArg === 'auto' ? availableParallelism() : Number(jobsArg)));

const dir = fileURLToPath(new URL('.', import.meta.url));
const files = (await readdir(dir))
  .filter((f) => f.endsWith('.test.js'))
  .filter((f) => !(fast && SLOW_FILES.includes(f)))
  .sort();
for (const file of files) {
  setFile(file);
  await import(pathToFileURL(join(dir, file)).href);
}
if (fast && !shardArg) console.log(`(--fast: skipped ${SLOW_FILES.join(', ')})`);
const shard = shardArg ? shardArg.split('/').map(Number) : [0, 1];
const ok = await run({ filter, shard, times: args.includes('--times') });
process.exit(ok ? 0 : 1);

/** Run the suite as `n` shard processes; print each one's output and the totals. */
async function runJobs(n) {
  const jobs = Math.max(1, Math.floor(n) || 1);
  const rest = args.filter((a, i) => a !== '--jobs' && args[i - 1] !== '--jobs');
  const script = fileURLToPath(import.meta.url);
  const results = await Promise.all(Array.from({ length: jobs }, (_, i) => new Promise((resolve) => {
    const child = spawn(process.execPath, [script, ...rest, '--shard', `${i}/${jobs}`]);
    let out = '';
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { out += d; });
    child.on('close', (code) => resolve({ code, out }));
  })));
  let passed = 0;
  let failed = 0;
  for (const { out } of results) {
    const m = out.match(/(\d+) passed, (\d+) failed\s*$/);
    if (m) {
      passed += Number(m[1]);
      failed += Number(m[2]);
    }
    const body = out.replace(/\n?\d+ passed, \d+ failed\s*$/, '').trim();
    if (body) console.log(body);
  }
  const crashed = results.filter((r) => !/\d+ passed, \d+ failed\s*$/.test(r.out)).length;
  if (fast) console.log(`(--fast: skipped ${SLOW_FILES.join(', ')})`);
  console.log(`\n${passed} passed, ${failed} failed${crashed ? `, ${crashed} job(s) crashed` : ''} (${jobs} jobs)`);
  return failed === 0 && crashed === 0 && results.every((r) => r.code === 0) ? 0 : 1;
}
