// Runs level proofs (core/prove.js proveLevel) in a module Web Worker, one
// at a time, as ui/hintSearch.js runs hint searches. A proof can't be
// interrupted from inside (the solver is one synchronous loop), so Cancel
// terminates the worker; the next proof starts a fresh one. Where module
// workers aren't available the proof runs on the main thread after a
// tick (the page stalls until it ends, but it still ends).

import { proveMessage } from '../core/prove.js';

export function createProver() {
  let worker = null;
  let pending = null; // { id, level, resolve, onProgress }
  let nextId = 1;
  let workers = typeof Worker === 'function';

  function stop() {
    if (worker) worker.terminate();
    worker = null;
  }

  function onMessage(msg) {
    if (!pending || !msg || msg.id !== pending.id) return;
    if (msg.progress) {
      if (pending.onProgress) pending.onProgress(msg.progress);
      return;
    }
    const { resolve } = pending;
    pending = null;
    resolve(msg.result);
  }

  function onMainThread(job) {
    setTimeout(() => {
      if (pending === job) proveMessage({ id: job.id, level: job.level }, onMessage);
    }, 30);
  }

  function spawn() {
    try {
      const w = new Worker(new URL('./proveWorker.js', import.meta.url), { type: 'module' });
      w.onmessage = (e) => onMessage(e.data);
      // Module workers unsupported (or the worker failed to load): this
      // proof, and later ones, run on the main thread.
      w.onerror = (e) => {
        if (e && e.preventDefault) e.preventDefault();
        workers = false;
        stop();
        if (pending) onMainThread(pending);
      };
      return w;
    } catch {
      workers = false;
      return null;
    }
  }

  function cancel() {
    if (!pending) return;
    stop();
    const { resolve } = pending;
    pending = null;
    resolve(null);
  }

  return {
    /**
     * Prove `level`. Resolves to proveLevel()'s result, or null if
     * cancelled (or replaced by another proof). `onProgress({ explored,
     * max })` hears from the solver now and then.
     */
    prove(level, { onProgress = null } = {}) {
      cancel();
      const job = { id: nextId++, level, onProgress };
      const promise = new Promise((resolve) => {
        job.resolve = resolve;
      });
      pending = job;
      if (workers && !worker) worker = spawn();
      if (worker) worker.postMessage({ id: job.id, level });
      else onMainThread(job);
      return promise;
    },
    cancel,
    get busy() {
      return !!pending;
    },
    destroy() {
      cancel();
      stop();
    },
  };
}
